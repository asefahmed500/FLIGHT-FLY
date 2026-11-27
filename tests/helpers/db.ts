import pg from "pg"
import dotenv from "dotenv"
import path from "node:path"

// Local, read-mostly verification interface. Test records are identified by a
// unique QA tag and removed after each lifecycle test.
dotenv.config({ path: path.resolve(process.cwd(), ".env") })

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

export interface QaRow {
  [key: string]: unknown
}

export async function dbQuery<T extends QaRow = QaRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool.query(sql, params as unknown[])
  return result.rows as T[]
}

export async function dbClose() {
  await pool.end()
}

export interface BookingRow extends QaRow {
  id: string
  refId: string
  userId: string
  userEmail: string
  passengerName: string
  email: string
  phone: string | null
  itemTitle: string
  itemType: string
  price: string
  promoCode: string | null
  discount: string | null
  finalPrice: string
  cabinClass: string
  paymentType: string
  travelDate: string | null
  guests: number | null
  nationality: string | null
  passportNumber: string | null
  specialRequests: string | null
  status: string
  createdAt: Date
}

export async function bookingByRef(refId: string) {
  const rows = await dbQuery<BookingRow>('SELECT * FROM "Booking" WHERE "refId" = $1', [refId])
  return rows[0]
}

export async function notificationsFor(uid: string) {
  return dbQuery<QaRow>(
    'SELECT * FROM "Notification" WHERE "userId" = $1 ORDER BY "createdAt" DESC',
    [uid]
  )
}

export async function userByEmail(email: string) {
  const rows = await dbQuery<QaRow>('SELECT * FROM "User" WHERE "email" = $1', [email])
  return rows[0]
}

export async function promoByCode(code: string) {
  const rows = await dbQuery<QaRow>('SELECT * FROM "PromoCode" WHERE "code" = $1', [code])
  return rows[0]
}
