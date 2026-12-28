import './env.mjs'
import { createClient } from '@libsql/client'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(serverDir, '../data'))
fs.mkdirSync(DATA_DIR, { recursive: true })

// Turso over HTTPS when configured, otherwise the same local SQLite file as before.
const remote = process.env.TURSO_DATABASE_URL
const client = createClient(
  remote
    ? { url: remote.replace(/^libsql:/, 'https:'), authToken: process.env.TURSO_AUTH_TOKEN }
    : { url: pathToFileURL(path.join(DATA_DIR, 'todo.db')).href },
)

const statement = (sql, args = []) => ({ sql, args: args.map((value) => value ?? null) })
const plain = (result) => result.rows.map((row) => Object.fromEntries(result.columns.map((name) => [name, row[name]])))

export const db = {
  prepare(sql) {
    const execute = (args) => client.execute(statement(sql, args))
    return {
      get: async (...args) => plain(await execute(args))[0],
      all: async (...args) => plain(await execute(args)),
      run: async (...args) => ({ changes: (await execute(args)).rowsAffected }),
      /** A write to include in db.batch(). */
      bind: (...args) => statement(sql, args),
    }
  },
  exec: (sql) => client.executeMultiple(sql),
  /** Runs all writes atomically in one round trip. */
  batch: (statements) => client.batch(statements, 'write'),
  migrate: (statements) => client.migrate(statements.map((sql) => statement(sql))),
}

const locks = new Map()
/** One at a time per name, so "check then write" cannot interleave. Assumes a single server instance. */
export function withLock(name, task) {
  const result = (locks.get(name) ?? Promise.resolve()).then(task)
  locks.set(name, result.catch(() => {}))
  return result
}

if (!remote) await db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON')

await db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    google_id TEXT UNIQUE,
    name TEXT,
    picture TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS team_members (
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member',
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (team_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);

  CREATE TABLE IF NOT EXISTS team_invites (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL,
    UNIQUE (team_id, email)
  );
  CREATE INDEX IF NOT EXISTS idx_team_invites_email ON team_invites(email);

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT 'indigo',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    sort_order INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user_id);

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scope TEXT NOT NULL DEFAULT 'personal',
    team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    text TEXT NOT NULL,
    completed INTEGER NOT NULL,
    priority TEXT NOT NULL,
    category_id TEXT NOT NULL,
    due_date TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);

  CREATE TABLE IF NOT EXISTS task_steps (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    done INTEGER NOT NULL,
    sort_order INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_steps_task ON task_steps(task_id);

  CREATE TABLE IF NOT EXISTS task_comments (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    progress INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_comments_task ON task_comments(task_id);

  CREATE TABLE IF NOT EXISTS preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    hide_completed INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quest_days (
    scope TEXT NOT NULL,
    scope_id TEXT NOT NULL,
    quest_date TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    started_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (scope, scope_id)
  );
`)

// Migrate databases created before teams and Google sign-in existed.
async function addColumn(table, column, definition) {
  const columns = (await db.prepare(`PRAGMA table_info(${table})`).all()).map((row) => row.name)
  if (!columns.includes(column)) await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
}
await addColumn('users', 'password_hash', 'TEXT')
await addColumn('users', 'google_id', 'TEXT')
await addColumn('users', 'name', 'TEXT')
await addColumn('users', 'picture', 'TEXT')
await addColumn('categories', 'team_id', 'TEXT REFERENCES teams(id) ON DELETE CASCADE')
await addColumn('tasks', 'scope', "TEXT NOT NULL DEFAULT 'personal'")
await addColumn('tasks', 'team_id', 'TEXT REFERENCES teams(id) ON DELETE CASCADE')
await addColumn('tasks', 'project_id', 'TEXT REFERENCES projects(id) ON DELETE SET NULL')
await addColumn('tasks', 'assignee_id', 'TEXT REFERENCES users(id) ON DELETE SET NULL')

// Older databases declared password_hash and categories.user_id as NOT NULL.
// Google-only accounts and team-scoped categories require them to be nullable.
async function rebuildIfNotNull(table, column, createNewTable, copySql) {
  const info = await db.prepare(`PRAGMA table_info(${table})`).all()
  if (!info.some((row) => row.name === column && Number(row.notnull) === 1)) return
  await db.migrate([
    `DROP TABLE IF EXISTS ${table}_new`,
    createNewTable,
    copySql,
    `DROP TABLE ${table}`,
    `ALTER TABLE ${table}_new RENAME TO ${table}`,
  ])
}

await rebuildIfNotNull(
  'users',
  'password_hash',
  `CREATE TABLE users_new (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    google_id TEXT,
    name TEXT,
    picture TEXT,
    created_at INTEGER NOT NULL
  )`,
  `INSERT INTO users_new (id, email, password_hash, google_id, name, picture, created_at)
   SELECT id, email, password_hash, google_id, name, picture, created_at FROM users`,
)

await rebuildIfNotNull(
  'categories',
  'user_id',
  `CREATE TABLE categories_new (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    team_id TEXT REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    sort_order INTEGER NOT NULL
  )`,
  `INSERT INTO categories_new (id, user_id, team_id, name, color, sort_order)
   SELECT id, user_id, team_id, name, color, sort_order FROM categories`,
)

await db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
  CREATE INDEX IF NOT EXISTS idx_categories_team ON categories(team_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_team ON tasks(team_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
`)

export const DEFAULT_CATEGORIES = [
  { id: 'Work', name: 'Work', color: 'indigo' },
  { id: 'Personal', name: 'Personal', color: 'violet' },
  { id: 'Shopping', name: 'Shopping', color: 'amber' },
  { id: 'Health', name: 'Health', color: 'emerald' },
  { id: 'Other', name: 'Other', color: 'slate' },
]

/** Returns the insert statements, to be run with db.batch(). */
export function defaultCategoryStatements({ userId = null, teamId = null }) {
  const insert = db.prepare(
    'INSERT INTO categories (id, user_id, team_id, name, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
  )
  const prefix = userId ?? teamId
  return DEFAULT_CATEGORIES.map((category, index) =>
    insert.bind(`${prefix}:${category.id}`, userId, teamId, category.name, category.color, index),
  )
}
