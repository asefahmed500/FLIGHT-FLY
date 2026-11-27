import { test, expect } from "../fixtures"

test.describe("Landing page redesign", () => {
  test("all new sections render with real content", async ({ page, issues }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { name: "Go further, with less noise." })).toBeVisible()
    await expect(page.getByText("Up to 25% off selected business and first-class cabins this month.")).toBeVisible()

    const steps = page.locator("section", { has: page.getByRole("heading", { name: "From idea to takeoff." }) })
    await expect(steps.locator("div.rounded-xl")).toHaveCount(3)
    const borderWidth = await steps.locator("div.rounded-xl").first().evaluate((el) => getComputedStyle(el).borderTopWidth)
    expect(borderWidth).not.toBe("0px")

    const chapters = page.locator("article", { has: page.getByRole("heading", { name: "Flights, without the noise" }) })
    await expect(chapters.locator("article")).toHaveCount(0)

    await expect(page.getByRole("heading", { name: "A few good reasons to go." })).toBeVisible()
    const cards = page.locator('#featured-deals [data-slot="card"]')
    await expect(cards).toHaveCount(3)
    const imageSources = await page.locator("#featured-deals img").evaluateAll((images) =>
      images.map((img) => img.getAttribute("src"))
    )
    expect(imageSources.every((src) => !src || src.startsWith("http"))).toBe(true)
    await expect(cards.first().locator('[data-slot="badge"]').first()).toBeVisible()

    await expect(page.getByRole("heading", { name: "Somewhere worth going." })).toBeVisible()
    for (const city of ["Dubai", "Paris", "Tokyo", "Maldives"]) {
      await expect(page.getByRole("link", { name: new RegExp(city) }).first()).toBeVisible()
    }
    await expect(page.getByText(/They handled the details/)).toBeVisible()
    await expect(page.getByRole("link", { name: "Start searching" })).toBeVisible()

    const hardIssues = issues.filter((i) => i.type === "pageerror" || i.type === "console:error")
    expect(hardIssues, JSON.stringify(hardIssues)).toEqual([])
  })

  test("CTA arrows render before their labels", async ({ page }) => {
    await page.goto("/")
    const link = page.getByRole("link", { name: "See all deals" })
    const firstChildIsIcon = await link.evaluate((el) => el.firstElementChild?.tagName.toLowerCase() === "svg")
    expect(firstChildIsIcon).toBe(true)
  })
})

test.describe("Concierge chatbot", () => {
  test("opens and answers using live deals", async ({ page, issues }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Open concierge chat" }).click()
    await expect(page.getByText("Fly · concierge")).toBeVisible()
    await page.getByRole("button", { name: "Show me deals" }).click()
    await expect(page.getByText(/Here's what's live right now|Live offers are published/)).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole("link", { name: "Go to dashboard" })).toBeVisible()
    await page.getByRole("button", { name: "Close chat" }).click()
    await expect(page.getByRole("button", { name: "Open concierge chat" })).toBeVisible()

    const hardIssues = issues.filter((i) => i.type === "pageerror" || i.type === "console:error")
    expect(hardIssues, JSON.stringify(hardIssues)).toEqual([])
  })
})

test.describe("Digital passes", () => {
  test("approved bookings render as real tickets with QR and PDF action", async ({ page, loginAs }) => {
    await loginAs("customer")
    await page.goto("/dashboard/passes")
    const pass = page.getByText("Digital travel pass").first()
    await expect(pass).toBeVisible()
    await expect(page.locator('img[alt^="QR code for booking"]').first()).toHaveAttribute("src", /^data:image\/png;base64,/)
    await expect(page.getByRole("button", { name: /E-Ticket PDF/ }).first()).toBeVisible()
    await expect(page.getByText("Confirmed · approved").first()).toBeVisible()
  })
})
