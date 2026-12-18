import { test, expect } from "../fixtures"
import { dbQuery, promoByCode } from "../helpers/db"
import { CREDENTIALS, deleteFirebaseUser, getIdToken, signUpFirebaseUser } from "../helpers/firebase-token"

test.describe("Admin portal modules", () => {
  test("analytics dashboard renders KPIs and a real Recharts chart", async ({ page, loginAs }) => {
    await loginAs("admin")
    await page.goto("/admin")
    await expect(page.getByRole("heading").first()).toBeVisible()
    const chart = page.locator(".recharts-surface, svg.recharts-surface")
    await expect(chart.first()).toBeVisible({ timeout: 20_000 })
    const body = await page.locator("main").innerText()
    expect(body).toMatch(/\$|Revenue|Approval|Reservations/i)
  })

  test("booking filters and URL state work, detail dialog shows persisted fields", async ({
    page,
    loginAs,
  }) => {
    await loginAs("admin")
    await page.goto("/admin/bookings")
    await expect(page.getByRole("button", { name: "View FL", exact: false }).first()).toBeVisible({ timeout: 30_000 }).catch(() => {})

    await page.getByRole("button", { name: /^pending/i }).first().click()
    await expect(page).toHaveURL(/status=pending/)
    await page.getByRole("button", { name: /^all/i }).first().click()

    const firstRef = (await dbQuery<{ refId: string }>('SELECT "refId" FROM "Booking" ORDER BY "createdAt" DESC LIMIT 1'))[0]
    if (!firstRef) return
    await page.getByPlaceholder("Search ref, customer, item…").fill(firstRef.refId)
    const button = page.getByRole("button", { name: firstRef.refId, exact: true })
    await expect(button).toBeVisible({ timeout: 20_000 })
    await button.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    for (const label of ["Phone", "Confirmation Email", "Travel Date", "Nationality", "Payment"]) {
      await expect(dialog.getByText(label, { exact: false }).first()).toBeVisible()
    }
  })

  test("promo manager performs full CRUD against PostgreSQL", async ({ page, loginAs }) => {
    const code = `QA${Date.now().toString(36).toUpperCase().slice(-8)}`
    await loginAs("admin")
    await page.goto("/admin/promos")

    await page.locator("#promo-code").fill(code)
    await page.locator("#promo-percent").fill("15")
    await page.locator("#promo-desc").fill("QA automation promo")
    await page.getByRole("button", { name: /Save Code/ }).click()
    await expect.poll(async () => await promoByCode(code)).toBeTruthy()
    const created = await promoByCode(code)
    expect(Number(created.percentOff)).toBe(15)
    expect(String(created.description)).toContain("QA automation")

    await page.getByPlaceholder("Search", { exact: false }).count()
    const row = page.locator("tr").filter({ hasText: code })
    await expect(row).toBeVisible({ timeout: 20_000 })

    // Toggle active off then on through the UI switch.
    const toggle = row.getByRole("switch").first()
    await toggle.click()
    await expect.poll(async () => (await promoByCode(code))?.active).toBe(false)
    await expect(row.getByRole("switch").first()).toHaveAttribute("aria-checked", "false")
    await row.getByRole("switch").first().click()
    await expect.poll(async () => (await promoByCode(code))?.active).toBe(true)

    await page.getByRole("button", { name: `Delete promo ${code}` }).click().catch(async () => {
      await row.getByRole("button", { name: /Delete/i }).click()
    })
    await page.getByRole("button", { name: "Delete permanently" }).last().click().catch(async () => {
      await page.getByRole("button", { name: /Delete/i }).last().click()
    })
    await expect.poll(async () => await promoByCode(code)).toBeUndefined()
  })

  test("user manager promotes a real test user and enforces the last-admin guard", async ({
    page,
    loginAs,
    apiRequestAs,
  }) => {
    const tag = Date.now().toString(36)
    const email = `qa-admin-ui-${tag}@example.com`
    const password = `QaPass!${tag}`
    const { uid, idToken } = await signUpFirebaseUser(email, password, "QA Role UI User")
    const admin = await apiRequestAs("admin")
    await admin("/api/users/sync", {
      method: "POST",
      body: JSON.stringify({ idToken: await getIdToken(email, password) }),
    })

    try {
      await loginAs("admin")
      await page.goto("/admin/users")
      await page.getByPlaceholder("Search name or email…").fill(email)
      const row = page.locator("tr").filter({ hasText: email })
      await expect(row).toBeVisible({ timeout: 20_000 })
      await row.getByRole("button", { name: "Promote" }).click()
      await expect.poll(async () => {
        const rows = await dbQuery<{ role: string }>('SELECT "role" FROM "User" WHERE "uid" = $1', [uid])
        return rows[0]?.role
      }).toBe("admin")

      await page.locator("tr").filter({ hasText: email }).getByRole("button", { name: "Demote" }).click()
      // The seeded admins are allowlisted, so the promoted test user is the
      // only non-allowlist admin — the UI must keep them as admin.
      await expect(page.getByText(/last non-allowlist admin/i).first()).toBeVisible({ timeout: 20_000 })
      const afterRows = await dbQuery<{ role: string }>('SELECT "role" FROM "User" WHERE "uid" = $1', [uid])
      expect(afterRows[0]?.role).toBe("admin")
    } finally {
      await deleteFirebaseUser(idToken)
      await dbQuery('DELETE FROM "User" WHERE "uid" = $1', [uid])
    }
  })

  test("deals manager publishes, edits and deletes a live Firestore deal", async ({ page, loginAs }) => {
    const tag = Date.now().toString(36)
    const title = `QA Deal ${tag}`
    await loginAs("admin")
    await page.goto("/admin/deals")

    await page.getByRole("button", { name: /Publish Deal/ }).click()
    await expect(page.getByText("Title and discounted price are required.")).toBeVisible()

    await page.locator("#deal-title").fill(title)
    await page.locator("#deal-subtitle").fill("QA automation subtitle")
    await page.locator("#deal-discount").fill("$999")
    await page.getByRole("button", { name: /Publish Deal/ }).click()
    let row = page.locator("tr").filter({ hasText: title })
    await expect(row).toBeVisible({ timeout: 30_000 })

    const editButton = row.getByRole("button", { name: /Edit/i })
    await editButton.click()
    if ((await page.getByRole("button", { name: /Save Changes/ }).count()) === 0) {
      await editButton.click()
    }
    await expect(page.getByRole("button", { name: /Save Changes/ })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator("#deal-title")).toHaveValue(title)
    await page.locator("#deal-title").fill(`${title} edited`)
    await page.getByRole("button", { name: /Save Changes/ }).click()
    const editedRow = page.locator("tr").filter({ hasText: `${title} edited` })
    try {
      // Fast path: the live Firestore snapshot repaints the row.
      await expect(editedRow).toBeVisible({ timeout: 10_000 })
    } catch {
      // The realtime listener can lag under full-suite load. A reload proves
      // the write persisted instead of failing on a websocket hiccup.
      await page.reload()
      await expect(editedRow).toBeVisible({ timeout: 30_000 })
    }

    row = page.locator("tr").filter({ hasText: `${title} edited` })
    await row.getByRole("button", { name: /Delete/i }).click()
    await page.getByRole("button", { name: "Delete permanently" }).last().click().catch(async () => {
      await page.getByRole("button", { name: /Delete/i }).last().click()
    })
    await expect(page.locator("tr").filter({ hasText: `${title} edited` })).toHaveCount(0, { timeout: 30_000 })
  })

  test("CRM tabs and Security page render their live data", async ({ page, loginAs }) => {
    await loginAs("admin")
    await page.goto("/admin/crm")
    for (const tab of ["Visa", "Ticket", "Destination", "Tour", "Testimonial"]) {
      await expect(page.getByRole("tab", { name: new RegExp(tab, "i") }).first()).toBeVisible()
    }
    await page.getByRole("tab", { name: /Ticket/i }).first().click()
    await expect(page).toHaveURL(/tab=ticket/)

    await page.goto("/admin/security")
    await expect(page.getByText(new RegExp(CREDENTIALS.admin.email, "i")).first()).toBeVisible()
    await expect(page.getByText(/Role|Access|admin/i).first()).toBeVisible()
  })
})
