import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { db, defaultCategoryStatements, withLock } from './db.mjs'
import {
  clearSessionCookie,
  consumeGoogleState,
  createSession,
  deleteSession,
  exchangeGoogleCode,
  getGoogleAuthUrl,
  getSessionUser,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  googleEnabled,
  hashPassword,
  isValidEmail,
  setSessionCookie,
  verifyPassword,
} from './auth.mjs'
import {
  cleanId,
  cleanString,
  validateColor,
  validateInviteEmails,
  validateName,
  validateState,
} from './validate.mjs'
import {
  appUrl,
  consumeVerification,
  countSince,
  escapeHtml,
  INVITES_PER_DAY,
  logKey,
  sendMail,
  sendVerification,
  mailReady,
  verifyPage,
} from './mail.mjs'

/** Sends a pounce invite through Brevo. Returns null when email is not configured. */
async function sendInviteEmail({ toEmail, teamName, hostName, hostEmail }) {
  if (!mailReady()) return null
  const [host, email, team, to, url] = [hostName, hostEmail, teamName, toEmail, appUrl()].map(escapeHtml)
  return sendMail({
    senderName: `${hostName} via My Quests`,
    toEmail,
    replyTo: hostEmail,
    subject: `${hostName} invited you to "${teamName}" on My Quests`,
    htmlContent: `<p><strong>${host}</strong> (${email}) invited you to the pounce <strong>${team}</strong> on My Quests.</p>
<p><a href="${url}">Open My Quests</a> and sign in (or create an account) with <strong>${to}</strong> to accept.</p>`,
  })
}

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(serverDir, '../dist')
const app = express()
// Express 4 ignores rejected promises, so pass them to the error handler.
for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
  const register = app[method].bind(app)
  app[method] = (route, ...handlers) =>
    handlers.length
      ? register(route, ...handlers.map((h) => (req, res, next) => Promise.resolve(h(req, res, next)).catch(next)))
      : register(route)
}
const production = process.env.NODE_ENV === 'production'
if (production) app.set('trust proxy', 1) // Render and Railway terminate HTTPS in front of the app

app.use(express.json({ limit: '2mb' }))

function publicUser(row) {
  return { id: row.id, email: row.email, name: row.name ?? null, picture: row.picture ?? null }
}

async function requireAuth(req, res, next) {
  const user = await getSessionUser(req)
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' })
  req.user = user
  next()
}

async function isTeamMember(teamId, userId) {
  return Boolean(await db.prepare('SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?').get(teamId, userId))
}

async function isTeamOwner(teamId, userId) {
  return Boolean(await db.prepare('SELECT 1 FROM teams WHERE id = ? AND owner_id = ?').get(teamId, userId))
}

async function memberRole(teamId, userId) {
  const row = await db.prepare('SELECT role FROM team_members WHERE team_id = ? AND user_id = ?').get(teamId, userId)
  return row?.role ?? null
}

/** Hosts and co-hosts can manage a pounce and start its daily quest. */
async function canLeadTeam(teamId, userId) {
  return await isTeamOwner(teamId, userId) || await memberRole(teamId, userId) === 'cohost'
}

async function canMutateTask(taskRow, userId) {
  if (taskRow.scope === 'personal') return taskRow.user_id === userId
  if (await canLeadTeam(taskRow.team_id, userId)) return true
  return taskRow.assignee_id === userId
}

async function getTeamMembers(teamId) {
  return await db.prepare(`
    SELECT u.id AS userId, u.email, u.name, u.picture, m.role, m.joined_at AS joinedAt
    FROM team_members m
    JOIN users u ON u.id = m.user_id
    WHERE m.team_id = ?
    ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'cohost' THEN 1 ELSE 2 END, m.joined_at
  `).all(teamId)
}

