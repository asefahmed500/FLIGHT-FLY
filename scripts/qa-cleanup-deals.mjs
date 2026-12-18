// Removes leftover "QA Deal ..." documents from the Firestore `deals`
// collection. E2E runs create these through the admin Deals Manager; a failed
// run can leave them visible on the landing page.
//
// Usage: node scripts/qa-cleanup-deals.mjs [--dry-run]

import { requireEnv } from "./env.mjs"

const API_KEY = requireEnv("NEXT_PUBLIC_FIREBASE_API_KEY")
const PROJECT = requireEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID")
const EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@flightfly.com"
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || "Admin@12345"
const DRY_RUN = process.argv.includes("--dry-run")

const DB = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`

async function json(url, options) {
  const res = await fetch(url, options)
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, body }
}

async function main() {
  const auth = await json(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true }),
    }
  )
  if (!auth.ok) {
    console.error(`[FAIL] Sign-in failed: ${auth.body?.error?.message || auth.status}`)
    process.exit(1)
  }
  const headers = { Authorization: `Bearer ${auth.body.idToken}` }

  const list = await json(`${DB}/deals?pageSize=300`, { headers })
  if (!list.ok) {
    console.error(`[FAIL] Listing deals failed: ${list.body?.error?.message || list.status}`)
    process.exit(1)
  }

  const leftovers = (list.body.documents || []).filter((doc) => {
    const title = doc.fields?.title?.stringValue || ""
    return title.startsWith("QA Deal")
  })

  if (!leftovers.length) {
    console.log("[OK] No leftover QA deals.")
    return
  }

  for (const doc of leftovers) {
    const id = doc.name.split("/").pop()
    const title = doc.fields?.title?.stringValue
    if (DRY_RUN) {
      console.log(`[DRY] would delete ${id} (${title})`)
      continue
    }
    const res = await json(`${DB}/deals/${id}`, { method: "DELETE", headers })
    console.log(res.ok ? `[OK] deleted ${id} (${title})` : `[FAIL] ${id}: ${res.body?.error?.message || res.status}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
