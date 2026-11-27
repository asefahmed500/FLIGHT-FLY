import { test, expect } from "../fixtures"
import { dbQuery } from "../helpers/db"

test("headed Chromium launches, app loads, auth works, database is reachable", async ({
  page,
  loginAs,
  issues,
}) => {
  await page.goto("/")
  await expect(page).toHaveTitle(/FlightFly/i)

  const [users] = await dbQuery<{ count: string }>('SELECT COUNT(*)::text AS count FROM "User"')
  expect(Number(users.count)).toBeGreaterThan(0)

  await loginAs("admin")
  await expect(page).toHaveURL(/\/admin$/)

  // 429 responses are the documented in-memory rate limit under repeated QA logins.
  const hardIssues = issues.filter(
    (i) =>
      (i.type === "pageerror" || i.type === "console:error") && !/429|Too Many Requests/.test(i.text)
  )
  expect(hardIssues).toEqual([])
})
