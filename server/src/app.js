import express from 'express'
import cors from 'cors'
import { checkDbConnection } from './db.js'
import menusRouter from './routes/menus.js'
import ordersRouter from './routes/orders.js'

const app = express()

const allowedOrigins = [
  'http://localhost:5173',
  'https://order-app-frontend-7y67.onrender.com',
  ...(process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim()) : []),
]

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error('CORS 정책에 의해 차단되었습니다.'))
      }
    },
  }),
)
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
