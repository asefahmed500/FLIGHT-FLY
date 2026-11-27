// Seeds demo bookings + notifications for the two demo accounts
// (admin@flightfly.com, asef@gmail.com) so the customer dashboard, passes
// page and admin tables look real when demoing the app.
//
// Idempotent: bookings with the DEMO- refId prefix are skipped if present.
//
// Usage: node scripts/seed-demo-bookings.mjs
// Requires NEXT_PUBLIC_FIREBASE_* in .env.local and DATABASE_URL in .env.

import pg from "pg"
import { env, requireEnv } from "./env.mjs"

const API_KEY = requireEnv("NEXT_PUBLIC_FIREBASE_API_KEY")

const ADMIN = { email: "admin@flightfly.com", password: "Admin@12345", name: "FlightFly Admin" }
const CUSTOMER = { email: "asef@gmail.com", password: "asef123456", name: "Asef Ahmed" }

const pool = new pg.Pool({ connectionString: env.DATABASE_URL || process.env.DATABASE_URL })

async function json(url, options) {
  const res = await fetch(url, options)
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, body }
}

// Sign in via Identity Toolkit; fall back to sign-up on fresh demo projects.
async function ensureAuthUser({ email, password }) {
  const signIn = await json(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  )
  if (signIn.ok) return { uid: signIn.body.localId, email: signIn.body.email || email }

  const retryable = ["EMAIL_NOT_FOUND", "INVALID_PASSWORD", "INVALID_LOGIN_CREDENTIALS"].some((c) =>
    (signIn.body?.error?.message || "").includes(c)
  )
  if (!retryable) throw new Error(`Auth failed for ${email}: ${signIn.body?.error?.message || signIn.status}`)

  const signUp = await json(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  )
  if (!signUp.ok) throw new Error(`Sign-up failed for ${email}: ${signUp.body?.error?.message || signUp.status}`)
  console.log(`[ok] created auth account ${email}`)
  return { uid: signUp.body.localId, email: signUp.body.email || email }
}

function isoDaysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
}

const BOOKINGS = [
  {
    refId: "DEMO-F1A21", status: "approved", itemType: "flight",
    itemTitle: "Paris — Flight + 4 Nights at Eiffel Luxury Hotel",
    price: "$680", promoCode: null, discount: null, finalPrice: "$680",
    cabinClass: "Business Class", paymentType: "card",
    travelDate: isoDaysFromNow(14), guests: 2, nationality: "Bangladeshi",
    passportNumber: null, specialRequests: "Window seats preferred",
    createdAtDays: -9,
  },
  {
    refId: "DEMO-H2B37", status: "approved", itemType: "hotel",
    itemTitle: "Dubai 5-Star Resort Stay + Desert Safari",
    price: "$890", promoCode: "FLYGOLD45", discount: "-45%", finalPrice: "$489.50",
    cabinClass: "Deluxe Suite", paymentType: "invoice",
    travelDate: isoDaysFromNow(30), guests: 2, nationality: "Bangladeshi",
    passportNumber: null, specialRequests: null,
    createdAtDays: -4,
  },
  {
    refId: "DEMO-T3C44", status: "pending", itemType: "tour",
    itemTitle: "Kyoto Heritage Temples & Tea Ceremony",
    price: "$165", promoCode: null, discount: null, finalPrice: "$165",
    cabinClass: "Standard", paymentType: "card",
    travelDate: isoDaysFromNow(45), guests: 1, nationality: "Bangladeshi",
    passportNumber: null, specialRequests: null,
    createdAtDays: -1,
  },
  {
    refId: "DEMO-V4D58", status: "pending", itemType: "visa",
    itemTitle: "Schengen Area Tourist Visa",
    price: "$220", promoCode: null, discount: null, finalPrice: "$220",
    cabinClass: "Standard", paymentType: "invoice",
    travelDate: isoDaysFromNow(60), guests: 1, nationality: "Bangladeshi",
    passportNumber: "X0123456", specialRequests: null,
    createdAtDays: -2,
  },
  {
    refId: "DEMO-E5E61", status: "rejected", itemType: "ticket",
    itemTitle: "Monaco Grand Prix Yacht Spectator",
    price: "$1,450", promoCode: null, discount: null, finalPrice: "$1,450",
    cabinClass: "Yacht Pass", paymentType: "card",
    travelDate: isoDaysFromNow(90), guests: 2, nationality: "Bangladeshi",
    passportNumber: null, specialRequests: null,
    createdAtDays: -6,
  },
  {
    refId: "DEMO-P6F70", status: "cancelled", itemType: "package",
    itemTitle: "Bali — Private Pool Villa + Flights Included",
    price: "$520", promoCode: null, discount: null, finalPrice: "$520",
    cabinClass: "Economy", paymentType: "card",
    travelDate: isoDaysFromNow(21), guests: 3, nationality: "Bangladeshi",
    passportNumber: null, specialRequests: null,
    createdAtDays: -12,
  },
]

