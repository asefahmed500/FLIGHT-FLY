import 'dotenv/config'
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()

const refs = await client.query(
  `SELECT "refId" FROM "Booking" WHERE "specialRequests" LIKE 'QA automated test%'`
)
for (const { refId } of refs.rows) {
  await client.query(`DELETE FROM "Notification" WHERE "title" LIKE $1`, [`%${refId}%`])
}
const bookings = await client.query(`DELETE FROM "Booking" WHERE "specialRequests" LIKE 'QA automated test%'`)
const promos = await client.query(`DELETE FROM "PromoCode" WHERE "code" LIKE 'QA%'`)
const users = await client.query(`DELETE FROM "User" WHERE "email" LIKE 'qa-%@example.com'`)
const subscribers = await client.query(`DELETE FROM "NewsletterSubscriber" WHERE "email" LIKE 'qa-%@example.com'`)

console.log(
  `cleaned bookings=${bookings.rowCount} promos=${promos.rowCount} users=${users.rowCount} subscribers=${subscribers.rowCount}`
)
await client.end()
