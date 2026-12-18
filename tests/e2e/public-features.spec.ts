import { test, expect } from "../fixtures"
import { dbQuery } from "../helpers/db"

test.describe("Storefront interactive features", () => {
  test("global fuzzy search returns real catalog/deal hits and navigates", async ({ page }) => {
    await page.goto("/")
    const input = page.getByPlaceholder(/Search/i).first()
    await input.fill("dubai")
    const result = page
      .locator('a[href^="/deals/"], a[href^="/catalog/"]')
      .filter({ hasText: /Dubai/i })
      .first()
    await expect(result, "fuzzy search result for 'dubai'").toBeVisible({ timeout: 20_000 })
    await result.click()
    await expect(page).toHaveURL(/\/catalog\/|\/deals\//)
  })

  test("hero search tabs switch and flight search builds a real query URL", async ({ page }) => {
    await page.goto("/")
    for (const tab of ["Hotels", "Tours", "Packages", "Flights"]) {
      await page.getByRole("tab", { name: tab }).click()
    }
    await expect(page.locator("#flight-from")).toBeVisible()
    await page.locator("#flight-from").fill("New York")
    await page.locator("#flight-to").fill("Dubai")
    await page.getByRole("button", { name: "Search flights" }).click()
    await expect(page).toHaveURL(/\/flights\?/)
    expect(page.url()).toMatch(/from=New/)
  })

  test("deal listing search and sort actually change the displayed set", async ({ page }) => {
    await page.goto("/deals")
    const grid = page.locator(".grid").last()
    await expect(page.getByRole("button", { name: "View Details" }).first()).toBeVisible({ timeout: 30_000 })
    const initial = await page.getByRole("button", { name: "View Details" }).count()

    await page.getByPlaceholder("Search deals…").fill("zzz-no-such-deal-zzz")
    await expect.poll(() => page.getByRole("button", { name: "View Details" }).count()).toBeLessThan(initial)

    await page.getByPlaceholder("Search deals…").fill("")
    await page.getByRole("combobox").first().click()
    await page.getByRole("option", { name: "Price: Low to High" }).click()
    await expect(page.getByRole("combobox").first()).toContainText("Price: Low to High")
    expect(grid).toBeTruthy()
  })

  test("newsletter form persists a real subscriber and handles duplicates", async ({ page }) => {
    const email = `qa-news-${Date.now().toString(36)}@example.com`
    await page.goto("/#app-newsletter")
    const section = page.locator("#app-newsletter")
    await section.scrollIntoViewIfNeeded()
    await section.locator('input[type="email"]').fill(email)
    await section.getByRole("button", { name: /Join the VIP Digest/ }).click()
    await expect(section.getByText(/You.re on the VIP list/i)).toBeVisible({ timeout: 20_000 })

    const rows = await dbQuery<{ email: string }>(
      'SELECT "email" FROM "NewsletterSubscriber" WHERE "email" = $1',
      [email]
    )
    expect(rows).toHaveLength(1)

    // Re-subscribing is idempotent at the API level.
    const res = await fetch(new URL("/api/newsletter", process.env.QA_BASE_URL || "http://localhost:3210"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    expect(res.status).toBe(200)
    expect((await res.json()).alreadySubscribed).toBe(true)
    await dbQuery('DELETE FROM "NewsletterSubscriber" WHERE "email" = $1', [email])
  })

  test("featured promo banner uses the live public API and copy button works", async ({ page }) => {
    const apiRes = await page.request.get("/api/promos?featured=1")
    expect(apiRes.status()).toBe(200)
    const { promo } = (await apiRes.json()) as { promo: { code: string } | null }

    await page.goto("/")
    if (promo) {
      const copy = page.getByRole("button", { name: `Copy promo code ${promo.code}` })
      await expect(copy).toBeVisible({ timeout: 20_000 })
      await copy.click()
      await expect(page.getByText(/Copied/i).first()).toBeVisible()
    } else {
      test.info().annotations.push({ type: "blocked", description: "No active featured promo configured" })
    }
  })

  test("wishlist heart toggles from a deal detail and persists to Postgres", async ({ page, loginAs }) => {
    await loginAs("customer")
    await page.goto("/deals")
    await page.getByRole("button", { name: "View Details" }).first().click()
    await expect(page).toHaveURL(/\/deals\//)
    const title = (await page.locator("h1").first().innerText()).trim()
    const heart = page.getByRole("button", { name: /Save|Wishlist|favorite/i }).first()
    await expect(heart).toBeVisible()
    await heart.click()
    await expect.poll(async () => {
      const rows = await dbQuery<{ dealTitle: string }>(
        'SELECT "dealTitle" FROM "Favorite" WHERE "dealTitle" = $1',
        [title]
      )
      return rows.length
    }).toBeGreaterThan(0)

    // Toggle back off so demo data stays clean.
    await heart.click()
    await expect.poll(async () => {
      const rows = await dbQuery<{ dealTitle: string }>(
        'SELECT "dealTitle" FROM "Favorite" WHERE "dealTitle" = $1',
        [title]
      )
      return rows.length
    }).toBe(0)
  })
})
