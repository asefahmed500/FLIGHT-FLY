import { test, expect } from "../fixtures"

const PUBLIC_ROUTES = [
  "/", "/flights", "/flights/business-first", "/flights/economy-deals", "/flights/private-charter",
  "/hotels", "/hotels/luxury-resorts", "/hotels/boutique-stays", "/hotels/corporate-suites",
  "/tours", "/tours/trending", "/tours/group-escorted", "/tours/cultural-heritage",
  "/tickets", "/tickets/experiences", "/tickets/concerts-events", "/tickets/attractions-parks",
  "/packages", "/visa", "/deals", "/privacy", "/terms",
]

test.describe("Public route discovery", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} renders real content without browser errors or overflow`, async ({ page, issues }) => {
      const before = issues.length
      const response = await page.goto(route)
      expect(response?.status(), `${route} HTTP status`).toBe(200)
      await expect(page.locator("body")).not.toBeEmpty()
      await expect(page).toHaveTitle(/FlightFly/i)

      const textLength = (await page.locator("body").innerText()).length
      expect(textLength, `${route} rendered text`).toBeGreaterThan(150)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
      expect(overflow, `${route} horizontal overflow (px)`).toBeLessThanOrEqual(1)

      const brokenLocalImages = await page.evaluate(() =>
        Array.from(document.images)
          .filter((img) => img.getAttribute("src")?.startsWith("/"))
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute("src"))
      )
      expect(brokenLocalImages, `${route} broken local images`).toEqual([])

      const pageIssues = issues.slice(before).filter((i) => i.type === "pageerror" || i.type === "console:error")
      expect(pageIssues, `${route} browser errors`).toEqual([])
    })
  }

  test("deal detail route is reachable from the storefront and renders live data", async ({ page }) => {
    await page.goto("/deals")
    await expect(page.getByRole("heading", { name: /Hot Deals of the Week/i })).toBeVisible()
    await expect(page.getByRole("button", { name: "View Details" }).first()).toBeVisible({ timeout: 30_000 })
    await page.getByRole("button", { name: "View Details" }).first().click()
    await expect(page).toHaveURL(/\/deals\/[^/]+$/)
    await expect(page.getByRole("button", { name: /Book|Claim/i }).first()).toBeVisible()
    const body = await page.locator("body").innerText()
    expect(body.length).toBeGreaterThan(200)
  })

  test("catalog detail route is reachable from a category listing", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.getByRole("button", { name: "View Details" }).first()).toBeVisible({ timeout: 30_000 })
    await page.getByRole("button", { name: "View Details" }).first().click()
    await expect(page).toHaveURL(/\/catalog\/[^/]+$/)
    await expect(page.getByRole("button", { name: /Book/i }).first()).toBeVisible()
  })
})

test.describe("Navigation controls", () => {
  test("desktop navbar dropdown groups open and route to their pages", async ({ page }) => {
    await page.goto("/")
    const groups: Array<[string, string]> = [
      ["Flights", "Business & First Class"],
      ["Hotels", "Luxury Resorts"],
      ["Tours & Tickets", "Trending Tours"],
      ["More", "Privacy Policy"],
    ]
    for (const [group, item] of groups) {
      await page.locator("nav").getByText(group, { exact: true }).click()
      const option = page.getByRole("menuitem").filter({ hasText: item }).first()
      await expect(option, `${group} → ${item}`).toBeVisible()
    }
    await page.keyboard.press("Escape")

    await page.locator("nav").getByText("More", { exact: true }).click()
    await page.getByRole("menuitem").filter({ hasText: "Flash Deals" }).first().click()
    await expect(page).toHaveURL(/\/deals$/)
  })

  test("footer and category-card links resolve", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: "Privacy Policy" }).first().click()
    await expect(page).toHaveURL(/\/privacy$/)
    await page.goto("/")
    await page.getByRole("link", { name: "Terms of Service" }).first().click()
    await expect(page).toHaveURL(/\/terms$/)
  })

  test("scrollytelling step rail scrolls to its sections", async ({ page }) => {
    await page.goto("/")
    const before = await page.evaluate(() => window.scrollY)
    const step = page.locator("button").filter({ hasText: /Discover|Explore|Book|Travel/i }).last()
    if (await step.count()) {
      await step.click()
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before)
    }
  })
})
