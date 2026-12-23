import 'dotenv/config'
import pg from 'pg'

const isLocal =
  !process.env.DB_HOST ||
  process.env.DB_HOST === 'localhost' ||
  process.env.DB_HOST === '127.0.0.1'

const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: isLocal ? false : { rejectUnauthorized: false },
})

export async function checkDbConnection() {
  const result = await pool.query('SELECT current_database() AS database, NOW() AS now')
  return result.rows[0]
}

export default pool
