import 'dotenv/config'
import pg from 'pg'

const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
})

export async function checkDbConnection() {
  const result = await pool.query('SELECT current_database() AS database, NOW() AS now')
  return result.rows[0]
}

export default pool