async function getTeamProjects(teamId) {
  return await db.prepare(
    'SELECT id, team_id AS teamId, name, color, created_at AS createdAt FROM projects WHERE team_id = ? ORDER BY created_at',
  ).all(teamId)
}

async function getTeamInvites(teamId) {
  return await db.prepare(`
    SELECT i.id, i.team_id AS teamId, i.email, i.status, i.created_at AS createdAt,
           u.email AS invitedByEmail
    FROM team_invites i
    JOIN users u ON u.id = i.invited_by
    WHERE i.team_id = ? AND i.status = 'pending'
    ORDER BY i.created_at
  `).all(teamId)
}

async function getTeamSummary(teamRow, userId) {
  const role = teamRow.owner_id === userId ? 'owner' : (await memberRole(teamRow.id, userId) ?? 'member')
  return {
    id: teamRow.id,
    name: teamRow.name,
    ownerId: teamRow.owner_id,
    role,
    createdAt: teamRow.created_at,
    members: await getTeamMembers(teamRow.id),
    projects: await getTeamProjects(teamRow.id),
    pendingInvites: role === 'owner' || role === 'cohost' ? await getTeamInvites(teamRow.id) : [],
  }
}

// ---------- Auth ----------

app.get('/api/auth/config', (req, res) => res.json({ googleEnabled }))

app.post('/api/auth/register', (req, res) => withLock('register', async () => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' })
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' })
  }
  if (production && !mailReady()) {
    return res.status(503).json({ error: 'Sign-up is unavailable because email is not configured.' })
  }
  const existing = await db.prepare('SELECT id, email_verified FROM users WHERE email = ?').get(email)
  if (existing?.email_verified) return res.status(409).json({ error: 'An account with this email already exists.' })

  const id = existing?.id ?? randomUUID()
  if (!existing) {
    await db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').run(id, email, Date.now())
    await db.batch(defaultCategoryStatements({ userId: id }))
  }
  if (mailReady()) {
    const { status, error } = await sendVerification({ userId: id, email, password, ip: req.ip })
    return res.status(status).json({ error })
  }

  // Local development without Brevo: no verification step.
  await db.prepare('UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?').run(hashPassword(password), id)
  setSessionCookie(res, await createSession(id), req)
  return res.status(201).json({ user: { id, email, name: null, picture: null } })
}))

app.get('/api/auth/verify', async (req, res) => {
  res.set('Referrer-Policy', 'no-referrer').send(verifyPage(String(req.query.token || '')))
})

app.post('/api/auth/verify', express.urlencoded({ extended: false }), async (req, res) => {
  const token = String(req.body?.token || '')
  const userId = await consumeVerification(token, String(req.body?.password || ''))
  if (!userId) return res.status(400).send(verifyPage(token, 'Wrong password, or the link has expired.'))
  setSessionCookie(res, await createSession(userId), req)
  return res.redirect(303, '/')
})

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const row = await db.prepare('SELECT id, email, password_hash, name, picture, email_verified FROM users WHERE email = ?').get(email)

  if (row && !row.email_verified) {
    return res.status(403).json({ error: 'Email not verified. Open the link we sent, or use Create account to get a new one.' })
  }
  if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' })
  }

  setSessionCookie(res, await createSession(row.id), req)
  return res.json({ user: publicUser(row) })
})

app.post('/api/auth/logout', async (req, res) => {
  await deleteSession(req)
  clearSessionCookie(res, req)
  return res.json({ ok: true })
})

app.get('/api/auth/me', async (req, res) => {
  const user = await getSessionUser(req)
  return res.json({ user: user ? publicUser(user) : null })
})

app.get('/api/auth/google', async (req, res) => {
  if (!googleEnabled) return res.redirect('/?error=google_not_configured')
  return res.redirect(getGoogleAuthUrl(res))
})

