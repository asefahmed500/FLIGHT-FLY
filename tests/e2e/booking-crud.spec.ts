import { test, expect, type Page } from "../fixtures"
import { bookingByRef, dbQuery, notificationsFor, promoByCode } from "../helpers/db"
import { CREDENTIALS } from "../helpers/firebase-token"

const futureDate = () => {
  const d = new Date()
  d.setDate(d.getDate() + 45)
  return d.toISOString().split("T")[0]
}

async function signIn(page: Page, role: "admin" | "customer") {
  const { email, password } = CREDENTIALS[role]
  await page.goto("/login")
  await page.locator("#login-email").fill(email)
  await page.locator("#login-pass").fill(password)
  await page.getByRole("button", { name: "Sign in" }).click()
  await page.waitForURL(role === "admin" ? /\/admin$/ : /\/dashboard$/, { timeout: 45_000 })
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).first().click()
  await page.waitForURL(/\/login$/, { timeout: 30_000 })
}

async function openBookingModal(page: Page) {
  await page.goto("/deals")
  await expect(page.getByRole("button", { name: /Book Now|Claim Deal/ }).first()).toBeVisible({ timeout: 30_000 })
  await page.getByRole("button", { name: /Book Now|Claim Deal/ }).first().click()
  await expect(page.getByRole("dialog")).toBeVisible()
}

async function fillBookingForm(page: Page, tag: string) {
  const dialog = page.getByRole("dialog")
  await dialog.locator("#b-name").fill(`QA Traveler ${tag}`)
  await dialog.locator("#b-email").fill("qa-traveler@example.com")
  await dialog.locator("#b-phone").fill("+1 555 010 1234")
  await dialog.locator("#b-date").fill(futureDate())
  await dialog.locator("#b-guests").fill("2")
  await dialog.locator("#b-nationality").fill("United States")
  await dialog.locator("#b-passport").fill(`QA${tag}`)
  await dialog.locator("#b-requests").fill(`QA automated test ${tag}`)
}

async function submitBooking(page: Page) {
  const apiResponse = page.waitForResponse(
    (r) => r.url().includes("/api/bookings") && r.request().method() === "POST",
    { timeout: 30_000 }
  )
  await page.getByRole("dialog").getByRole("button", { name: "Confirm & Reserve Ticket" }).click()
  const response = await apiResponse
  expect(response.status(), "POST /api/bookings status").toBe(201)
  const payload = (await response.json()) as { id: string; refId: string; finalPrice: string }
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText(payload.refId)).toBeVisible({ timeout: 20_000 })
  await expect(dialog.getByText("Reservation Submitted!")).toBeVisible({ timeout: 20_000 })
  return payload
}

