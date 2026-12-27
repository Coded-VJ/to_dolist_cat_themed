import { useState, type FormEvent } from 'react'
import { Loader2, Lock, Mail, UserPlus } from 'lucide-react'
import { api } from '../api'
import type { User } from '../types'
import { OrangeCatIcon, PawIcon } from './CritterIcons'

interface AuthScreenProps {
  googleEnabled: boolean
  onAuthenticated: (user: User) => void
}

const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured: 'Google sign-in is not configured on this server. Use email and password or ask the admin to set Google OAuth credentials.',
  google_cancelled: 'Google sign-in was cancelled.',
  google_failed: 'Google sign-in failed. Please try again or use email and password.',
}

export function AuthScreen({ googleEnabled, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState(() => {
    const code = new URLSearchParams(window.location.search).get('error')
    return code && GOOGLE_ERRORS[code] ? GOOGLE_ERRORS[code] : ''
  })
  const [submitting, setSubmitting] = useState(false)

  function switchMode(next: 'login' | 'register') {
    setMode(next)
    setError('')
    setConfirmPassword('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const result = mode === 'login'
        ? await api.login(email, password)
        : await api.register(email, password)
      onAuthenticated(result.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-7 text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-orange-soft)] shadow-soft">
          <OrangeCatIcon size={52} />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink-brown)]">My Quests</h1>
        <p className="mt-2 text-sm font-medium text-[var(--ink-brown-muted)]">
          Sign in to keep your quests, pounces, and caught rats tied to your account.
        </p>
      </div>

      <div className="cat-ears theme-card overflow-hidden">
        <div className="inline-flex w-full bg-[var(--card-peach)] p-1" role="group" aria-label="Authentication mode">
          <button
            type="button"
            onClick={() => switchMode('login')}
            aria-pressed={mode === 'login'}
            className={`flex-1 rounded-2xl py-2.5 text-sm font-extrabold transition ${
              mode === 'login' ? 'bg-[var(--card-cream)] text-[var(--accent-orange-strong)] shadow-sm' : 'text-[var(--ink-brown-muted)] hover:text-[var(--ink-brown)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            aria-pressed={mode === 'register'}
            className={`flex-1 rounded-2xl py-2.5 text-sm font-extrabold transition ${
              mode === 'register' ? 'bg-[var(--card-cream)] text-[var(--accent-orange-strong)] shadow-sm' : 'text-[var(--ink-brown-muted)] hover:text-[var(--ink-brown)]'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          {googleEnabled && (
            <>
              <a
                href="/api/auth/google"
                className="cat-hover inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-4 py-2.5 text-sm font-bold text-[var(--ink-brown)]"
              >
                <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                Continue with Google
              </a>
              <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-brown-muted)]">
                <span className="h-px flex-1 bg-[var(--border-peach)]" />
                or
                <span className="h-px flex-1 bg-[var(--border-peach)]" />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[var(--ink-brown)]">
              Email address
            </label>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-brown-muted)]" aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="field py-2.5 pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-[var(--ink-brown)]">
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-brown-muted)]" aria-hidden="true" />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={mode === 'register' ? 8 : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                className="field py-2.5 pl-10"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-confirm" className="mb-1.5 block text-xs font-semibold text-[var(--ink-brown)]">
                Confirm password
              </label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-brown-muted)]" aria-hidden="true" />
                <input
                  id="auth-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat your password"
                  className="field py-2.5 pl-10"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="theme-btn inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                {mode === 'login' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              <>
                {mode === 'register' && <UserPlus size={16} aria-hidden="true" />}
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </>
            )}
          </button>

          <p className="inline-flex w-full items-center justify-center gap-1.5 text-center text-xs font-medium text-[var(--ink-brown-muted)]">
            <PawIcon size={12} className="text-[var(--accent-orange-strong)]" />
            {mode === 'login'
              ? 'New here? Switch to Create account to get started.'
              : 'Your quests are stored privately under your account.'}
          </p>
        </form>
      </div>
    </div>
  )
}
