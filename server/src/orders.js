import { pool, query } from './db.js'
import { HttpError } from './httpError.js'

const NEXT_STATUS = {
  '주문 접수': '제조 중',
  '제조 중': '제조 완료',
}

const ORDER_SQL = `
  SELECT
    o.id,
    o.ordered_at,
    o.status,
    o.total_price,
    i.id AS item_id,
    i.menu_id,
    i.menu_name,
    i.quantity,
    i.line_price,
    opt.id AS option_row_id,
    opt.option_name,
    opt.option_price
  FROM orders o
  LEFT JOIN order_items i ON i.order_id = o.id
  LEFT JOIN order_item_options opt ON opt.order_item_id = i.id
`

function groupOrders(rows) {
  const orders = new Map()
  for (const row of rows) {
    if (!orders.has(row.id)) {
      orders.set(row.id, {
        id: row.id,
        orderedAt: row.ordered_at,
        status: row.status,
        totalPrice: row.total_price,
        items: new Map(),
      })
    }
    if (row.item_id == null) continue

    const items = orders.get(row.id).items
    if (!items.has(row.item_id)) {
      items.set(row.item_id, {
        id: row.item_id,
        menuId: row.menu_id,
        menuName: row.menu_name,
        quantity: row.quantity,
        linePrice: row.line_price,
        options: [],
      })
    }
    if (row.option_row_id != null) {
      items.get(row.item_id).options.push({
        name: row.option_name,
        price: row.option_price,
      })
    }
  }

  return [...orders.values()].map((order) => ({
    ...order,
    items: [...order.items.values()],
  }))
}

function readItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, '주문할 메뉴가 없습니다.')
  }

  return items.map((item) => {
    const menuId = item?.menuId
    const quantity = item?.quantity
    const optionIds = item?.optionIds ?? []
    if (!Number.isInteger(menuId) || menuId <= 0) {
      throw new HttpError(400, '메뉴가 올바르지 않습니다.')
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new HttpError(400, '수량이 올바르지 않습니다.')
    }
    if (
      !Array.isArray(optionIds) ||
      optionIds.some((id) => !Number.isInteger(id) || id <= 0)
    ) {
      throw new HttpError(400, '옵션이 올바르지 않습니다.')
    }
    if (new Set(optionIds).size !== optionIds.length) {
      throw new HttpError(400, '같은 옵션을 중복해서 선택할 수 없습니다.')
    }
    return { menuId, quantity, optionIds }
  })
}

export async function listOrders() {
  const result = await query(
    `${ORDER_SQL}
     ORDER BY o.ordered_at ASC, o.id ASC, i.id ASC, opt.id ASC`,
  )
  return groupOrders(result.rows)
}

export async function getOrder(orderId) {
  const result = await query(
    `${ORDER_SQL}
     WHERE o.id = $1
     ORDER BY i.id ASC, opt.id ASC`,
    [orderId],
  )
  const [order] = groupOrders(result.rows)
  if (!order) throw new HttpError(404, '주문을 찾을 수 없습니다.')
  return order
}

export async function createOrder(items) {
  const requested = readItems(items)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const menuIds = [...new Set(requested.map((item) => item.menuId))]
    const menusResult = await client.query(
      'SELECT id, name, price, stock FROM menus WHERE id = ANY($1::int[]) FOR UPDATE',
      [menuIds],
    )
    const menus = new Map(menusResult.rows.map((row) => [row.id, row]))
    if (menus.size !== menuIds.length) {
      throw new HttpError(400, '메뉴를 찾을 수 없습니다.')
    }

    const optionIds = [...new Set(requested.flatMap((item) => item.optionIds))]
    const options = new Map()
    if (optionIds.length > 0) {
      const optionsResult = await client.query(
        'SELECT id, menu_id, name, price FROM options WHERE id = ANY($1::int[])',
        [optionIds],
      )
      for (const row of optionsResult.rows) options.set(row.id, row)
      if (options.size !== optionIds.length) {
        throw new HttpError(400, '옵션을 찾을 수 없습니다.')
      }
    }

    const needed = new Map()
    const priced = []
    for (const item of requested) {
      const menu = menus.get(item.menuId)
      const selected = item.optionIds.map((optionId) => {
        const option = options.get(optionId)
        if (!option || option.menu_id !== menu.id) {
          throw new HttpError(400, '선택한 옵션이 메뉴에 없습니다.')
        }
        return option
      })
      const unitPrice =
        menu.price + selected.reduce((sum, option) => sum + option.price, 0)
      needed.set(menu.id, (needed.get(menu.id) ?? 0) + item.quantity)
      priced.push({
        menu,
        selected,
        quantity: item.quantity,
        linePrice: unitPrice * item.quantity,
      })
    }

    for (const [menuId, quantity] of needed) {
      if (menus.get(menuId).stock < quantity) {
        throw new HttpError(409, '재고가 부족해 주문할 수 없습니다.')
      }
    }

    const totalPrice = priced.reduce((sum, item) => sum + item.linePrice, 0)
    const orderResult = await client.query(
      `INSERT INTO orders (status, total_price)
       VALUES ('주문 접수', $1)
       RETURNING id, ordered_at, status, total_price`,
      [totalPrice],
    )
    const order = orderResult.rows[0]
    const savedItems = []

    for (const item of priced) {
      const inserted = await client.query(
        `INSERT INTO order_items (order_id, menu_id, menu_name, quantity, line_price)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [order.id, item.menu.id, item.menu.name, item.quantity, item.linePrice],
      )
      const orderItemId = inserted.rows[0].id
      for (const option of item.selected) {
        await client.query(
          `INSERT INTO order_item_options (order_item_id, option_name, option_price)
           VALUES ($1, $2, $3)`,
          [orderItemId, option.name, option.price],
        )
      }
      await client.query('UPDATE menus SET stock = stock - $1 WHERE id = $2', [
        item.quantity,
        item.menu.id,
      ])
      savedItems.push({
        id: orderItemId,
        menuId: item.menu.id,
        menuName: item.menu.name,
        quantity: item.quantity,
        linePrice: item.linePrice,
        options: item.selected.map((option) => ({
          name: option.name,
          price: option.price,
        })),
      })
    }

    await client.query('COMMIT')
    return {
      id: order.id,
      orderedAt: order.ordered_at,
      status: order.status,
      totalPrice: order.total_price,
      items: savedItems,
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function changeStatus(orderId) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const current = await client.query(
      'SELECT status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId],
    )
    if (current.rowCount === 0) {
      throw new HttpError(404, '주문을 찾을 수 없습니다.')
    }

    const next = NEXT_STATUS[current.rows[0].status]
    if (!next) {
      throw new HttpError(400, '제조 완료된 주문은 상태를 바꿀 수 없습니다.')
    }

    await client.query('UPDATE orders SET status = $1 WHERE id = $2', [
      next,
      orderId,
    ])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  return getOrder(orderId)
}
