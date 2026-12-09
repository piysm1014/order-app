import cors from 'cors'
import express from 'express'
import { config } from './config.js'
import { pool } from './db.js'
import { HttpError } from './httpError.js'
import { changeStock, listMenus } from './menus.js'
import { changeStatus, createOrder, getOrder, listOrders } from './orders.js'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ message: 'COZY server is running' })
})

app.get('/api/menus', async (req, res) => {
  res.json(await listMenus())
})

app.patch('/api/menus/:menuId/stock', async (req, res) => {
  const menu = await changeStock(parseId(req.params.menuId), req.body?.delta)
  res.json(menu)
})

app.get('/api/orders', async (req, res) => {
  res.json(await listOrders())
})

app.post('/api/orders', async (req, res) => {
  const order = await createOrder(req.body?.items)
  res.status(201).json(order)
})

app.get('/api/orders/:orderId', async (req, res) => {
  res.json(await getOrder(parseId(req.params.orderId)))
})

app.patch('/api/orders/:orderId/status', async (req, res) => {
  const order = await changeStatus(parseId(req.params.orderId))
  res.json(order)
})

app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message })
    return
  }
  if (err instanceof SyntaxError && err.status === 400) {
    res.status(400).json({ message: '요청 본문이 올바르지 않습니다.' })
    return
  }
  console.error(err)
  res.status(500).json({ message: '서버 오류가 발생했습니다.' })
})

function parseId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '잘못된 ID입니다.')
  }
  return id
}

app.listen(config.port, () => {
  console.log(`Server listening on http://127.0.0.1:${config.port}`)
})

pool
  .query('SELECT 1')
  .then(() => {
    console.log('Database connected')
  })
  .catch((error) => {
    console.error('Database connection failed:', error.message)
  })