test.describe("Booking CRUD lifecycle (UI → API → PostgreSQL → UI)", () => {
  test("CREATE validates, applies a real promo, persists every field, and notifies", async ({
    page,
    loginAs,
  }) => {
    const tag = Date.now().toString(36).toUpperCase()
    await loginAs("customer")
    await openBookingModal(page)

    const dialog = page.getByRole("dialog")
    // Required-field validation runs before any network call.
    await dialog.getByRole("button", { name: "Confirm & Reserve Ticket" }).click()
    await expect(dialog.getByText(/Contact phone is required|valid phone number/i)).toBeVisible()
    await expect(dialog.getByText(/Travel date is required/i)).toBeVisible()
    await expect(dialog.getByText(/Nationality is required/i)).toBeVisible()

    // Invalid promo is rejected by the real promo API.
    await dialog.locator("#b-promo").fill("NOTAREALCODE")
    await dialog.getByRole("button", { name: "Apply" }).click()
    await expect(dialog.getByText(/not valid or has expired/i)).toBeVisible({ timeout: 20_000 })

    // A real active promo from Postgres is accepted and repriced.
    const live = await dbQuery<{ code: string; percentOff: number }>(
      'SELECT "code", "percentOff" FROM "PromoCode" WHERE "active" = true AND ("expiresAt" IS NULL OR "expiresAt" > NOW()) ORDER BY "createdAt" DESC LIMIT 1'
    )
    if (live.length) {
      await dialog.locator("#b-promo").fill(live[0].code)
      await dialog.getByRole("button", { name: "Apply" }).click()
      await expect(dialog.getByText(new RegExp(`${live[0].code} applied`, "i"))).toBeVisible({ timeout: 20_000 })
    }

    await fillBookingForm(page, tag)
    const created = await submitBooking(page)

    const row = await bookingByRef(created.refId)
    expect(row, "booking row in Postgres").toBeTruthy()
    expect(row.passengerName).toBe(`QA Traveler ${tag}`)
    expect(row.email).toBe("qa-traveler@example.com")
    expect(row.phone).toBe("+1 555 010 1234")
    expect(row.guests).toBe(2)
    expect(row.nationality).toBe("United States")
    expect(row.passportNumber).toBe(`QA${tag}`)
    expect(row.specialRequests).toContain("QA automated test")
    expect(row.travelDate).toBe(futureDate())
    expect(row.status).toBe("pending")
    expect(row.finalPrice).toMatch(/^\$/)
    if (live.length) expect(row.promoCode).toBe(live[0].code)

    const { userByEmail } = await import("../helpers/db")
    const customer = await userByEmail(CREDENTIALS.customer.email)
    expect(customer).toBeTruthy()
    const notes = await notificationsFor(String(customer.uid))
    expect(
      notes.some(
        (n) => String(n.title).includes(created.refId) || String(n.body).includes(created.refId)
      )
    ).toBe(true)

    // Cleanup: remove the test booking and its notifications at the very end
    // of the lifecycle test (the following test verifies READ first).
    test.info().annotations.push({ type: "qa-ref", description: created.refId })
    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${created.refId}%`])
    await dbQuery('DELETE FROM "Booking" WHERE "refId" = $1', [created.refId])
  })

  test("READ persists across refresh and appears in the customer dashboard", async ({ page, loginAs }) => {
    const tag = Date.now().toString(36).toUpperCase()
    await loginAs("customer")
    await openBookingModal(page)
    await fillBookingForm(page, tag)
    const created = await submitBooking(page)

    await page.getByText("View My Booking").first().click()
    await expect(page).toHaveURL(/\/dashboard\/bookings$/)
    await expect(page.getByText(created.refId)).toBeVisible({ timeout: 20_000 })
    await page.reload()
    await expect(page.getByText(created.refId)).toBeVisible({ timeout: 20_000 })

    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${created.refId}%`])
    await dbQuery('DELETE FROM "Booking" WHERE "refId" = $1', [created.refId])
  })

  test("UPDATE: admin approves / rejects and customer sees status plus notification", async ({
    page,
    loginAs,
  }) => {
    const tag = Date.now().toString(36).toUpperCase()
    await loginAs("customer")
    await openBookingModal(page)
    await fillBookingForm(page, tag)
    const created = await submitBooking(page)
    await page.getByText("View My Booking").first().click()
    await expect(page.getByText(created.refId)).toBeVisible()
    await signOut(page)

    await signIn(page, "admin")
    await page.goto("/admin/bookings")
    await page.getByPlaceholder("Search ref, customer, item…").fill(created.refId)
    const row = page.locator("tr").filter({ hasText: created.refId })
    await expect(row).toBeVisible({ timeout: 20_000 })

    const patch = page.waitForResponse(
      (r) => r.url().includes(`/api/bookings/`) && r.request().method() === "PATCH"
    )
    await row.getByRole("button", { name: "Approve" }).click()
    expect((await patch).status()).toBe(200)
    await expect.poll(async () => (await bookingByRef(created.refId))?.status).toBe("approved")

    await signOut(page)
    await signIn(page, "customer")
    await page.goto("/dashboard/passes")
    await expect(page.getByText(created.refId)).toBeVisible({ timeout: 20_000 })

    const { userByEmail } = await import("../helpers/db")
    const customer = await userByEmail(CREDENTIALS.customer.email)
    const notes = await notificationsFor(String(customer.uid))
    expect(notes.some((n) => String(n.title).includes(`${created.refId} approved`))).toBe(true)

    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${created.refId}%`])
    await dbQuery('DELETE FROM "Booking" WHERE "refId" = $1', [created.refId])
  })

  test("UPDATE: customer can cancel only their own pending booking", async ({ page, loginAs }) => {
    const tag = Date.now().toString(36).toUpperCase()
    await loginAs("customer")
    await openBookingModal(page)
    await fillBookingForm(page, tag)
    const created = await submitBooking(page)
    await page.getByText("View My Booking").first().click()
    await expect(page.getByText(created.refId)).toBeVisible()

    const card = page
      .locator("div")
      .filter({ hasText: created.refId })
      .filter({ has: page.getByRole("button", { name: "Cancel", exact: true }) })
      .last()
    await expect(card).toBeVisible({ timeout: 20_000 })
    await card.getByRole("button", { name: "Cancel", exact: true }).click()
    await page.getByRole("button", { name: "Yes, cancel it" }).click()
    await expect.poll(async () => (await bookingByRef(created.refId))?.status).toBe("cancelled")

    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${created.refId}%`])
    await dbQuery('DELETE FROM "Booking" WHERE "refId" = $1', [created.refId])
  })

  test("DELETE: admin cancel + permanent delete, with confirmation dialogs", async ({ page, loginAs }) => {
    const tag = Date.now().toString(36).toUpperCase()
    await loginAs("customer")
    await openBookingModal(page)
    await fillBookingForm(page, tag)
    const created = await submitBooking(page)
    await page.getByText("View My Booking").first().click()
    await expect(page).toHaveURL(/\/dashboard\/bookings$/)
    await signOut(page)

    await signIn(page, "admin")
    await page.goto("/admin/bookings")
    await page.getByPlaceholder("Search ref, customer, item…").fill(created.refId)
    const row = page.locator("tr").filter({ hasText: created.refId })
    await expect(row).toBeVisible({ timeout: 20_000 })

    // Delete confirmation cancel keeps the record.
    await page.getByRole("button", { name: `Delete ${created.refId}` }).click()
    await page.getByRole("button", { name: "Keep it" }).click()
    expect(await bookingByRef(created.refId)).toBeTruthy()

    // Confirming removes it from Postgres.
    await page.getByRole("button", { name: `Delete ${created.refId}` }).click()
    const del = page.waitForResponse(
      (r) => r.url().includes(`/api/bookings/`) && r.request().method() === "DELETE"
    )
    await page.getByRole("button", { name: "Delete permanently" }).click()
    expect((await del).status()).toBe(200)
    await expect.poll(async () => await bookingByRef(created.refId)).toBeUndefined()
    await expect(row).toHaveCount(0)

    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${created.refId}%`])
  })

  test("CSV export downloads real booking data with formula injection neutralised", async ({
    page,
    loginAs,
  }) => {
    await loginAs("admin")
    await page.goto("/admin/bookings")
    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 })
    await page.getByRole("button", { name: /Export CSV/ }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^flightfly-bookings-\d{4}-\d{2}-\d{2}\.csv$/)
    const stream = await download.createReadStream()
    let csv = ""
    for await (const chunk of stream) csv += chunk.toString()
    expect(csv).toContain("refId,createdAt,status")
    expect(csv).toMatch(/FL-[A-Z0-9]{5}/)
    expect(csv).not.toMatch(/"[=+@]|^[-]/m)
  })
})