app.get('/api/auth/google/callback', async (req, res) => {
  try {
    if (req.query.error) return res.redirect('/?error=google_cancelled')
    consumeGoogleState(req, res, typeof req.query.state === 'string' ? req.query.state : '')
    if (typeof req.query.code !== 'string') throw new Error('Missing Google authorization code.')

    const profile = await exchangeGoogleCode(req.query.code)
    let user = await db.prepare('SELECT * FROM users WHERE google_id = ? OR email = ?').get(profile.googleId, profile.email)

    if (user) {
      if (!user.email_verified) {
        await db.prepare('UPDATE users SET password_hash = NULL, email_verified = 1 WHERE id = ?').run(user.id)
        await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
        await db.prepare('DELETE FROM verifications WHERE user_id = ?').run(user.id)
      }
      if (!user.google_id) {
        await db.prepare('UPDATE users SET google_id = ?, name = COALESCE(name, ?), picture = COALESCE(picture, ?) WHERE id = ?')
          .run(profile.googleId, profile.name, profile.picture, user.id)
      }
    } else {
      const id = randomUUID()
      await db.prepare(
        'INSERT INTO users (id, email, password_hash, google_id, name, picture, created_at, email_verified) VALUES (?, ?, NULL, ?, ?, ?, ?, 1)',
      ).run(id, profile.email, profile.googleId, profile.name, profile.picture, Date.now())
      await db.batch(defaultCategoryStatements({ userId: id }))
      user = await db.prepare('SELECT * FROM users WHERE id = ?').get(id)
    }

    setSessionCookie(res, await createSession(user.id), req)
    return res.redirect('/')
  } catch (error) {
    console.error('[google oauth]', error)
    return res.redirect('/?error=google_failed')
  }
})

// ---------- Teams, projects, invites ----------

app.get('/api/teams', requireAuth, async (req, res) => {
  const userId = req.user.id
  const rows = await db.prepare(`
    SELECT t.* FROM teams t
    JOIN team_members m ON m.team_id = t.id
    WHERE m.user_id = ?
    ORDER BY t.created_at ASC
  `).all(userId)
  return res.json({ teams: await Promise.all(rows.map((row) => getTeamSummary(row, userId))) })
})

app.get('/api/invites', requireAuth, async (req, res) => {
  const invites = await db.prepare(`
    SELECT i.id, i.team_id AS teamId, t.name AS teamName, i.email,
           u.email AS invitedByEmail, i.created_at AS createdAt
    FROM team_invites i
    JOIN teams t ON t.id = i.team_id
    JOIN users u ON u.id = i.invited_by
    WHERE i.email = ? AND i.status = 'pending'
    ORDER BY i.created_at DESC
  `).all(req.user.email)
  return res.json({ invites })
})

app.post('/api/teams', requireAuth, async (req, res) => {
  const name = validateName(req.body?.name, 60, 'Team name')
  const userId = req.user.id
  const teamId = randomUUID()
  const now = Date.now()

  const writes = []
    writes.push(db.prepare('INSERT INTO teams (id, name, owner_id, created_at) VALUES (?, ?, ?, ?)').bind(teamId, name, userId, now))
    writes.push(db.prepare('INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)').bind(teamId, userId, 'owner', now))
    writes.push(db.prepare('INSERT INTO projects (id, team_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)').bind(randomUUID(), teamId, 'General', 'indigo', now))
    writes.push(...defaultCategoryStatements({ teamId }))
      await db.batch(writes)

  const team = await db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId)
  return res.status(201).json({ team: await getTeamSummary(team, userId) })
})

