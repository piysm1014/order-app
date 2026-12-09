import pg from 'pg'
import { config } from './config.js'

const { Pool } = pg

export function connectionOptions(databaseUrl) {
  const options = { connectionString: databaseUrl }
  const host = new URL(databaseUrl).hostname
  if (host !== 'localhost' && host !== '127.0.0.1') {
    options.ssl = { rejectUnauthorized: false }
  }
  return options
}

export const pool = new Pool(connectionOptions(config.databaseUrl))

export function query(text, params) {
  return pool.query(text, params)
}
