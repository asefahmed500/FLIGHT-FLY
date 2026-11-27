import 'dotenv/config'
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
for (const table of ['User', 'Booking', 'Notification', 'Promo']) {
  try {
    const result = await client.query(`select count(*)::int as n from "${table}"`)
    console.log(`${table}=${result.rows[0].n}`)
  } catch (error) {
    console.log(`${table} ERR ${error.message.slice(0, 120)}`)
  }
}
await client.end()
