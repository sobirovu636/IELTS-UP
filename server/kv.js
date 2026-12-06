// Tiny key-value layer: Postgres (Neon) when DATABASE_URL is set, JSON files otherwise.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'kv')
let pool = null

export async function init() {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import('pg')
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
    await pool.query(
      'create table if not exists kv (key text primary key, value jsonb not null, updated_at timestamptz not null default now())'
    )
    console.log('[kv] using Postgres')
  } else {
    await fs.mkdir(dir, { recursive: true })
    console.warn('[kv] DATABASE_URL not set: using JSON files in server/data/kv (data resets on redeploy)')
  }
}

const file = (key) => path.join(dir, encodeURIComponent(key) + '.json')

export const mode = () => (pool ? 'postgres' : 'files')

export async function get(key) {
  if (pool) {
    const r = await pool.query('select value from kv where key = $1', [key])
    return r.rows[0]?.value ?? null
  }
  try {
    return JSON.parse(await fs.readFile(file(key), 'utf8'))
  } catch {
    return null
  }
}

export async function set(key, value) {
  if (pool) {
    await pool.query(
      'insert into kv (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()',
      [key, JSON.stringify(value)]
    )
    return
  }
  const tmp = file(key) + '.tmp'
  await fs.writeFile(tmp, JSON.stringify(value))
  await fs.rename(tmp, file(key))
}

export async function del(key) {
  if (pool) return void (await pool.query('delete from kv where key = $1', [key]))
  await fs.rm(file(key), { force: true })
}

export async function list(prefix) {
  if (pool) {
    const r = await pool.query("select key from kv where key like $1 || '%'", [prefix])
    return r.rows.map((x) => x.key)
  }
  const names = await fs.readdir(dir).catch(() => [])
  return names
    .filter((n) => n.endsWith('.json'))
    .map((n) => decodeURIComponent(n.slice(0, -5)))
    .filter((k) => k.startsWith(prefix))
}
