import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Inbox,
  Loader2,
  LogOut,
  Plus,
  Settings2,
  Users,
  X,
} from 'lucide-react'
import type { PendingInvite, Scope, Team, User } from '../types'
import { MoonIcon, OrangeCatIcon, SunIcon } from './CritterIcons'

interface SidebarProps {
  user: User
  scope: Scope
  teams: Team[]
  invites: PendingInvite[]
  personalActiveCount: number
  isDay: boolean
  busyInviteId: string | null
  onSelectScope: (scope: Scope) => void
  onCreateTeam: () => void
  onManageTeam: (teamId: string) => void
  onRespondInvite: (invite: PendingInvite, action: 'accept' | 'decline') => void
  onSignOut: () => void
  open: boolean
  onClose: () => void
}

function displayName(user: { name: string | null; email: string }) {
  return user.name || user.email.split('@')[0]
}

export function Sidebar({
  user,
  scope,
  teams,
  invites,
  personalActiveCount,
  isDay,
  busyInviteId,
  onSelectScope,
  onCreateTeam,
  onManageTeam,
  onRespondInvite,
  onSignOut,
  open,
  onClose,
}: SidebarProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  function select(scopeToSelect: Scope) {
    onSelectScope(scopeToSelect)
    onClose()
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#5b4032]/35 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`wood wood-side fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-[var(--border-peach)] bg-[var(--card-peach)]/95 backdrop-blur-sm transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Workspace navigation"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-peach)] px-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-orange-soft)]">
            <OrangeCatIcon size={34} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold tracking-tight text-[var(--ink-brown)]">My Quests</p>
            <p className="truncate text-[11px] text-[var(--ink-brown-muted)]">Personal &amp; pounce</p>
          </div>
          <span title={isDay ? 'Quest day started' : 'Waiting to start quest'}>
            {isDay ? <SunIcon size={24} /> : <MoonIcon size={24} />}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-[var(--ink-brown-muted)] hover:bg-[var(--accent-orange-soft)] md:hidden"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {invites.length > 0 && (
            <section className="mb-5" aria-label="Pending team invitations">
              <h2 className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-orange-strong)]">
                Invitations ({invites.length})
              </h2>
              <div className="space-y-2">
                {invites.map((invite) => (
                  <div key={invite.id} className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] p-2.5">
                    <p className="truncate text-xs font-semibold text-[var(--ink-brown)]">{invite.teamName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--ink-brown-muted)]">
                      From {invite.invitedByEmail}
                    </p>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyInviteId === invite.id}
                        onClick={() => onRespondInvite(invite, 'accept')}
                        className="theme-btn inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-extrabold disabled:opacity-50"
                      >
                        {busyInviteId === invite.id ? <Loader2 size={12} className="animate-spin" /> : null}
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyInviteId === invite.id}
                        onClick={() => onRespondInvite(invite, 'decline')}
                        className="rounded-xl bg-[var(--card-cream)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink-brown-muted)] ring-1 ring-[var(--border-peach)] transition hover:text-rose-600 disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Personal workspace">
            <h2 className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-brown-muted)]">
              Personal
            </h2>
            <button
              type="button"
              onClick={() => select({ kind: 'personal' })}
              aria-current={scope.kind === 'personal' ? 'page' : undefined}
              className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition ${
                scope.kind === 'personal'
                  ? 'bg-[var(--accent-orange-soft)] text-[var(--ink-brown)]'
                  : 'text-[var(--ink-brown)] hover:bg-[var(--card-cream)] hover:text-[var(--ink-brown)]'
              }`}
            >
              <Inbox size={16} aria-hidden="true" />
              <span className="flex-1 truncate">My quests</span>
              {personalActiveCount > 0 && (
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                  scope.kind === 'personal' ? 'bg-[var(--card-cream)] text-[var(--accent-orange-strong)]' : 'bg-[var(--card-cream)] text-[var(--ink-brown-muted)]'
                }`}>
                  {personalActiveCount}
                </span>
              )}
            </button>
          </section>

          <section className="mt-6" aria-label="Teams">
            <div className="mb-1.5 flex items-center justify-between px-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-brown-muted)]">Pounce</h2>
              <button
                type="button"
                onClick={onCreateTeam}
                title="Create a pounce"
                aria-label="Create a pounce"
                className="rounded-md p-1 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)] hover:text-[var(--accent-orange-strong)]"
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>

            {teams.length === 0 ? (
              <p className="px-2.5 py-2 text-xs leading-relaxed text-[var(--ink-brown-muted)]">
                No pounces yet. Create one to invite teammates and share quests.
              </p>
            ) : (
              <div className="space-y-1">
                {teams.map((team) => {
                  const isExpanded = expanded[team.id] ?? (scope.kind === 'team' && scope.teamId === team.id)
                  const isAllSelected = scope.kind === 'team' && scope.teamId === team.id && scope.projectId === null
                  return (
                    <div key={team.id}>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setExpanded((prev) => ({ ...prev, [team.id]: !isExpanded }))}
                          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${team.name}`}
                          className="rounded-md p-1 text-[var(--ink-brown-muted)] hover:text-[var(--ink-brown)]"
                        >
                          {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => select({ kind: 'team', teamId: team.id, projectId: null })}
                          aria-current={isAllSelected ? 'page' : undefined}
                          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium transition ${
                            scope.kind === 'team' && scope.teamId === team.id
                              ? 'text-[var(--accent-orange-strong)]'
                              : 'text-[var(--ink-brown)] hover:bg-[var(--card-cream)] hover:text-[var(--ink-brown)]'
                          }`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--card-cream)] text-[11px] font-bold text-[var(--ink-brown)]">
                            {team.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="flex-1 truncate">{team.name}</span>
                          <span className="text-[10px] font-semibold text-[var(--accent-orange-strong)]">
                            {team.role === 'owner' ? 'Host' : team.role === 'cohost' ? 'Co-host' : `${team.members.length}`}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { onManageTeam(team.id); onClose() }}
                          title={`Manage ${team.name}`}
                          aria-label={`Manage ${team.name}`}
                          className="rounded-xl p-1 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)] hover:text-[var(--accent-orange-strong)]"
                        >
                          <Settings2 size={14} aria-hidden="true" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="ml-5 mt-1 space-y-0.5 border-l border-[var(--border-peach)] pl-2.5">
                          <button
                            type="button"
                            onClick={() => select({ kind: 'team', teamId: team.id, projectId: null })}
                            className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                              isAllSelected
                                ? 'bg-[var(--accent-orange-soft)] text-[var(--ink-brown)]'
                                : 'text-[var(--ink-brown-muted)] hover:bg-[var(--card-cream)] hover:text-[var(--ink-brown)]'
                            }`}
                          >
                            <Users size={14} aria-hidden="true" />
                            All pounce quests
                          </button>
                          {team.projects.map((project) => {
                            const selected = scope.kind === 'team' && scope.projectId === project.id
                            return (
                              <button
                                key={project.id}
                                type="button"
                                onClick={() => select({ kind: 'team', teamId: team.id, projectId: project.id })}
                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium transition ${
                                  selected
                                    ? 'bg-[var(--accent-orange-soft)] text-[var(--ink-brown)]'
                                    : 'text-[var(--ink-brown-muted)] hover:bg-[var(--card-cream)] hover:text-[var(--ink-brown)]'
                                }`}
                              >
                                <FolderKanban size={14} aria-hidden="true" />
                                <span className="flex-1 truncate">{project.name}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        <div className="border-t border-[var(--border-peach)] px-3 py-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--card-cream)] px-2.5 py-2">
            {user.picture ? (
              <img src={user.picture} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-orange-soft)] text-xs font-bold text-[var(--accent-orange-strong)]">
                {displayName(user).slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--ink-brown)]">{displayName(user)}</p>
              <p className="truncate text-[11px] text-[var(--ink-brown-muted)]" title={user.email}>{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
