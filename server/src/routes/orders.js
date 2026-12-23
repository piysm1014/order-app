import { Router } from 'express'
import pool from '../db.js'
import { HttpError, parseId } from '../utils/httpError.js'

const router = Router()

const NEXT_STATUS = {
  '주문 접수': '제조 중',
  '제조 중': '제조 완료',
}

const ORDER_SELECT = `
  SELECT
    o.id, o.ordered_at AS "orderedAt", o.status, o.total_price AS "totalPrice",
    COALESCE(
      json_agg(
        json_build_object(
          'id', oi.id,
          'menuId', oi.menu_id,
          'name', oi.menu_name,
          'quantity', oi.quantity,
          'price', oi.line_price,
          'options', (
            SELECT COALESCE(
              json_agg(json_build_object('name', oio.option_name, 'price', oio.option_price) ORDER BY oio.id),
              '[]'
            )
            FROM order_item_options oio
            WHERE oio.order_item_id = oi.id
          )
        ) ORDER BY oi.id
      ) FILTER (WHERE oi.id IS NOT NULL),
      '[]'
    ) AS items
  FROM orders o
  LEFT JOIN order_items oi ON oi.order_id = o.id
`

async function findOrder(client, id) {
  const { rows } = await client.query(`${ORDER_SELECT} WHERE o.id = $1 GROUP BY o.id`, [id])
  return rows[0]
}

function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, '주문할 메뉴가 없습니다.')
  }
  return items.map((item) => {
    const menuId = Number(item?.menuId)
    const quantity = Number(item?.quantity)
    const optionIds = Array.isArray(item?.optionIds) ? item.optionIds.map(Number) : []
    if (!Number.isInteger(menuId) || !Number.isInteger(quantity) || quantity <= 0) {
      throw new HttpError(400, '주문 항목 정보가 올바르지 않습니다.')
    }
    if (optionIds.some((id) => !Number.isInteger(id))) {
      throw new HttpError(400, '옵션 정보가 올바르지 않습니다.')
    }
    return { menuId, quantity, optionIds: [...new Set(optionIds)] }
  })
}

router.get('/', async (req, res) => {
  const { rows } = await pool.query(`${ORDER_SELECT} GROUP BY o.id ORDER BY o.ordered_at DESC, o.id DESC`)
  res.json(rows)
})

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const order = await findOrder(pool, id)
  if (!order) throw new HttpError(404, '주문을 찾을 수 없습니다.')
  res.json(order)
})

router.post('/', async (req, res) => {
  const items = validateItems(req.body?.items)
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const menuIds = [...new Set(items.map((item) => item.menuId))]
    const { rows: menuRows } = await client.query(
      'SELECT id, name, price, stock FROM menus WHERE id = ANY($1) FOR UPDATE',
      [menuIds],
    )
    const menus = new Map(menuRows.map((menu) => [menu.id, menu]))

    const { rows: optionRows } = await client.query(
      'SELECT id, menu_id, name, price FROM options WHERE menu_id = ANY($1)',
      [menuIds],
    )

    const requestedByMenu = new Map()
    for (const item of items) {
      const menu = menus.get(item.menuId)
      if (!menu) throw new HttpError(404, `메뉴(ID ${item.menuId})를 찾을 수 없습니다.`)
      requestedByMenu.set(menu.id, (requestedByMenu.get(menu.id) ?? 0) + item.quantity)
    }
    for (const [menuId, quantity] of requestedByMenu) {
      const menu = menus.get(menuId)
      if (menu.stock < quantity) {
        throw new HttpError(409, `${menu.name}의 재고가 부족합니다. (남은 재고 ${menu.stock}개)`)
      }
    }

    const lines = items.map((item) => {
      const menu = menus.get(item.menuId)
      const options = item.optionIds.map((optionId) => {
        const option = optionRows.find((row) => row.id === optionId && row.menu_id === menu.id)
        if (!option) throw new HttpError(400, `${menu.name}에 사용할 수 없는 옵션입니다.`)
        return option
      })
      const unitPrice = menu.price + options.reduce((sum, option) => sum + option.price, 0)
      return { menu, options, quantity: item.quantity, linePrice: unitPrice * item.quantity }
    })
    const totalPrice = lines.reduce((sum, line) => sum + line.linePrice, 0)

    const { rows: orderRows } = await client.query(
      'INSERT INTO orders (total_price) VALUES ($1) RETURNING id',
      [totalPrice],
    )
    const orderId = orderRows[0].id

    for (const line of lines) {
      const { rows: itemRows } = await client.query(
        `INSERT INTO order_items (order_id, menu_id, menu_name, quantity, line_price)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [orderId, line.menu.id, line.menu.name, line.quantity, line.linePrice],
      )
      for (const option of line.options) {
        await client.query(
          'INSERT INTO order_item_options (order_item_id, option_name, option_price) VALUES ($1, $2, $3)',
          [itemRows[0].id, option.name, option.price],
        )
      }
    }

    for (const [menuId, quantity] of requestedByMenu) {
      await client.query('UPDATE menus SET stock = stock - $1 WHERE id = $2', [quantity, menuId])
    }

    const order = await findOrder(client, orderId)
    await client.query('COMMIT')
    res.status(201).json(order)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
})

router.patch('/:id/status', async (req, res) => {
  const id = parseId(req.params.id)
  const { rows } = await pool.query('SELECT status FROM orders WHERE id = $1', [id])
  if (rows.length === 0) throw new HttpError(404, '주문을 찾을 수 없습니다.')

  const nextStatus = NEXT_STATUS[rows[0].status]
  if (!nextStatus) throw new HttpError(409, '이미 제조가 완료된 주문입니다.')

  await pool.query('UPDATE orders SET status = $1 WHERE id = $2', [nextStatus, id])
  res.json(await findOrder(pool, id))
})

export default router
