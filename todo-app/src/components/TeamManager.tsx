import { useState, type FormEvent } from 'react'
import { Crown, FolderPlus, Loader2, MailPlus, Shield, Trash2, UserMinus, Users, X } from 'lucide-react'
import { CATEGORY_COLORS, CATEGORY_COLOR_DOTS } from '../constants'
import type { CategoryColor, Team, User } from '../types'

interface TeamManagerProps {
  team: Team
  user: User
  onClose: () => void
  onInvite: (teamId: string, emails: string) => Promise<void>
  onCreateProject: (teamId: string, name: string, color: CategoryColor) => Promise<void>
  onDeleteProject: (teamId: string, projectId: string) => Promise<void>
  onRemoveMember: (teamId: string, userId: string) => Promise<void>
  onSetMemberRole: (teamId: string, userId: string, role: 'cohost' | 'member') => Promise<void>
  onDeleteTeam: (teamId: string) => Promise<void>
}

export function TeamManager({
  team,
  user,
  onClose,
  onInvite,
  onCreateProject,
  onDeleteProject,
  onRemoveMember,
  onSetMemberRole,
  onDeleteTeam,
}: TeamManagerProps) {
  const isOwner = team.ownerId === user.id
  const canLead = isOwner || team.role === 'cohost'
  const [emails, setEmails] = useState('')
  const [projectName, setProjectName] = useState('')
  const [projectColor, setProjectColor] = useState<CategoryColor>('indigo')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function run(key: string, action: () => Promise<void>) {
    setError('')
    setBusy(key)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!emails.trim()) return
    void run('invite', async () => {
      await onInvite(team.id, emails)
      setEmails('')
    })
  }

  function handleAddProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!projectName.trim()) return
    void run('project', async () => {
      await onCreateProject(team.id, projectName, projectColor)
      setProjectName('')
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#5b4032]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Manage ${team.name}`}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="theme-card flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-peach)] bg-[var(--card-peach)] px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--ink-brown)]">{team.name}</h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-brown-muted)]">
              {team.role === 'owner'
                ? 'You are the host cat of this pounce'
                : team.role === 'cohost'
                  ? 'You are a co-host cat — you can start the quest'
                  : `${team.members.length} cats in this pounce`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team manager"
            className="rounded-xl p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          <section aria-label="Team members">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-brown-muted)]">
              <Users size={14} aria-hidden="true" />
              Cats ({team.members.length})
            </h3>
            <ul className="space-y-1.5">
              {team.members.map((member) => (
                <li key={member.userId} className="flex items-center gap-2.5 rounded-2xl bg-[var(--card-peach)]/70 px-3 py-2">
                  {member.picture ? (
                    <img src={member.picture} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-orange-soft)] text-[11px] font-extrabold text-[var(--accent-orange-strong)]">
                      {(member.name || member.email).slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[var(--ink-brown)]">
                      {member.name || member.email.split('@')[0]}
                      {member.userId === user.id && <span className="ml-1 font-medium text-[var(--ink-brown-muted)]">(you)</span>}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-brown-muted)]">{member.email}</p>
                  </div>
                  {member.role === 'owner' ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-orange-soft)] px-2 py-1 text-[10px] font-extrabold text-[var(--accent-orange-strong)]">
                      <Crown size={11} aria-hidden="true" />
                      Host
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {member.role === 'cohost' && (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-orange-soft)] px-2 py-1 text-[10px] font-extrabold text-[var(--accent-orange-strong)]">
                          <Shield size={11} aria-hidden="true" />
                          Co-host
                        </span>
                      )}
                      {isOwner && (
                        <button
                          type="button"
                          disabled={busy === `role-${member.userId}`}
                          onClick={() => void run(`role-${member.userId}`, () =>
                            onSetMemberRole(team.id, member.userId, member.role === 'cohost' ? 'member' : 'cohost'))}
                          title={member.role === 'cohost' ? `Remove co-host from ${member.email}` : `Make ${member.email} a co-host`}
                          aria-label={member.role === 'cohost' ? `Remove co-host from ${member.email}` : `Make ${member.email} a co-host`}
                          className="rounded-xl px-2 py-1 text-[10px] font-extrabold text-[var(--accent-orange-strong)] transition hover:bg-[var(--accent-orange-soft)] disabled:opacity-50"
                        >
                          {busy === `role-${member.userId}` ? '...' : member.role === 'cohost' ? 'Demote' : 'Make co-host'}
                        </button>
                      )}
                      {(isOwner || (canLead && member.role === 'member')) && (
                        <button
                          type="button"
                          disabled={busy === `remove-${member.userId}`}
                          onClick={() => void run(`remove-${member.userId}`, () => onRemoveMember(team.id, member.userId))}
                          title={`Remove ${member.email}`}
                          aria-label={`Remove ${member.email}`}
                          className="rounded-xl p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          {busy === `remove-${member.userId}` ? <Loader2 size={14} className="animate-spin" /> : <UserMinus size={14} />}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {canLead && (
            <section aria-label="Invite members">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-brown-muted)]">
                <MailPlus size={14} aria-hidden="true" />
                Invite by email
              </h3>
              <form onSubmit={handleInvite} className="space-y-2">
                <textarea
                  value={emails}
                  onChange={(event) => setEmails(event.target.value)}
                  placeholder="teammate@example.com, another@example.com"
                  rows={2}
                  className="field resize-none py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={!emails.trim() || busy === 'invite'}
                  className="theme-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold disabled:opacity-50"
                >
                  {busy === 'invite' ? <Loader2 size={14} className="animate-spin" /> : <MailPlus size={14} aria-hidden="true" />}
                  Send invites
                </button>
              </form>
              {team.pendingInvites.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-[11px] font-bold text-[var(--ink-brown-muted)]">Pending invitations</p>
                  <ul className="space-y-1">
                    {team.pendingInvites.map((invite) => (
                      <li key={invite.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--card-peach)]/70 px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-brown)]">
                        <span className="truncate">{invite.email}</span>
                        <span className="shrink-0 font-bold text-[var(--accent-orange-strong)]">Awaiting response</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <section aria-label="Team projects">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-brown-muted)]">
              <FolderPlus size={14} aria-hidden="true" />
              Projects
            </h3>
            <ul className="mb-2.5 space-y-1.5">
              {team.projects.map((project) => (
                <li key={project.id} className="flex items-center gap-2 rounded-2xl bg-[var(--card-peach)]/70 px-3 py-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_COLOR_DOTS[project.color]}`} />
                  <span className="flex-1 truncate text-xs font-bold text-[var(--ink-brown)]">{project.name}</span>
                  {canLead && team.projects.length > 1 && (
                    <button
                      type="button"
                      disabled={busy === `delproj-${project.id}`}
                      onClick={() => void run(`delproj-${project.id}`, () => onDeleteProject(team.id, project.id))}
                      title={`Delete project ${project.name}`}
                      aria-label={`Delete project ${project.name}`}
                      className="rounded-xl p-1 text-[var(--ink-brown-muted)] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      {busy === `delproj-${project.id}` ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form onSubmit={handleAddProject} className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="New project name"
                maxLength={60}
                aria-label="New project name"
                className="field min-w-[150px] flex-1 py-2 text-xs"
              />
              <select
                aria-label="Project color"
                value={projectColor}
                onChange={(event) => setProjectColor(event.target.value as CategoryColor)}
                className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2 py-2 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
              >
                {CATEGORY_COLORS.map((color) => (
                  <option key={color} value={color}>{color}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!projectName.trim() || busy === 'project'}
                className="cat-hover inline-flex items-center gap-1 rounded-xl bg-[var(--accent-orange-soft)] px-2.5 py-2 text-xs font-extrabold text-[var(--accent-orange-strong)] transition disabled:opacity-50"
              >
                {busy === 'project' ? <Loader2 size={13} className="animate-spin" /> : <FolderPlus size={13} aria-hidden="true" />}
                Add
              </button>
            </form>
          </section>

          {isOwner && (
            <section className="border-t border-[var(--border-peach)] pt-4" aria-label="Danger zone">
              <button
                type="button"
                disabled={busy === 'deleteteam'}
                onClick={() => {
                  if (window.confirm(`Delete "${team.name}" and all of its pounce quests? This cannot be undone.`)) {
                    void run('deleteteam', () => onDeleteTeam(team.id))
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
                Delete pounce
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
