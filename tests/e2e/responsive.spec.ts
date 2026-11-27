import { test, expect } from "../fixtures"
import fs from "node:fs"
import path from "node:path"

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
]

const SHOT_DIR = path.resolve(process.cwd(), "tests/reports/screenshots")

test.beforeAll(() => fs.mkdirSync(SHOT_DIR, { recursive: true }))

for (const vp of VIEWPORTS) {
  test.describe(`Responsive ${vp.name} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    test("public pages have no horizontal overflow or runtime errors", async ({ page, issues }) => {
      const before = issues.length
      for (const route of ["/", "/deals", "/flights", "/login"]) {
        await page.goto(route)
        await expect(page.locator("body")).not.toBeEmpty()
        await expect
          .poll(
            async () =>
              await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            { timeout: 5000 }
          )
          .toBeLessThanOrEqual(1)
        await page.screenshot({
          path: path.join(SHOT_DIR, `${vp.name}-${route.replace(/\//g, "_") || "home"}.png`),
          fullPage: false,
          caret: "initial",
        })
      }
      const errors = issues
        .slice(before)
        .filter(
          (i) =>
            (i.type === "pageerror" || i.type === "console:error") &&
            !/429|Too Many Requests/.test(i.text)
        )
      expect(errors).toEqual([])
    })

    test("customer and admin portals remain usable", async ({ page, loginAs, issues }) => {
      const before = issues.length
      await loginAs("customer")
      for (const route of ["/dashboard", "/dashboard/bookings", "/dashboard/favorites"]) {
        await page.goto(route)
        await expect(page.locator("main")).toBeVisible()
        await expect
          .poll(
            async () =>
              await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            { timeout: 5000 }
          )
          .toBeLessThanOrEqual(1)
      }
      await page.screenshot({ path: path.join(SHOT_DIR, `${vp.name}-dashboard.png`), caret: "initial" })

      if (vp.width < 768) {
        await page.getByRole("button", { name: /Toggle Sidebar/i }).first().click()
      }
      await page.getByRole("button", { name: "Sign out" }).first().click()
      await page.waitForURL(/\/login$/)
      await page.locator("#login-email").fill("admin@flightfly.com")
      await page.locator("#login-pass").fill("Admin@12345")
      await page.getByRole("button", { name: "Sign in" }).click()
      await page.waitForURL(/\/admin$/, { timeout: 45_000 })
      await page.goto("/admin/bookings")
      await expect(page.locator("main")).toBeVisible()
      await expect
        .poll(
          async () =>
            await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          { timeout: 5000 }
        )
        .toBeLessThanOrEqual(1)
      await page.screenshot({ path: path.join(SHOT_DIR, `${vp.name}-admin.png`), caret: "initial" })

      const errors = issues
        .slice(before)
        .filter(
          (i) =>
            (i.type === "pageerror" || i.type === "console:error") &&
            !/429|Too Many Requests/.test(i.text)
        )
      expect(errors).toEqual([])
    })
  })
}

test.describe("Accessibility & non-functional checks", () => {
  test("interactive controls expose accessible names and images have alt attributes", async ({ page }) => {
    await page.goto("/")
    const unnamed = await page.evaluate(() =>
      Array.from(document.querySelectorAll("button, a[href]")).filter((el) => {
        const text = (el.textContent || "").trim()
        const aria = el.getAttribute("aria-label")
        const title = el.getAttribute("title")
        return !text && !aria && !title
      }).map((el) => el.outerHTML.slice(0, 120))
    )
    expect(unnamed, "controls without accessible names").toEqual([])

    const altMissing = await page.evaluate(() =>
      Array.from(document.images).filter((img) => img.getAttribute("alt") === null).map((img) => img.src)
    )
    expect(altMissing, "images without alt attribute").toEqual([])
  })

  test("mobile navigation sheet exposes every top-level destination", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/")
    await page.getByRole("button", { name: "Open navigation menu" }).click()
    for (const label of ["Business & First Class", "Luxury Resorts", "Trending Tours", "Privacy Policy"]) {
      await expect(page.getByRole("link", { name: new RegExp(label) }).first()).toBeVisible()
    }
    const dealsLink = page.getByRole("link", { name: /Flash Deals/i }).first()
    await dealsLink.evaluate((el) => el.scrollIntoView({ block: "center" }))
    await dealsLink.click()
    await expect(page).toHaveURL(/\/deals$/)
  })

  test("first paint stays within a reasonable time budget", async ({ page }) => {
    const started = Date.now()
    const response = await page.goto("/")
    await expect(page.locator("h1").first()).toBeVisible()
    const elapsed = Date.now() - started
    expect(response?.status()).toBe(200)
    expect(elapsed, `homepage first contentful render took ${elapsed}ms`).toBeLessThan(30_000)
  })
})
