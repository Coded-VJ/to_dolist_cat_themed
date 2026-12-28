import { createHash, randomBytes } from 'node:crypto'
import './env.mjs'
import { db } from './db.mjs'
import { hashPassword, verifyPassword } from './auth.mjs'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
export const INVITES_PER_DAY = Number(process.env.INVITES_PER_DAY || 20)
const MAIL_PER_DAY = Number(process.env.MAIL_PER_DAY || 300)

// Accounts that existed before verification was added stay usable.
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'email_verified')) {
  db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0')
  db.exec('UPDATE users SET email_verified = 1')
}
db.exec(`
  CREATE TABLE IF NOT EXISTS verifications (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mail_log (key TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_mail_log ON mail_log(key, created_at);
`)

export const mailReady = () => Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM)
export const appUrl = () => (process.env.APP_URL || 'http://127.0.0.1:5173').replace(/\/$/, '')
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const countSince = (key, ms = DAY) =>
  db.prepare('SELECT COUNT(*) AS n FROM mail_log WHERE key = ? AND created_at > ?').get(key, Date.now() - ms).n
export const logKey = (key) => db.prepare('INSERT INTO mail_log (key, created_at) VALUES (?, ?)').run(key, Date.now())

/** Every message goes through here, so the global daily cap protects the Brevo quota. */
export async function sendMail({ senderName, toEmail, replyTo, subject, htmlContent }) {
  if (countSince('all') >= MAIL_PER_DAY) throw new Error('Daily email limit reached.')
  logKey('all')
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      sender: { name: senderName, email: process.env.EMAIL_FROM },
      replyTo: replyTo ? { email: replyTo } : undefined,
      to: [{ email: toEmail }],
      subject,
      htmlContent,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Brevo ${response.status}: ${(await response.text()).slice(0, 200)}`)
  return true
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex')

/** The password is tied to the link, so whoever verifies must both receive the mail and know it. */
export async function sendVerification({ userId, email, password, ip }) {
  if (countSince(`verify:${email}`, HOUR) >= 3 || countSince(`ip:${ip}`, HOUR) >= 10) {
    return { status: 429, error: 'Too many verification emails. Please try again in an hour.' }
  }
  logKey(`verify:${email}`)
  logKey(`ip:${ip}`)
  const token = randomBytes(32).toString('hex')
  db.prepare('DELETE FROM verifications WHERE expires_at < ?').run(Date.now())
  db.prepare('INSERT INTO verifications VALUES (?, ?, ?, ?)').run(hashToken(token), userId, hashPassword(password), Date.now() + DAY)
  const link = `${appUrl()}/api/auth/verify?token=${token}`
  try {
    await sendMail({
      senderName: 'My Quests',
      toEmail: email,
      subject: 'Verify your email for My Quests',
      htmlContent: `<p><a href="${link}">Verify your email</a> and enter the password you just chose. The link lasts 24 hours.</p>
<p>If you did not sign up, ignore this email.</p>`,
    })
  } catch (error) {
    console.error(`Verification email failed: ${error.message}`)
    return { status: 502, error: 'We could not send the verification email. Please try again later.' }
  }
  return { status: 403, error: 'Almost there! Check your email for a verification link.' }
}

export function verifyPage(token, message = '') {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verify email</title>
<body style="font-family:system-ui;background:#fff8ee;color:#5b4032;max-width:320px;margin:15vh auto;padding:0 16px">
<h1>Verify your email</h1><p>${escapeHtml(message)}</p>
<form method="post" action="/api/auth/verify"><input type="hidden" name="token" value="${escapeHtml(token)}">
<p><label>Password<br><input type="password" name="password" required></label></p><button>Verify and sign in</button></form>`
}

/** Returns the user id when the link and password match, otherwise null. */
export function consumeVerification(token, password) {
  const row = db.prepare('SELECT * FROM verifications WHERE token_hash = ? AND expires_at > ?').get(hashToken(token), Date.now())
  if (!row || !verifyPassword(password, row.password_hash)) return null
  db.prepare('UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?').run(row.password_hash, row.user_id)
  db.prepare('DELETE FROM verifications WHERE user_id = ?').run(row.user_id)
  return row.user_id
}
