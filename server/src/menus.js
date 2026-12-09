import { pool, query } from './db.js'
import { HttpError } from './httpError.js'

export async function listMenus() {
  const result = await query(
    `SELECT
       m.id,
       m.name,
       m.description,
       m.price,
       m.image,
       m.stock,
       o.id AS option_id,
       o.name AS option_name,
       o.price AS option_price
     FROM menus m
     LEFT JOIN options o ON o.menu_id = m.id
     ORDER BY m.id, o.id`,
  )

  const menus = new Map()
  for (const row of result.rows) {
    if (!menus.has(row.id)) {
      menus.set(row.id, {
        id: row.id,
        name: row.name,
        description: row.description,
        price: row.price,
        image: row.image,
        stock: row.stock,
        options: [],
      })
    }
    if (row.option_id != null) {
      menus.get(row.id).options.push({
        id: row.option_id,
        name: row.option_name,
        price: row.option_price,
      })
    }
  }
  return [...menus.values()]
}

export async function changeStock(menuId, delta) {
  if (delta !== 1 && delta !== -1) {
    throw new HttpError(400, '재고는 1개씩만 바꿀 수 있습니다.')
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const current = await client.query(
      'SELECT id, stock FROM menus WHERE id = $1 FOR UPDATE',
      [menuId],
    )
    if (current.rowCount === 0) {
      throw new HttpError(404, '메뉴를 찾을 수 없습니다.')
    }

    const stock = current.rows[0].stock + delta
    if (stock < 0) {
      throw new HttpError(400, '재고는 0보다 작아질 수 없습니다.')
    }

    const updated = await client.query(
      'UPDATE menus SET stock = $1 WHERE id = $2 RETURNING id, stock',
      [stock, menuId],
    )
    await client.query('COMMIT')
    return updated.rows[0]
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