app.post('/api/teams/:id/invites', requireAuth, (req, res) => withLock(`invite:${req.user.id}`, async () => {
  const { id: teamId } = req.params
  if (!await canLeadTeam(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host or a co-host can invite members.' })
  }
  let emails
  try {
    emails = validateInviteEmails(req.body?.emails)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }

  const insert = db.prepare(
    'INSERT OR IGNORE INTO team_invites (id, team_id, email, invited_by, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
  const existingInvite = db.prepare(
    "SELECT id, status FROM team_invites WHERE team_id = ? AND email = ? AND status != 'pending'",
  )
  const reinvite = db.prepare(
    "UPDATE team_invites SET status = 'pending', invited_by = ?, created_at = ? WHERE id = ?",
  )
  const isMember = db.prepare(`
    SELECT 1 FROM team_members m
    JOIN users u ON u.id = m.user_id
    WHERE m.team_id = ? AND u.email = ?
  `)
  const pending = db.prepare("SELECT 1 FROM team_invites WHERE team_id = ? AND email = ? AND status = 'pending'")
  const fresh = []
  for (const email of emails) {
    if (!(await await isMember.get(teamId, email)) && !(await pending.get(teamId, email))) fresh.push(email)
  }
  const quotaKey = `invite:${req.user.id}`
  if (await countSince(quotaKey) + fresh.length > INVITES_PER_DAY) {
    return res.status(429).json({ error: `Invite limit reached: ${INVITES_PER_DAY} per 24 hours.` })
  }
  for (let i = 0; i < fresh.length; i += 1) await logKey(quotaKey)
  const now = Date.now()
  let created = 0
  const emailsToSend = []
  for (const email of emails) {
    if (await isMember.get(teamId, email)) continue
    const prior = await existingInvite.get(teamId, email)
    if (prior) {
      await reinvite.run(req.user.id, now, prior.id)
      created += 1
      emailsToSend.push(email)
    } else {
      const result = await insert.run(randomUUID(), teamId, email, req.user.id, 'pending', now)
      created += result.changes
      if (result.changes) emailsToSend.push(email)
    }
  }

  if (emailsToSend.length) {
    const teamName = (await db.prepare('SELECT name FROM teams WHERE id = ?').get(teamId)).name
    for (const toEmail of emailsToSend) {
      try {
        const sent = await sendInviteEmail({
          toEmail,
          teamName,
          hostName: req.user.name || req.user.email || 'A teammate',
          hostEmail: req.user.email,
        })
        console.log(sent ? `Invite email sent to ${toEmail}` : `BREVO_API_KEY or EMAIL_FROM not set, no email sent to ${toEmail}`)
      } catch (error) {
        console.error(`Invite email to ${toEmail} failed: ${error.message}`)
      }
    }
  }
  return res.json({ created, pendingInvites: await getTeamInvites(teamId) })
}))

async function respondToInvite(req, res, status) {
  const { id: teamId, inviteId } = req.params
  const invite = await db.prepare(
    'SELECT * FROM team_invites WHERE id = ? AND team_id = ? AND status = ?',
  ).get(inviteId, teamId, 'pending')
  if (!invite) return res.status(404).json({ error: 'Invite not found.' })
  if (invite.email !== req.user.email) {
    return res.status(403).json({ error: 'This invite belongs to a different email address.' })
  }

  const writes = []
    writes.push(db.prepare('UPDATE team_invites SET status = ? WHERE id = ?').bind(status, inviteId))
    if (status === 'accepted' && !await isTeamMember(teamId, req.user.id)) {
      writes.push(db.prepare('INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)').bind(teamId, req.user.id, 'member', Date.now()))
    }
      await db.batch(writes)
  return res.json({ ok: true })
}

app.post('/api/teams/:id/invites/:inviteId/accept', requireAuth, (req, res) =>
  respondToInvite(req, res, 'accepted'))
app.post('/api/teams/:id/invites/:inviteId/decline', requireAuth, (req, res) =>
  respondToInvite(req, res, 'declined'))

app.post('/api/teams/:id/projects', requireAuth, async (req, res) => {
  const { id: teamId } = req.params
  if (!await isTeamMember(teamId, req.user.id)) {
    return res.status(403).json({ error: 'You are not a member of this team.' })
  }
  const name = validateName(req.body?.name, 60, 'Project name')
  const color = validateColor(req.body?.color)
  const id = randomUUID()
  await db.prepare('INSERT INTO projects (id, team_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, teamId, name, color, Date.now())
  return res.status(201).json({
    project: { id, teamId, name, color, createdAt: Date.now() },
  })
})

app.delete('/api/teams/:id/projects/:projectId', requireAuth, async (req, res) => {
  const { id: teamId, projectId } = req.params
  if (!await canLeadTeam(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host or a co-host can delete projects.' })
  }
  await db.prepare('DELETE FROM projects WHERE id = ? AND team_id = ?').run(projectId, teamId)
  return res.json({ ok: true })
})

app.patch('/api/teams/:id/members/:userId/role', requireAuth, async (req, res) => {
  const { id: teamId, userId } = req.params
  if (!await isTeamOwner(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host can assign co-hosts.' })
  }
  const role = req.body?.role
  if (role !== 'cohost' && role !== 'member') {
    return res.status(400).json({ error: 'Role must be cohost or member.' })
  }
  const team = await db.prepare('SELECT owner_id FROM teams WHERE id = ?').get(teamId)
  if (!team || team.owner_id === userId) {
    return res.status(400).json({ error: 'The host role cannot be changed.' })
  }
  const result = await db.prepare('UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?')
    .run(role, teamId, userId)
  if (!result.changes) return res.status(404).json({ error: 'Member not found.' })
  return res.json({ ok: true })
})

app.delete('/api/teams/:id/members/:userId', requireAuth, async (req, res) => {
  const { id: teamId, userId } = req.params
  if (!await canLeadTeam(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host or a co-host can remove members.' })
  }
  const team = await db.prepare('SELECT owner_id FROM teams WHERE id = ?').get(teamId)
  if (!team || team.owner_id === userId) {
    return res.status(400).json({ error: 'The host cannot be removed.' })
  }
  const targetRole = await memberRole(teamId, userId)
  if (targetRole === 'cohost' && !await isTeamOwner(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host can remove a co-host.' })
  }
  const writes = []
    writes.push(db.prepare('DELETE FROM team_members WHERE team_id = ? AND user_id = ?').bind(teamId, userId))
    writes.push(db.prepare('UPDATE tasks SET assignee_id = ? WHERE team_id = ? AND assignee_id = ?').bind(team.owner_id, teamId, userId))
      await db.batch(writes)
  return res.json({ ok: true })
})

app.delete('/api/teams/:id', requireAuth, async (req, res) => {
  const { id: teamId } = req.params
  if (!await isTeamOwner(teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the team host can delete the team.' })
  }
  await db.prepare('DELETE FROM teams WHERE id = ?').run(teamId)
  return res.json({ ok: true })
})

// ---------- Quest day (sun / moon) ----------

function questDateOf(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : new Date().toISOString().slice(0, 10)
}

async function questDayRow(scope, scopeId, date) {
  const row = await db.prepare(`
    SELECT q.quest_date, q.started_at, q.started_by, u.name, u.email
    FROM quest_days q
    JOIN users u ON u.id = q.started_by
    WHERE q.scope = ? AND q.scope_id = ?
  `).get(scope, scopeId)
  if (!row || row.quest_date !== date) {
    return { started: false, startedAt: null, startedBy: null, startedByName: null }
  }
  return {
    started: true,
    startedAt: row.started_at,
    startedBy: row.started_by,
    startedByName: row.name || row.email,
  }
}

async function resolveQuestScope(req, res) {
  const teamId = req.query.scope === 'team' || req.body?.scope === 'team'
    ? cleanId(req.query.teamId ?? req.body?.teamId)
    : null
  const isTeam = Boolean(req.query.scope === 'team' || req.body?.scope === 'team')
  if (isTeam) {
    if (!teamId || !await isTeamMember(teamId, req.user.id)) {
      res.status(403).json({ error: 'You do not have access to this pounce.' })
      return null
    }
    return { scope: 'team', scopeId: teamId, teamId }
  }
  return { scope: 'personal', scopeId: req.user.id, teamId: null }
}

app.get('/api/quest-day', requireAuth, async (req, res) => {
  const target = await resolveQuestScope(req, res)
  if (!target) return
  return res.json(await questDayRow(target.scope, target.scopeId, questDateOf(req.query.date)))
})

app.post('/api/quest-day/start', requireAuth, async (req, res) => {
  const target = await resolveQuestScope(req, res)
  if (!target) return
  if (target.scope === 'team' && !await canLeadTeam(target.teamId, req.user.id)) {
    return res.status(403).json({ error: 'Only the host or a co-host can start this pounce quest.' })
  }
  const date = questDateOf(req.body?.date)
  const now = Date.now()
  await db.prepare(`
    INSERT INTO quest_days (scope, scope_id, quest_date, started_at, started_by)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(scope, scope_id) DO UPDATE SET
      quest_date = excluded.quest_date,
      started_at = excluded.started_at,
      started_by = excluded.started_by
  `).run(target.scope, target.scopeId, date, now, req.user.id)
  return res.json(await questDayRow(target.scope, target.scopeId, date))
})

// ---------- State (personal & team scopes) ----------

async function loadStepsAndComments(userId, teamId) {
  const scopeClause = teamId ? 't.team_id = ?' : "t.user_id = ? AND t.scope = 'personal'"
  const params = teamId ? [teamId] : [userId]

  const stepsByTask = new Map()
  const stepRows = await db.prepare(`
    SELECT s.task_id, s.id, s.text, s.done
    FROM task_steps s
    JOIN tasks t ON t.id = s.task_id
    WHERE ${scopeClause}
    ORDER BY s.sort_order
  `).all(...params)
  for (const row of stepRows) {
    if (!stepsByTask.has(row.task_id)) stepsByTask.set(row.task_id, [])
    stepsByTask.get(row.task_id).push({ id: row.id, text: row.text, done: row.done === 1 })
  }

  const commentsByTask = new Map()
  const commentRows = await db.prepare(`
    SELECT c.task_id, c.id, c.text, c.progress, c.created_at
    FROM task_comments c
    JOIN tasks t ON t.id = c.task_id
    WHERE ${scopeClause}
    ORDER BY c.created_at DESC
  `).all(...params)
  for (const row of commentRows) {
    if (!commentsByTask.has(row.task_id)) commentsByTask.set(row.task_id, [])
    commentsByTask.get(row.task_id).push({
      id: row.id,
      text: row.text,
      progress: row.progress === null ? null : row.progress,
      createdAt: row.created_at,
    })
  }
  return { stepsByTask, commentsByTask }
}

app.get('/api/state', requireAuth, async (req, res) => {
  const userId = req.user.id
  const teamId = req.query.scope === 'team' ? cleanId(req.query.teamId) : null
  const projectId = req.query.projectId ? cleanId(req.query.projectId) : null

  if (req.query.scope === 'team') {
    if (!teamId || !await isTeamMember(teamId, userId)) {
      return res.status(403).json({ error: 'You do not have access to this team.' })
    }
    if (projectId && !await db.prepare('SELECT 1 FROM projects WHERE id = ? AND team_id = ?').get(projectId, teamId)) {
      return res.status(404).json({ error: 'Project not found in this team.' })
    }
  }

  const prefix = teamId ?? userId
  const categories = (await db.prepare(
    teamId
      ? 'SELECT id, name, color FROM categories WHERE team_id = ? ORDER BY sort_order'
      : 'SELECT id, name, color FROM categories WHERE user_id = ? AND team_id IS NULL ORDER BY sort_order',
  ).all(prefix)).map((row) => ({
    id: row.id.slice(prefix.length + 1),
    name: row.name,
    color: row.color,
  }))

  const taskRows = teamId
    ? await db.prepare(
        'SELECT * FROM tasks WHERE team_id = ?' + (projectId ? ' AND project_id = ?' : '') + ' ORDER BY created_at DESC',
      ).all(...(projectId ? [teamId, projectId] : [teamId]))
    : await db.prepare("SELECT * FROM tasks WHERE user_id = ? AND scope = 'personal' ORDER BY created_at DESC").all(userId)

  const { stepsByTask, commentsByTask } = await loadStepsAndComments(userId, teamId)
  const usersById = new Map(
    (await db.prepare('SELECT id, name, email FROM users').all()).map((row) => [row.id, row]),
  )

  const tasks = await Promise.all(taskRows.map(async (row) => {
    const creator = usersById.get(row.user_id)
    return {
      id: row.id,
      scope: teamId ? 'team' : 'personal',
      teamId: row.team_id,
      projectId: row.project_id,
      assigneeId: row.assignee_id,
      creatorName: creator?.name || creator?.email || null,
      canEdit: teamId ? await canMutateTask(row, userId) : true,
      text: row.text,
      completed: row.completed === 1,
      priority: row.priority,
      category: row.category_id.slice(prefix.length + 1),
      dueDate: row.due_date,
      createdAt: row.created_at,
      steps: stepsByTask.get(row.id) ?? [],
      comments: commentsByTask.get(row.id) ?? [],
    }
  }))

  const pref = await db.prepare('SELECT hide_completed FROM preferences WHERE user_id = ?').get(userId)
  return res.json({ categories, tasks, hideCompleted: pref?.hide_completed === 1 })
})

app.put('/api/state', requireAuth, (req, res) => withLock('state', async () => {
  const userId = req.user.id
  const teamId = req.body?.scope === 'team' ? cleanId(req.body?.teamId) : null
  if (req.body?.scope === 'team' && (!teamId || !await isTeamMember(teamId, userId))) {
    return res.status(403).json({ error: 'You do not have access to this team.' })
  }
  const scope = teamId ? 'team' : 'personal'
  const projectId = teamId && req.body?.projectId ? cleanId(req.body.projectId) : null
  if (teamId && projectId && !await db.prepare('SELECT 1 FROM projects WHERE id = ? AND team_id = ?').get(projectId, teamId)) {
    return res.status(404).json({ error: 'Project not found in this team.' })
  }

  let state
  try {
    state = validateState(req.body, scope)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }

  const prefix = teamId ?? userId
  const scopedId = (clientId) => `${prefix}:${clientId}`
  const allExistingRows = teamId
    ? await db.prepare('SELECT * FROM tasks WHERE team_id = ?').all(teamId)
    : await db.prepare("SELECT * FROM tasks WHERE user_id = ? AND scope = 'personal'").all(userId)
  const existingById = new Map(allExistingRows.map((row) => [row.id, row]))
  const inScope = (row) => !projectId || row.project_id === projectId
  const scopedRows = allExistingRows.filter(inScope)

  if (teamId) {
    const canLead = await canLeadTeam(teamId, userId)
    const validProjects = new Set((await getTeamProjects(teamId)).map((project) => project.id))
    const validMembers = new Set((await getTeamMembers(teamId)).map((member) => member.userId))
    const editableTasks = []
    for (const rawTask of state.tasks) {
      const task = projectId ? { ...rawTask, projectId } : rawTask
      const existing = existingById.get(task.id)
      // A project-scoped save must never touch tasks in other projects.
      if (existing && !inScope(existing)) continue
      // Other members' tasks are visible in the client state but must never be modified here.
      if (existing && !await canMutateTask(existing, userId)) continue
      if (task.projectId && !validProjects.has(task.projectId)) {
        return res.status(400).json({ error: 'Invalid project for this team.' })
      }
      const assigneeId = task.assigneeId ?? (existing ? existing.assignee_id : userId)
      if (!validMembers.has(assigneeId)) {
        return res.status(400).json({ error: 'Task assignee must be a member of the team.' })
      }
      if (!canLead && assigneeId !== userId) {
        return res.status(403).json({ error: 'Only the team host can assign a task to another member.' })
      }
      editableTasks.push({ ...task, assigneeId })
    }
    state = { ...state, tasks: editableTasks }
  }

  const insertCategory = db.prepare(
    'INSERT INTO categories (id, user_id, team_id, name, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
  )
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, user_id, scope, team_id, project_id, assignee_id, text, completed, priority, category_id, due_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const updateTask = db.prepare(`
    UPDATE tasks SET project_id = ?, assignee_id = ?, text = ?, completed = ?, priority = ?, category_id = ?, due_date = ?
    WHERE id = ?
  `)
  const insertStep = db.prepare(
    'INSERT INTO task_steps (id, task_id, text, done, sort_order) VALUES (?, ?, ?, ?, ?)',
  )
  const insertComment = db.prepare(
    'INSERT INTO task_comments (id, task_id, text, progress, created_at) VALUES (?, ?, ?, ?, ?)',
  )
  const deleteSteps = db.prepare('DELETE FROM task_steps WHERE task_id = ?')
  const deleteComments = db.prepare('DELETE FROM task_comments WHERE task_id = ?')
  const deleteTask = db.prepare('DELETE FROM tasks WHERE id = ?')

  const writes = []
    if (teamId) {
      writes.push(db.prepare('DELETE FROM categories WHERE team_id = ?').bind(teamId))
    } else {
      writes.push(db.prepare('DELETE FROM categories WHERE user_id = ? AND team_id IS NULL').bind(userId))
    }
    state.categories.forEach((category, index) => {
      writes.push(insertCategory.bind(scopedId(category.id), teamId ? null : userId, teamId, category.name, category.color, index))
    })

    const incomingIds = new Set(state.tasks.map((task) => task.id))
    for (const row of scopedRows) {
      const editable = teamId ? await canMutateTask(row, userId) : true
      if (editable && !incomingIds.has(row.id)) {
        writes.push(deleteTask.bind(row.id))
      }
    }

    for (const task of state.tasks) {
      const existing = existingById.get(task.id)
      if (existing) {
        writes.push(updateTask.bind(
          task.projectId,
          task.assigneeId ?? existing.assignee_id,
          task.text,
          task.completed ? 1 : 0,
          task.priority,
          scopedId(task.category),
          task.dueDate,
          task.id,
        ))
        writes.push(deleteSteps.bind(task.id))
        writes.push(deleteComments.bind(task.id))
      } else {
        writes.push(insertTask.bind(
          task.id,
          userId,
          scope,
          teamId,
          task.projectId,
          task.assigneeId ?? (teamId ? userId : null),
          task.text,
          task.completed ? 1 : 0,
          task.priority,
          scopedId(task.category),
          task.dueDate,
          task.createdAt,
        ))
      }
      task.steps.forEach((step, index) => {
        writes.push(insertStep.bind(step.id, task.id, step.text, step.done ? 1 : 0, index))
      })
      for (const comment of task.comments) {
        writes.push(insertComment.bind(comment.id, task.id, comment.text, comment.progress, comment.createdAt))
      }
    }

    writes.push(db.prepare('INSERT INTO preferences (user_id, hide_completed) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET hide_completed = excluded.hide_completed').bind(userId, state.hideCompleted ? 1 : 0))
      await db.batch(writes)

  return res.json({ ok: true })
}))

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))

if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir))
  app.get('*', (req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

app.use((error, req, res, _next) => {
  console.error('[server]', error)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1')
app.listen(port, host, () => {
  console.log(`Todo API listening on http://${host}:${port}`)
  if (!googleEnabled) {
    console.log('Google sign-in is not configured (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable).')
  }
})
