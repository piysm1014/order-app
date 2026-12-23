import express from 'express'
import cors from 'cors'
import { checkDbConnection } from './db.js'
import menusRouter from './routes/menus.js'
import ordersRouter from './routes/orders.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', async (req, res) => {
  const db = await checkDbConnection()
  res.json({ status: 'ok', database: db.database })
})

app.use('/api/menus', menusRouter)
app.use('/api/orders', ordersRouter)

app.use((req, res) => {
  res.status(404).json({ message: '요청한 API를 찾을 수 없습니다.' })
})

app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ message: status >= 500 ? '서버 오류가 발생했습니다.' : err.message })
})

export default app
