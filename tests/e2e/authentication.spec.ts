import { test, expect } from "../fixtures"
import { dbQuery } from "../helpers/db"
import {
  CREDENTIALS,
  deleteFirebaseUser,
  getIdToken,
  signUpFirebaseUser,
} from "../helpers/firebase-token"

test.describe("Authentication lifecycle", () => {
  test("empty login form shows field validation", async ({ page }) => {
    await page.goto("/login")
    await page.getByRole("button", { name: "Sign in" }).click()
    await expect(page.getByText("Email is required")).toBeVisible()
    await expect(page.getByText("Password must be at least 6 characters")).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test("wrong password is rejected by the real Firebase backend", async ({ page }) => {
    await page.goto("/login")
    await page.locator("#login-email").fill(CREDENTIALS.customer.email)
    await page.locator("#login-pass").fill("DefinitelyWrong123!")
    await page.getByRole("button", { name: "Sign in" }).click()
    await expect(
      page.locator("div").filter({ hasText: /incorrect password|invalid|try again|not found/i }).first()
    ).toBeVisible({ timeout: 20_000 })
    await expect(page).toHaveURL(/\/login$/)
  })

  test("demo account dropdown pre-fills credentials and signs in", async ({ page }) => {
    await page.goto("/login")
    await page.locator("#demo-account").click()
    await page.getByRole("option", { name: /Customer demo/ }).click()
    await expect(page.locator("#login-email")).toHaveValue(CREDENTIALS.customer.email)
    await expect(page.locator("#login-pass")).toHaveValue(CREDENTIALS.customer.password)
    await page.getByRole("button", { name: "Sign in" }).click()
    await page.waitForURL(/\/dashboard$/, { timeout: 45_000 })
  })

  test("session survives a full page reload, sign out clears it", async ({ page, loginAs }) => {
    await loginAs("customer")
    await page.reload()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.locator("main")).toBeVisible()

    await page.getByRole("button", { name: "Sign out" }).click()
    await page.waitForURL(/\/login$/, { timeout: 30_000 })
    await page.goto("/dashboard")
    await page.waitForURL(/\/login$/, { timeout: 30_000 })
  })

  test("legacy /login?tab links redirect to the split auth pages", async ({ page }) => {
    await page.goto("/login?tab=signup")
    await expect(page).toHaveURL(/\/register$/)
    await page.goto("/login?tab=forgot")
    await expect(page).toHaveURL(/\/forgot-password$/)
  })

  test("registration validates input, creates a real account, and persists it", async ({ page }) => {
    const tag = Date.now().toString(36)
    const email = `qa-register-${tag}@example.com`
    const password = `QaPass!${tag}`
    let idToken: string | null = null

    await page.goto("/register")
    await page.getByRole("button", { name: /Create account|Sign up/i }).click()
    await expect(page.getByText("Full name must be at least 2 characters")).toBeVisible()
    await expect(page.getByText("Email is required")).toBeVisible()
    await expect(page.getByText("Password must be at least 8 characters")).toBeVisible()

    await page.locator("#signup-name").fill("QA Traveler")
    await page.locator("#signup-email").fill(email)
    await page.locator("#signup-pass").fill(password)
    await page.getByRole("button", { name: /Create account|Sign up/i }).click()
    await page.waitForURL(/\/dashboard$/, { timeout: 45_000 })

    await expect.poll(async () =>
      await dbQuery<{ email: string; role: string }>(
        'SELECT "email", "role" FROM "User" WHERE "email" = $1',
        [email]
      )
    ).toHaveLength(1)
    const rows = await dbQuery<{ email: string; role: string }>(
      'SELECT "email", "role" FROM "User" WHERE "email" = $1',
      [email]
    )
    expect(rows[0].role).toBe("customer")

    idToken = await getIdToken(email, password)
    expect(idToken).toBeTruthy()
    await deleteFirebaseUser(idToken)
    await dbQuery('DELETE FROM "User" WHERE "email" = $1', [email])
  })

  test("forgot-password validates email and safely handles unknown accounts", async ({ page }) => {
    await page.goto("/forgot-password")
    await page.getByRole("button", { name: "Send reset link" }).click()
    await expect(page.getByText("Email is required")).toBeVisible()

    await page.locator("#forgot-email").fill("no-such-user-qa@example.com")
    await page.getByRole("button", { name: "Send reset link" }).click()
    // Firebase intentionally does not disclose account existence; either a
    // generic success view or an error is acceptable, but the form must react.
    await expect(
      page.getByText(/Reset link sent|not found|error|try again/i).first()
    ).toBeVisible({ timeout: 20_000 })
  })
})

test.describe("Role-based access control", () => {
  test("protected routes redirect unauthenticated visitors to login", async ({ page }) => {
    for (const path of ["/dashboard", "/dashboard/bookings", "/admin", "/admin/bookings", "/admin/users"]) {
      await page.goto(path)
      await page.waitForURL(/\/login$/, { timeout: 30_000 })
      expect(new URL(page.url()).pathname).toBe("/login")
    }
  })

  test("a customer cannot access the admin portal", async ({ page, loginAs }) => {
    await loginAs("customer")
    await page.goto("/admin")
    await page.waitForURL(/\/dashboard$/, { timeout: 30_000 })
  })

  test("an admin is routed to the admin portal, not the customer dashboard", async ({ page, loginAs }) => {
    await loginAs("admin")
    await page.goto("/dashboard")
    await page.waitForURL(/\/admin$/, { timeout: 30_000 })
  })

  test("a promoted test user gains admin rights and the last-admin guard holds", async ({
    page,
    apiRequestAs,
  }) => {
    const tag = Date.now().toString(36)
    const email = `qa-role-${tag}@example.com`
    const password = `QaPass!${tag}`
    const { uid, idToken } = await signUpFirebaseUser(email, password, "QA Role User")
    const admin = await apiRequestAs("admin")

    try {
      // New Firebase account may not be synced into Postgres yet.
      await admin("/api/users/sync", {
        method: "POST",
        body: JSON.stringify({ idToken: await getIdToken(email, password) }),
      })

      await expect.poll(async () => {
        const rows = await dbQuery<{ uid: string }>('SELECT "uid" FROM "User" WHERE "uid" = $1', [uid])
        return rows.length
      }).toBe(1)

      const before = await admin(`/api/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({ role: "admin" }),
      })
      expect(before.status).toBe(200)
      let rows = await dbQuery<{ role: string }>('SELECT "role" FROM "User" WHERE "uid" = $1', [uid])
      expect(rows[0].role).toBe("admin")

      const after = await admin(`/api/users/${uid}`, {
        method: "PATCH",
        body: JSON.stringify({ role: "customer" }),
      })
      // All seeded admins are allowlisted, so this promoted user is the only
      // non-allowlist admin. The server must refuse to leave zero admins.
      expect(after.status).toBe(400)
      const body = (await after.json()) as { error?: string }
      expect(body.error).toMatch(/last non-allowlist admin/i)
      rows = await dbQuery<{ role: string }>('SELECT "role" FROM "User" WHERE "uid" = $1', [uid])
      expect(rows[0].role).toBe("admin")
    } finally {
      await deleteFirebaseUser(idToken)
      await dbQuery('DELETE FROM "User" WHERE "uid" = $1', [uid])
    }
  })
})
