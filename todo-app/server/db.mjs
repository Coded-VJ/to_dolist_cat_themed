import './env.mjs'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(serverDir, '../data'))
fs.mkdirSync(DATA_DIR, { recursive: true })

export const db = new DatabaseSync(path.join(DATA_DIR, 'todo.db'))
db.exec('PRAGMA foreign_keys = ON')
db.exec('PRAGMA journal_mode = WAL')

db.exec(`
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
function addColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name)
  if (!columns.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}
addColumn('users', 'password_hash', 'TEXT')
addColumn('users', 'google_id', 'TEXT')
addColumn('users', 'name', 'TEXT')
addColumn('users', 'picture', 'TEXT')
addColumn('categories', 'team_id', 'TEXT REFERENCES teams(id) ON DELETE CASCADE')
addColumn('tasks', 'scope', "TEXT NOT NULL DEFAULT 'personal'")
addColumn('tasks', 'team_id', 'TEXT REFERENCES teams(id) ON DELETE CASCADE')
addColumn('tasks', 'project_id', 'TEXT REFERENCES projects(id) ON DELETE SET NULL')
addColumn('tasks', 'assignee_id', 'TEXT REFERENCES users(id) ON DELETE SET NULL')

// Older databases declared password_hash and categories.user_id as NOT NULL.
// Google-only accounts and team-scoped categories require them to be nullable.
function rebuildIfNotNull(table, column, createNewTable, copySql) {
  const info = db.prepare(`PRAGMA table_info(${table})`).all()
  if (!info.some((row) => row.name === column && row.notnull === 1)) return
  db.exec('PRAGMA foreign_keys = OFF')
  db.exec('BEGIN IMMEDIATE')
  try {
    db.exec(`DROP TABLE IF EXISTS ${table}_new`)
    db.exec(createNewTable)
    db.exec(copySql)
    db.exec(`DROP TABLE ${table}`)
    db.exec(`ALTER TABLE ${table}_new RENAME TO ${table}`)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  } finally {
    db.exec('PRAGMA foreign_keys = ON')
  }
}

rebuildIfNotNull(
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

rebuildIfNotNull(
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

db.exec(`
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

export function createDefaultCategories({ userId = null, teamId = null }) {
  const insert = db.prepare(
    'INSERT INTO categories (id, user_id, team_id, name, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
  )
  const prefix = userId ?? teamId
  DEFAULT_CATEGORIES.forEach((category, index) => {
    insert.run(`${prefix}:${category.id}`, userId, teamId, category.name, category.color, index)
  })
}
