import { NextResponse } from "next/server"
import { verifyIdToken, syncUser } from "@/lib/server-auth"
import { rateLimit, clientKeyFromReq } from "@/lib/rate-limit"

export const runtime = "nodejs"

export async function POST(req: Request) {
  // Each call costs a Google verification round-trip — cap calls per client IP.
  const rl = rateLimit(`sync:${clientKeyFromReq(req)}`, 120, 10 * 60 * 1000)
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many sync attempts. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    )
  }

  let body: { idToken?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  const identity = await verifyIdToken(body.idToken)
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 })
  }

  try {
    const user = await syncUser(identity)
    return NextResponse.json({ user })
  } catch (err) {
    console.error("Sync user failed:", err)
    return NextResponse.json({ error: "Failed to sync user." }, { status: 500 })
  }
}