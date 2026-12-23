import { Router } from 'express'
import pool from '../db.js'
import { HttpError, parseId } from '../utils/httpError.js'

const router = Router()

router.get('/', async (req, res) => {
  const { rows } = await pool.query(`
    SELECT
      m.id, m.name, m.description, m.price, m.image, m.stock,
      COALESCE(
        json_agg(json_build_object('id', o.id, 'name', o.name, 'price', o.price) ORDER BY o.id)
          FILTER (WHERE o.id IS NOT NULL),
        '[]'
      ) AS options
    FROM menus m
    LEFT JOIN options o ON o.menu_id = m.id
    GROUP BY m.id
    ORDER BY m.id
  `)
  res.json(rows)
})

router.patch('/:id/stock', async (req, res) => {
  const id = parseId(req.params.id)
  const { delta, stock } = req.body ?? {}

  let result
  if (Number.isInteger(stock)) {
    if (stock < 0) throw new HttpError(400, '재고는 0개 미만이 될 수 없습니다.')
    result = await pool.query(
      'UPDATE menus SET stock = $1 WHERE id = $2 RETURNING id, name, stock',
      [stock, id],
    )
  } else if (Number.isInteger(delta)) {
    result = await pool.query(
      'UPDATE menus SET stock = GREATEST(stock + $1, 0) WHERE id = $2 RETURNING id, name, stock',
      [delta, id],
    )
  } else {
    throw new HttpError(400, 'stock 또는 delta 값을 정수로 전달해 주세요.')
  }

  if (result.rowCount === 0) throw new HttpError(404, '메뉴를 찾을 수 없습니다.')
  res.json(result.rows[0])
})

export default router
