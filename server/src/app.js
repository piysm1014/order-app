import express from 'express'
import cors from 'cors'
import { checkDbConnection } from './db.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', async (req, res, next) => {
  try {
    const db = await checkDbConnection()
    res.json({ status: 'ok', database: db.database })
  } catch (err) {
    next(err)
  }
})

app.use((req, res) => {
  res.status(404).json({ message: '요청한 API를 찾을 수 없습니다.' })
})

app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: err.message || '서버 오류가 발생했습니다.' })
})

export default app
