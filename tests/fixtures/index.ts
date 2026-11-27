import { test as base, expect, type Page } from "@playwright/test"
import { CREDENTIALS, getIdToken } from "../helpers/firebase-token"

export type Role = "admin" | "customer"

export interface BrowserIssue {
  type: string
  text: string
  url?: string
}

export interface QaFixtures {
  issues: BrowserIssue[]
  loginAs: (role: Role) => Promise<void>
  apiRequestAs: (role: Role) => Promise<(path: string, init?: RequestInit) => Promise<Response>>
}

export const test = base.extend<QaFixtures>({
  issues: async ({}, use) => {
    const issues: BrowserIssue[] = []
    await use(issues)
  },

  page: async ({ page, issues }, use) => {
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") {
        issues.push({ type: `console:${message.type()}`, text: message.text(), url: page.url() })
      }
    })
    page.on("pageerror", (error) => {
      issues.push({ type: "pageerror", text: error.message, url: page.url() })
    })
    page.on("requestfailed", (request) => {
      const failure = request.failure()
      if (failure && !failure.errorText.includes("ERR_ABORTED")) {
        issues.push({ type: "requestfailed", text: failure.errorText, url: request.url() })
      }
    })
    await use(page)
  },

  loginAs: async ({ page }, use) => {
    await use(async (role: Role) => {
      const { email, password } = CREDENTIALS[role]
      await page.goto("/login")
      await page.locator("#login-email").fill(email)
      await page.locator("#login-pass").fill(password)
      await page.getByRole("button", { name: "Sign in" }).click()
      await page.waitForURL(
        (url) => url.pathname === (role === "admin" ? "/admin" : "/dashboard"),
        { timeout: 45_000 }
      )
      await expect(page.locator("main").first()).toBeVisible()
    })
  },

  apiRequestAs: async ({}, use) => {
    await use(async (role: Role) => {
      const { email, password } = CREDENTIALS[role]
      const token = await getIdToken(email, password)
      const baseURL = process.env.QA_BASE_URL || "http://localhost:3100"
      return (path: string, init: RequestInit = {}) =>
        fetch(new URL(path, baseURL).toString(), {
          ...init,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(init.headers || {}),
          },
        })
    })
  },
})

export { expect, type Page }
