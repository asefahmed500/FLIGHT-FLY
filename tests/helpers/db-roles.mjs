import 'dotenv/config'
import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
const rows = await client.query('SELECT "email", "role" FROM "User" ORDER BY "createdAt"')
for (const row of rows.rows) console.log(`${row.email} => ${row.role}`)
await client.end()
