import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { config } from './config.js'
import { connectionOptions } from './db.js'

const { Client } = pg
const schemaPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../db/schema.sql',
)

const menus = [
  {
    name: '아메리카노(ICE)',
    description: '간단한 설명',
    price: 4000,
    image: '/menus/americano-ice.svg',
    stock: 10,
  },
  {
    name: '아메리카노(HOT)',
    description: '간단한 설명',
    price: 4000,
    image: '/menus/americano-hot.svg',
    stock: 10,
  },
  {
    name: '카페라떼',
    description: '간단한 설명',
    price: 5000,
    image: '/menus/latte.svg',
    stock: 10,
  },
]

const options = [
  { name: '샷 추가', price: 500 },
  { name: '시럽 추가', price: 0 },
]

function databaseName(databaseUrl) {
  const name = new URL(databaseUrl).pathname.replace(/^\//, '')
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error('Database name in DATABASE_URL must use letters, numbers, and underscores')
  }
  return name
}

function isLocal(databaseUrl) {
  const host = new URL(databaseUrl).hostname
  return host === 'localhost' || host === '127.0.0.1'
}

function adminUrl(databaseUrl) {
  const url = new URL(databaseUrl)
  url.pathname = '/postgres'
  return url.toString()
}

async function ensureDatabase() {
  const name = databaseName(config.databaseUrl)
  const client = new Client(connectionOptions(adminUrl(config.databaseUrl)))
  await client.connect()
  try {
    const existing = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    )
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE ${name}`)
      console.log(`Created database ${name}`)
    }
  } finally {
    await client.end()
  }
}

async function seed(client) {
  const existing = await client.query('SELECT COUNT(*)::int AS count FROM menus')
  if (existing.rows[0].count > 0) {
    console.log('Menus already exist, skip seed')
    return
  }

  for (const menu of menus) {
    const inserted = await client.query(
      `INSERT INTO menus (name, description, price, image, stock)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [menu.name, menu.description, menu.price, menu.image, menu.stock],
    )
    const menuId = inserted.rows[0].id
    for (const option of options) {
      await client.query(
        `INSERT INTO options (menu_id, name, price)
         VALUES ($1, $2, $3)`,
        [menuId, option.name, option.price],
      )
    }
  }
  console.log('Seeded menus and options')
}

async function main() {
  if (isLocal(config.databaseUrl)) {
    await ensureDatabase()
  }
  const client = new Client(connectionOptions(config.databaseUrl))
  await client.connect()
  try {
    const schema = fs.readFileSync(schemaPath, 'utf8')
    await client.query(schema)
    await seed(client)
    console.log('Database schema is ready')
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  if (error.code === '28P01') {
    console.error(
      'PostgreSQL rejected the password in DATABASE_URL. Update server/.env, then run npm run db:init again.',
    )
  } else {
    console.error(error.message)
  }
  process.exit(1)
})
