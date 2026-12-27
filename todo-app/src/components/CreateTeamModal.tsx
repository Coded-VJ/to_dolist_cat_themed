import { useState, type FormEvent } from 'react'
import { Loader2, Users, X } from 'lucide-react'
import { OrangeCatIcon } from './CritterIcons'

interface CreateTeamModalProps {
  onClose: () => void
  onCreate: (name: string, emails: string) => Promise<void>
}

export function CreateTeamModal({ onClose, onCreate }: CreateTeamModalProps) {
  const [name, setName] = useState('')
  const [emails, setEmails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) return
    setError('')
    setSubmitting(true)
    try {
      await onCreate(name, emails)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create pounce.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#5b4032]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Create a pounce"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="theme-card w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-peach)] bg-[var(--card-peach)] px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--accent-orange-soft)]">
              <OrangeCatIcon size={30} />
            </span>
            <h2 className="text-base font-extrabold text-[var(--ink-brown)]">Create a pounce</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create pounce dialog"
            className="rounded-xl p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <p className="text-xs leading-relaxed font-medium text-[var(--ink-brown-muted)]">
            You become the host cat. Invite other cats by email to chase quests together.
          </p>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="team-name" className="mb-1.5 block text-xs font-bold text-[var(--ink-brown)]">
              Pounce name
            </label>
            <input
              id="team-name"
              type="text"
              required
              maxLength={60}
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Launch Squad"
              className="field py-2.5"
            />
          </div>

          <div>
            <label htmlFor="team-emails" className="mb-1.5 block text-xs font-bold text-[var(--ink-brown)]">
              Teammate emails <span className="font-medium text-[var(--ink-brown-muted)]">(optional)</span>
            </label>
            <textarea
              id="team-emails"
              rows={2}
              value={emails}
              onChange={(event) => setEmails(event.target.value)}
              placeholder="alex@example.com, sam@example.com"
              className="field resize-none py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl px-4 py-2.5 text-sm font-bold text-[var(--ink-brown-muted)] transition hover:bg-[var(--card-peach)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="theme-btn cat-hover inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-extrabold disabled:opacity-50"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} aria-hidden="true" />}
              Create pounce
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
