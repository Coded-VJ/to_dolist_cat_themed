import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import './env.mjs'
import { db } from './db.mjs'

const SESSION_COOKIE = 'todo_session'
const OAUTH_STATE_COOKIE = 'todo_oauth_state'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || ''
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || ''
export const GOOGLE_REDIRECT_URI =
  process.env.GOOGLE_REDIRECT_URI || 'http://127.0.0.1:3001/api/auth/google/callback'
export const googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password, stored) {
  const [scheme, salt, hashHex] = String(stored || '').split('$')
  if (scheme !== 'scrypt' || !salt || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = scryptSync(password, salt, expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function parseCookies(req) {
  const header = req.headers.cookie || ''
  const cookies = {}
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (key) cookies[key] = decodeURIComponent(value)
  }
  return cookies
}

export function getSessionToken(req) {
  return parseCookies(req)[SESSION_COOKIE] || null
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  await db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).run(hashToken(token), userId, now, now + SESSION_TTL_MS)
  return token
}

export async function getSessionUser(req) {
  const token = getSessionToken(req)
  if (!token) return null
  const row = await db.prepare(`
    SELECT u.id, u.email, u.created_at, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(hashToken(token))

  if (!row) return null
  if (row.expires_at < Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
    return null
  }
  return { id: row.id, email: row.email, createdAt: row.created_at }
}

export async function deleteSession(req) {
  const token = getSessionToken(req)
  if (token) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
  }
}

function appendCookie(res, cookie) {
  const existing = res.getHeader('Set-Cookie')
  if (!existing) res.setHeader('Set-Cookie', [cookie])
  else if (Array.isArray(existing)) res.setHeader('Set-Cookie', [...existing, cookie])
  else res.setHeader('Set-Cookie', [String(existing), cookie])
}

export function setSessionCookie(res, token, req) {
  const secure = req.secure || process.env.COOKIE_SECURE === '1'
  appendCookie(
    res,
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure ? '; Secure' : ''}`,
  )
}

export function clearSessionCookie(res, req) {
  const secure = req.secure || process.env.COOKIE_SECURE === '1'
  appendCookie(
    res,
    `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`,
  )
}

export function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254
}

export function getGoogleAuthUrl(res) {
  const state = randomBytes(24).toString('hex')
  const secure = process.env.COOKIE_SECURE === '1'
  appendCookie(
    res,
    `${OAUTH_STATE_COOKIE}=${state}; HttpOnly; Path=/; SameSite=Lax; Max-Age=600${secure ? '; Secure' : ''}`,
  )
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export function consumeGoogleState(req, res, expectedState) {
  const cookieState = parseCookies(req)[OAUTH_STATE_COOKIE]
  clearOAuthState(res)
  if (!cookieState || !expectedState || cookieState !== expectedState) {
    throw new Error('Invalid Google sign-in state. Please try again.')
  }
}

function clearOAuthState(res) {
  const secure = process.env.COOKIE_SECURE === '1'
  appendCookie(
    res,
    `${OAUTH_STATE_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`,
  )
}

export async function exchangeGoogleCode(code) {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  })
  if (!tokenResponse.ok) throw new Error('Google token exchange failed.')
  const tokens = await tokenResponse.json()
  if (!tokens.access_token) throw new Error('Google did not return an access token.')

  const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  })
  if (!userResponse.ok) throw new Error('Could not read Google profile.')
  const profile = await userResponse.json()
  if (!profile.sub || !profile.email || profile.email_verified !== true) {
    throw new Error('Google account must have a verified email address.')
  }
  return {
    googleId: profile.sub,
    email: String(profile.email).trim().toLowerCase(),
    name: profile.name || null,
    picture: profile.picture || null,
  }
}
