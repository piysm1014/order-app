import 'dotenv/config'
import app from './app.js'
import { checkDbConnection } from './db.js'

const PORT = process.env.PORT || 3000

async function start() {
  try {
    const db = await checkDbConnection()
    console.log(`PostgreSQL connected (database: ${db.database})`)
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('PostgreSQL connection failed:', err.message)
    process.exit(1)
  }
}

start()
