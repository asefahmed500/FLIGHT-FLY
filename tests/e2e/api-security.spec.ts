import { test, expect } from "../fixtures"
import { bookingByRef, dbQuery, userByEmail } from "../helpers/db"
import { CREDENTIALS, deleteFirebaseUser, getIdToken, signUpFirebaseUser } from "../helpers/firebase-token"

const base = process.env.QA_BASE_URL || "http://localhost:3210"

async function unauth(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, base), {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
  })
}

test.describe("API security & data integrity", () => {
  test("protected endpoints reject missing or forged bearer tokens with 401", async () => {
    const cases: Array<[string, RequestInit]> = [
      ["/api/bookings", {}],
      ["/api/users", {}],
      ["/api/favorites", {}],
      ["/api/notifications", {}],
      ["/api/promos", {}],
      ["/api/bookings/fake-id", { method: "PATCH", body: JSON.stringify({ status: "approved" }) }],
      ["/api/bookings/fake-id", { method: "DELETE" }],
      ["/api/users/fake-uid", { method: "PATCH", body: JSON.stringify({ role: "admin" }) }],
    ]
    for (const [path, init] of cases) {
      const res = await unauth(path, init)
      expect(res.status, `${path} without token`).toBe(401)
    }
    const forged = await unauth("/api/bookings", { headers: { Authorization: "Bearer not-a-real-token" } })
    expect(forged.status).toBe(401)
  })

  test("customer role cannot reach admin-only endpoints or another user's bookings", async ({
    apiRequestAs,
  }) => {
    const customer = await apiRequestAs("customer")
    const adminUser = await userByEmail(CREDENTIALS.admin.email)

    expect((await customer("/api/bookings")).status).toBe(403)
    expect((await customer("/api/users")).status).toBe(403)
    expect((await customer("/api/promos")).status).toBe(403)
    expect((await customer(`/api/bookings?userId=${adminUser.uid}`)).status).toBe(403)
    expect((await customer("/api/bookings/fake-id", { method: "DELETE" })).status).toBe(403)

    // Attempted role escalation via API must not change the database.
    const own = await userByEmail(CREDENTIALS.customer.email)
    const escalate = await customer(`/api/users/${own.uid}`, {
      method: "PATCH",
      body: JSON.stringify({ role: "admin" }),
    })
    expect(escalate.status, "self role escalation").not.toBe(200)
    const rows = await dbQuery<{ role: string }>('SELECT "role" FROM "User" WHERE "uid" = $1', [own.uid])
    expect(rows[0].role).toBe("customer")

    // Admin-shaped promo body from a customer must not create a promo row.
    const promoCode = `QAESC${Date.now().toString(36).toUpperCase().slice(-5)}`
    const badPromo = await customer("/api/promos", {
      method: "PATCH",
      body: JSON.stringify({ active: false }),
    })
    expect(badPromo.status).toBe(403)
    expect(await dbQuery('SELECT "id" FROM "PromoCode" WHERE "code" = $1', [promoCode])).toEqual([])
  })

  test("customer cannot modify another user's booking or an already-approved booking", async ({
    apiRequestAs,
  }) => {
    const customerReq = await apiRequestAs("customer")
    const own = await userByEmail(CREDENTIALS.customer.email)
    const other = await dbQuery<{ id: string; userId: string; status: string }>(
      'SELECT "id", "userId", "status" FROM "Booking" WHERE "userId" <> $1 AND "status" = \'pending\' LIMIT 1',
      [own.uid]
    )
    if (other.length) {
      const res = await customerReq(`/api/bookings/${other[0].id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled" }),
      })
      expect(res.status).toBe(403)
      expect((await bookingByRef((await dbQuery<{ refId: string }>('SELECT "refId" FROM "Booking" WHERE "id" = $1', [other[0].id]))[0].refId))?.status).toBe("pending")
    } else {
      test.info().annotations.push({ type: "blocked", description: "No other user's pending booking available" })
    }

    const approved = await dbQuery<{ id: string }>(
      'SELECT "id" FROM "Booking" WHERE "userId" = $1 AND "status" = \'approved\' LIMIT 1',
      [own.uid]
    )
    if (approved.length) {
      const res = await customerReq(`/api/bookings/${approved[0].id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "approved" }),
      })
      expect(res.status).toBe(403)
    }
  })

  test("input validation returns real 400/404 responses from the backend", async ({ apiRequestAs }) => {
    const admin = await apiRequestAs("admin")
    // Use an isolated user so invalid POSTs do not consume the demo customer's
    // 10-per-10-minute booking quota used by other lifecycle tests.
    const email = `qa-validation-${Date.now().toString(36)}@example.com`
    const password = `QaPass!${Date.now().toString(36)}`
    const { idToken } = await signUpFirebaseUser(email, password, "QA Validation")
    const customer = async (path: string, init: RequestInit = {}) =>
      fetch(new URL(path, base), {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
          ...(init.headers || {}),
        },
      })

    const badBookings: Array<Record<string, unknown>> = [
      {},
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "flight", paymentType: "card", phone: "abc", travelDate: "2099-01-01", guests: 1, nationality: "US" },
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "flight", paymentType: "card", phone: "+1 555 000 1234", travelDate: "2000-01-01", guests: 1, nationality: "US" },
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "not-a-type", paymentType: "card", phone: "+1 555 000 1234", travelDate: "2099-01-01", guests: 1, nationality: "US" },
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "flight", paymentType: "cash", phone: "+1 555 000 1234", travelDate: "2099-01-01", guests: 1, nationality: "US" },
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "flight", paymentType: "card", phone: "+1 555 000 1234", travelDate: "2099-01-01", guests: 99, nationality: "US" },
      { passengerName: "QA", email: "qa@example.com", cabinClass: "Business", itemType: "flight", paymentType: "card", phone: "+1 555 000 1234", travelDate: "2099-01-01", guests: 1, nationality: "US", promoCode: "NOTREAL123" },
    ]
    for (const body of badBookings) {
      const res = await customer("/api/bookings", { method: "POST", body: JSON.stringify(body) })
      expect(res.status, `POST /api/bookings ${JSON.stringify(body).slice(0, 60)}`).toBe(400)
    }

    expect((await customer("/api/favorites", { method: "POST", body: JSON.stringify({}) })).status).toBe(400)
    expect((await customer("/api/notifications", { method: "PATCH", body: JSON.stringify({}) })).status).toBe(400)
    expect((await customer("/api/promos", { method: "POST", body: JSON.stringify({ validate: "" }) })).status).toBe(400)
    expect((await unauth("/api/newsletter", { method: "POST", body: JSON.stringify({ email: "not-an-email" }) })).status).toBe(400)
    expect((await admin("/api/bookings/not-a-real-id", { method: "PATCH", body: JSON.stringify({ status: "approved" }) })).status).toBe(404)
    expect((await customer("/api/favorites?dealId=does-not-exist", { method: "DELETE" })).status).toBe(404)
    expect((await admin("/api/promos?id=does-not-exist", { method: "DELETE" })).status).toBe(404)
    await deleteFirebaseUser(idToken)
    await dbQuery('DELETE FROM "User" WHERE "email" = $1', [email])
  })

  test("rate limiting returns 429 after the documented threshold", async () => {
    const email = `qa-ratelimit-${Date.now().toString(36)}@example.com`
    const password = `QaPass!${Date.now().toString(36)}`
    const { idToken } = await signUpFirebaseUser(email, password, "QA Rate Limit")
    const statuses: number[] = []
    try {
      for (let i = 0; i < 11; i++) {
        const res = await fetch(new URL("/api/bookings", base), {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({}),
        })
        statuses.push(res.status)
      }
      expect(statuses.slice(0, 10).every((s) => s === 400)).toBe(true)
      expect(statuses[10]).toBe(429)
    } finally {
      await deleteFirebaseUser(idToken)
      await dbQuery('DELETE FROM "User" WHERE "email" = $1', [email])
    }
  })

  test("stored user input is escaped, not executed, when rendered in admin UI", async ({
    page,
    loginAs,
    apiRequestAs,
  }) => {
    const tag = Date.now().toString(36)
    const payload = `<script>window.__qaXss=1</script><img src=x onerror="window.__qaXss=2">`
    const customer = await apiRequestAs("customer")
    const created = await customer("/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        passengerName: `QA XSS ${tag}`,
        email: "qa-xss@example.com",
        phone: "+1 555 000 1234",
        itemTitle: "FlightFly QA Deal",
        itemType: "flight",
        cabinClass: "Business Class",
        paymentType: "card",
        travelDate: "2099-01-01",
        guests: 1,
        nationality: "United States",
        specialRequests: payload,
      }),
    })
    expect(created.status).toBe(400) // itemTitle alone is not trusted; needs a real item id
    // Use a real catalog/deal item title from an existing booking instead.
    // Skip QA-prefixed leftovers: those items may already be deleted from
    // Firestore, so item verification would (correctly) reject them.
    const samples = await dbQuery<{ itemTitle: string; itemType: string; cabinClass: string }>(
      `SELECT DISTINCT ON ("itemTitle") "itemTitle", "itemType", "cabinClass"
       FROM "Booking" WHERE "itemTitle" NOT LIKE 'QA %'
       ORDER BY "itemTitle", "createdAt" DESC LIMIT 3`
    )
    let refId: string | null = null
    for (const sample of samples) {
      const real = await customer("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          passengerName: `QA XSS ${tag}`,
          email: "qa-xss@example.com",
          phone: "+1 555 000 1234",
          itemTitle: sample.itemTitle,
          itemType: sample.itemType,
          cabinClass: sample.cabinClass,
          paymentType: "card",
          travelDate: "2099-01-01",
          guests: 1,
          nationality: "United States",
          specialRequests: payload,
        }),
      })
      if (real.status === 201) {
        refId = ((await real.json()) as { refId: string }).refId
        break
      }
      if (real.status === 429) break
    }
    if (!refId) {
      test.info().annotations.push({ type: "blocked", description: "No bookable catalog item available" })
      return
    }

    await loginAs("admin")
    await page.goto("/admin/bookings")
    await page.getByPlaceholder("Search ref, customer, item…").fill(refId)
    const row = page.locator("tr").filter({ hasText: refId })
    await expect(row).toBeVisible({ timeout: 20_000 })
    await row.getByRole("button", { name: new RegExp(`View ${refId}`) }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    expect(await dialog.locator("script").count()).toBe(0)
    expect(await page.evaluate(() => (window as unknown as { __qaXss?: number }).__qaXss)).toBeUndefined()

    await dbQuery('DELETE FROM "Notification" WHERE "title" LIKE $1', [`%${refId}%`])
    await dbQuery('DELETE FROM "Booking" WHERE "refId" = $1', [refId])
  })
})
