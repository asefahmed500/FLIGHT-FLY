import { test, expect } from "../fixtures"
import { dbQuery, notificationsFor, userByEmail } from "../helpers/db"
import { CREDENTIALS } from "../helpers/firebase-token"

test.describe("Customer portal", () => {
  test("overview, reservations and passes render data fetched from the APIs", async ({
    page,
    loginAs,
  }) => {
    await loginAs("customer")
    const calls: string[] = []
    page.on("response", (r) => {
      if (r.url().includes("/api/")) calls.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`)
    })

    await page.goto("/dashboard")
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    expect(calls.some((c) => c.includes("/api/bookings") && c.endsWith("200"))).toBe(true)

    await page.goto("/dashboard/bookings")
    await expect(page.getByRole("heading", { name: /My Reservations/i })).toBeVisible()
    await expect(page.locator("h3").first()).toBeVisible({ timeout: 20_000 })
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const dbCount = (
      await dbQuery<{ count: string }>('SELECT COUNT(*)::text AS count FROM "Booking" WHERE "userId" = $1', [
        customer.uid,
      ])
    )[0].count
    const cards = await page.locator("h3").count()
    expect(cards, "booking cards rendered").toBe(Number(dbCount))

    await page.goto("/dashboard/passes")
    await expect(page.getByRole("heading", { name: /Pass/i }).first()).toBeVisible()
  })

  test("approved pass shows a real QR image and downloads a valid PDF e-ticket", async ({
    page,
    loginAs,
  }) => {
    await loginAs("customer")
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const approved = await dbQuery<{ refId: string }>(
      'SELECT "refId" FROM "Booking" WHERE "userId" = $1 AND "status" = \'approved\' ORDER BY "createdAt" DESC LIMIT 1',
      [customer.uid]
    )
    if (!approved.length) {
      test.info().annotations.push({ type: "blocked", description: "No approved booking exists for the demo customer" })
      return
    }

    await page.goto("/dashboard/passes")
    await expect(page.getByText(approved[0].refId)).toBeVisible({ timeout: 20_000 })
    const qr = page.locator('img[src^="data:image/png;base64,"]').first()
    await expect(qr).toBeVisible()
    expect((await qr.getAttribute("src"))?.length).toBeGreaterThan(500)

    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 })
    await page.getByRole("button", { name: /E-Ticket PDF/ }).first().click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(`FlightFly-E-Ticket-${approved[0].refId}.pdf`)
    const stream = await download.createReadStream()
    const chunks: Buffer[] = []
    for await (const chunk of stream) chunks.push(Buffer.from(chunk))
    expect(Buffer.concat(chunks).subarray(0, 4).toString()).toBe("%PDF")
  })

  test("wishlist page loads, removes a favorite, and updates Postgres", async ({
    page,
    loginAs,
    apiRequestAs,
  }) => {
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const deal = { id: `qa-fav-${Date.now()}`, title: "QA Wishlist Deal", price: "$123", category: "flights" }
    const request = await apiRequestAs("customer")
    const created = await request("/api/favorites", {
      method: "POST",
      body: JSON.stringify({ deal }),
    })
    expect(created.status).toBe(201)

    await loginAs("customer")
    await page.goto("/dashboard/favorites")
    await expect(page.getByText(deal.title)).toBeVisible({ timeout: 20_000 })
    const card = page
      .locator("div")
      .filter({ hasText: deal.title })
      .filter({ has: page.getByRole("button", { name: /Remove/i }) })
      .last()
    await card.getByRole("button", { name: /Remove/i }).first().click()
    await expect.poll(async () => {
      const rows = await dbQuery('SELECT "id" FROM "Favorite" WHERE "dealId" = $1', [deal.id])
      return rows.length
    }).toBe(0)
    await expect(page.getByText(deal.title)).toHaveCount(0)
  })

  test("profile update persists to Postgres and reflects in the sidebar", async ({ page, loginAs }) => {
    await loginAs("customer")
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const original = String(customer.displayName || "")

    await page.goto("/dashboard/profile")
    const input = page.locator("input").first()
    await input.fill("QA Profile Name")
    await page.getByRole("button", { name: /Save|Update/i }).first().click()
    await expect.poll(async () => {
      const rows = await dbQuery<{ displayName: string }>('SELECT "displayName" FROM "User" WHERE "uid" = $1', [
        customer.uid,
      ])
      return rows[0].displayName
    }).toBe("QA Profile Name")
    await expect(page.getByText("QA Profile Name").first()).toBeVisible()

    // Restore original demo value.
    await input.fill(original || "VIP Traveler")
    await page.getByRole("button", { name: /Save|Update/i }).first().click()
    await expect.poll(async () => {
      const rows = await dbQuery<{ displayName: string }>('SELECT "displayName" FROM "User" WHERE "uid" = $1', [
        customer.uid,
      ])
      return rows[0].displayName
    }).toBe(original || "VIP Traveler")
  })

  test("reservation filters and the details dialog expose persisted booking data", async ({
    page,
    loginAs,
  }) => {
    await loginAs("customer")
    await page.goto("/dashboard/bookings")

    // Filter chips narrow the list without losing the live counts.
    await page.getByRole("button", { name: /^approved/ }).first().click()
    await expect(page.getByRole("button", { name: /^approved/ }).first()).toBeVisible()

    await page.getByRole("button", { name: /^all/ }).first().click()
    const details = page.getByRole("button", { name: /^View reservation/ }).first()
    if (!(await details.count())) {
      test.info().annotations.push({ type: "blocked", description: "Demo customer has no reservations" })
      return
    }
    await details.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    for (const label of ["Confirmation Email", "Travel Date", "Payment"]) {
      await expect(dialog.getByText(label, { exact: false }).first()).toBeVisible()
    }
    await dialog.getByRole("button", { name: "Close" }).click()
    await expect(dialog).toHaveCount(0)
  })

  test("cancelling from the details dialog persists to Postgres and is restorable", async ({
    page,
    loginAs,
  }) => {
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const pending = await dbQuery<{ id: string; refId: string; status: string }>(
      'SELECT "id", "refId", "status" FROM "Booking" WHERE "userId" = $1 AND "status" = \'pending\' ORDER BY "createdAt" DESC LIMIT 1',
      [customer.uid]
    )
    if (!pending.length) {
      test.info().annotations.push({ type: "blocked", description: "No pending booking to cancel" })
      return
    }
    const booking = pending[0]

    try {
      await loginAs("customer")
      await page.goto("/dashboard/bookings")
      await page.getByRole("button", { name: new RegExp(`^View reservation ${booking.refId}`) }).click()

      const dialog = page.getByRole("dialog")
      await dialog.getByRole("button", { name: /Cancel reservation/i }).click()
      const confirm = page.getByRole("alertdialog")
      await expect(confirm).toBeVisible()
      await confirm.getByRole("button", { name: /Yes, cancel it/i }).click()

      await expect
        .poll(async () => (await dbQuery<{ status: string }>('SELECT "status" FROM "Booking" WHERE "id" = $1', [booking.id]))[0]?.status)
        .toBe("cancelled")
    } finally {
      // Restore the demo booking so later tests keep their fixture.
      await dbQuery('UPDATE "Booking" SET "status" = $1 WHERE "id" = $2', ["pending", booking.id])
    }
  })

  test("notification bell shows live API data and marking one read updates Postgres", async ({
    page,
    loginAs,
  }) => {
    await loginAs("customer")
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const before = await notificationsFor(String(customer.uid))
    const unread = before.find((n) => n.read === false)
    if (!unread) {
      test.info().annotations.push({ type: "blocked", description: "No unread notification available" })
      return
    }

    const bell = page.getByRole("button", { name: /notification/i }).first()
    await expect(bell).toBeVisible()
    await bell.click()
    await expect(page.getByText(String(unread.title)).first()).toBeVisible({ timeout: 20_000 })
    await page.getByRole("button", { name: /Mark as read/i }).first().click()
    await expect.poll(async () => {
      const rows = await dbQuery<{ read: boolean }>('SELECT "read" FROM "Notification" WHERE "id" = $1', [
        unread.id,
      ])
      return rows[0]?.read
    }).toBe(true)
  })
})