const CUSTOMER_NOTIFICATIONS = [
  { title: "Reservation received", body: "DEMO-T3C44 · Kyoto Heritage Temples & Tea Ceremony is pending approval. Track it in your dashboard.", days: -1 },
  { title: "Booking approved", body: "DEMO-H2B37 · Dubai 5-Star Resort Stay + Desert Safari has been approved. Your QR pass is ready in Passes.", days: -3 },
  { title: "Booking approved", body: "DEMO-F1A21 · Paris — Flight + 4 Nights at Eiffel Luxury Hotel has been approved. Your QR pass is ready in Passes.", days: -8 },
  { title: "Booking rejected", body: "DEMO-E5E61 · Monaco Grand Prix Yacht Spectator could not be confirmed. Contact concierge for alternatives.", days: -5 },
]

const ADMIN_NOTIFICATIONS = [
  { title: "New booking received", body: "DEMO-T3C44 · Asef Ahmed booked Kyoto Heritage Temples & Tea Ceremony ($165).", days: -1 },
  { title: "New booking received", body: "DEMO-V4D58 · Asef Ahmed booked Schengen Area Tourist Visa ($220).", days: -2 },
]

async function main() {
  // 1. Resolve (or create) both Firebase auth accounts.
  const admin = await ensureAuthUser(ADMIN)
  const customer = await ensureAuthUser(CUSTOMER)
  console.log(`[ok] admin uid ${admin.uid}`)
  console.log(`[ok] customer uid ${customer.uid}`)

  // 2. Upsert Postgres users. Existing roles are left untouched so
  //    admin-panel role changes made while demoing are preserved.
  await pool.query(
    'INSERT INTO "User" (uid, email, "displayName", role) VALUES ($1, $2, $3, $4) ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email, "displayName" = COALESCE("User"."displayName", EXCLUDED."displayName")',
    [admin.uid, admin.email, ADMIN.name, "admin"]
  )
  await pool.query(
    'INSERT INTO "User" (uid, email, "displayName", role) VALUES ($1, $2, $3, $4) ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email, "displayName" = COALESCE("User"."displayName", EXCLUDED."displayName")',
    [customer.uid, customer.email, CUSTOMER.name, "customer"]
  )
  console.log("[ok] users synced to PostgreSQL")

  // 3. Insert demo bookings (skip existing refIds).
  let created = 0
  for (const b of BOOKINGS) {
    const { rows } = await pool.query('SELECT id FROM "Booking" WHERE "refId" = $1', [b.refId])
    if (rows.length > 0) {
      console.log(`[skip] ${b.refId} already exists`)
      continue
    }
    await pool.query(
      `INSERT INTO "Booking"
        ("id", "refId", "userId", "userEmail", "passengerName", "email", "phone",
         "itemTitle", "itemType", "price", "promoCode", "discount", "finalPrice",
         "cabinClass", "paymentType", "travelDate", "guests", "nationality",
         "passportNumber", "specialRequests", "status", "createdAt")
       VALUES (
         gen_random_uuid()::text, $1, $2, $3, $4, $3, $5,
         $6, $7, $8, $9, $10, $11,
         $12, $13, $14, $15, $16,
         $17, $18, $19, NOW() - ($20 || ' days')::interval
       )`,
      [
        b.refId, customer.uid, customer.email, CUSTOMER.name, "+1 555 0100",
        b.itemTitle, b.itemType, b.price, b.promoCode, b.discount, b.finalPrice,
        b.cabinClass, b.paymentType, b.travelDate, b.guests, b.nationality,
        b.passportNumber, b.specialRequests, b.status, String(-b.createdAtDays),
      ]
    )
    created++
    console.log(`[ok] created ${b.refId} (${b.status})`)
  }

  // 4. Insert notifications for both roles.
  for (const n of CUSTOMER_NOTIFICATIONS) {
    await pool.query(
      'INSERT INTO "Notification" ("id", "userId", "title", "body", "read") VALUES (gen_random_uuid()::text, $1, $2, $3, true)',
      [customer.uid, n.title, n.body]
    )
  }
  for (const n of ADMIN_NOTIFICATIONS) {
    await pool.query(
      'INSERT INTO "Notification" ("id", "userId", "title", "body", "read") VALUES (gen_random_uuid()::text, $1, $2, $3, false)',
      [admin.uid, n.title, n.body]
    )
  }
  console.log("[ok] notifications seeded")

  const { rows: count } = await pool.query(
    "SELECT count(*)::int AS n FROM \"Booking\" WHERE \"refId\" LIKE 'DEMO-%'"
  )
  console.log(`[done] demo bookings in database: ${count[0].n} (created this run: ${created})`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
