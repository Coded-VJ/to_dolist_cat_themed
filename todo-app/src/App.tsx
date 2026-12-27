import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Loader2,
  Menu,
  Settings2,
  Users,
} from 'lucide-react'
import { api, localDate } from './api'
import { AuthScreen } from './components/AuthScreen'
import { CreateTeamModal } from './components/CreateTeamModal'
import { MoonIcon, PawIcon, RatIcon, SunIcon } from './components/CritterIcons'
import { EmptyState } from './components/EmptyState'
import { FilterBar } from './components/FilterBar'
import { ThemeToggle } from './components/ThemeToggle'
import { useDayNight } from './hooks/useDayNight'
import { ForestBackdrop } from './components/ForestBackdrop'
import { PawStick } from './components/PawStick'
import { QuestLanding } from './components/QuestLanding'
import { Sidebar } from './components/Sidebar'
import { TeamManager } from './components/TeamManager'
import { TodoForm } from './components/TodoForm'
import { TodoItem } from './components/TodoItem'
import { useTodos } from './hooks/useTodos'
import type {
  CategoryColor,
  PendingInvite,
  Priority,
  QuestDay,
  Scope,
  StatusFilter,
  Team,
  User,
} from './types'

function scopeKeyOf(scope: Scope): string {
  return scope.kind === 'personal' ? 'personal' : `team:${scope.teamId}`
}

interface TodoWorkspaceProps {
  user: User
  scope: Scope
  team: Team | null
  questDay: QuestDay
  pounceKey: number
  onCatch: () => void
  onOpenSidebar: () => void
  onManageTeam: () => void
  onRefreshMeta: () => void
  onRegisterFlush: (fn: () => Promise<void>) => void
}

function TodoWorkspace({
  user,
  scope,
  team,
  questDay,
  pounceKey,
  onCatch,
  onOpenSidebar,
  onManageTeam,
  onRefreshMeta,
  onRegisterFlush,
}: TodoWorkspaceProps) {
  const {
    todos,
    categories,
    hideCompleted,
    setHideCompleted,
    loading,
    saveError,
    flush,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    clearCompleted,
    addStep,
    toggleStep,
    deleteStep,
    addComment,
    deleteComment,
    addCategory,
    renameCategory,
    setCategoryColor,
    deleteCategory,
  } = useTodos(scope, user, onRefreshMeta)

  const [status, setStatus] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [priority, setPriority] = useState<Priority | 'all'>('all')

  useEffect(() => {
    onRegisterFlush(flush)
  }, [flush, onRegisterFlush])

  const activeCount = todos.filter((todo) => !todo.completed).length
  const completedCount = todos.length - activeCount
  const ratsCaught = todos.filter((todo) => todo.completed).length

  const effectiveCategory = categories.some((item) => item.id === category) ? category : 'all'
  const hasActiveFilters =
    status !== 'all' ||
    search.trim() !== '' ||
    effectiveCategory !== 'all' ||
    priority !== 'all' ||
    hideCompleted

  const visibleTodos = useMemo(() => {
    const query = search.trim().toLowerCase()
    return todos.filter((todo) => {
      if (hideCompleted && todo.completed) return false
      if (status === 'active' && todo.completed) return false
      if (status === 'completed' && !todo.completed) return false
      if (effectiveCategory !== 'all' && todo.category !== effectiveCategory) return false
      if (priority !== 'all' && todo.priority !== priority) return false
      if (query && !todo.text.toLowerCase().includes(query)) return false
      return true
    })
  }, [todos, status, search, effectiveCategory, priority, hideCompleted])

  function handleHideCompletedChange(value: boolean) {
    setHideCompleted(value)
    if (value && status === 'completed') setStatus('active')
  }

  function resetFilters() {
    setStatus('all')
    setSearch('')
    setCategory('all')
    setPriority('all')
    setHideCompleted(false)
  }

  const selectedProject = team && scope.kind === 'team'
    ? team.projects.find((project) => project.id === scope.projectId)
    : null
  const title = team ? team.name : 'My Quests'
  const subtitle = team
    ? selectedProject ? `${selectedProject.name} · ${team.members.length} cats` : `All pounce quests · ${team.members.length} cats`
    : 'Every quest is a tiny rat. Catch them all.'

  return (
    <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="quest-board wood relative z-10 mt-4">
      <PawStick />
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3 px-1">
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation"
            className="mt-1 rounded-xl p-2 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)] md:hidden"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div>
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[var(--accent-orange-strong)]">
              {questDay.started ? <SunIcon size={18} /> : <MoonIcon size={18} />}
              {team
                ? `Pounce ${team.role === 'owner' ? '· Host' : team.role === 'cohost' ? '· Co-host' : ''}`
                : 'Personal quest'}
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink-brown)] sm:text-[38px]">{title}</h1>
            <p className="mt-1.5 text-sm font-medium text-[var(--ink-brown-muted)]">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-3 py-2 text-xs font-extrabold text-[var(--ink-brown)] shadow-sm"
            title="Completed quests are rats caught"
          >
            <RatIcon size={18} />
            {ratsCaught} {ratsCaught === 1 ? 'rat' : 'rats'} caught
            <PawIcon size={13} className="text-[var(--accent-orange-strong)]" />
          </span>
          {team && (
            <button
              type="button"
              onClick={onManageTeam}
              className="cat-hover inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-3 py-2 text-xs font-bold text-[var(--ink-brown)] shadow-sm transition hover:border-[var(--accent-orange)]"
            >
              <Users size={14} aria-hidden="true" />
              Cats &amp; projects
              <Settings2 size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <main className="theme-card overflow-hidden">
        <h2 className="sr-only">Quest list</h2>

        {saveError && (
          <p className="flex items-center gap-2 border-b border-rose-100 bg-rose-50 px-5 py-2.5 text-xs font-medium text-rose-600 sm:px-6" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            {saveError}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--ink-brown-muted)]">
            <Loader2 size={18} className="animate-spin text-[var(--accent-orange)]" aria-hidden="true" />
            Waking the forest...
          </div>
        ) : (
          <>
            <TodoForm
              categories={categories}
              onAdd={addTodo}
              team={team}
              defaultProjectId={scope.kind === 'team' ? scope.projectId : null}
              currentUserId={user.id}
            />

            <FilterBar
              status={status}
              onStatusChange={setStatus}
              search={search}
              onSearchChange={setSearch}
              category={effectiveCategory}
              onCategoryChange={setCategory}
              priority={priority}
              onPriorityChange={setPriority}
              hideCompleted={hideCompleted}
              onHideCompletedChange={handleHideCompletedChange}
              activeCount={activeCount}
              completedCount={completedCount}
              onClearCompleted={clearCompleted}
              categories={categories}
              onAddCategory={addCategory}
              onRenameCategory={renameCategory}
              onSetCategoryColor={setCategoryColor}
              onDeleteCategory={deleteCategory}
            />

            <ul className="min-h-[140px]" aria-label="Quests" aria-live="polite">
              {visibleTodos.length === 0 ? (
                <EmptyState hasTasks={todos.length > 0} hasActiveFilters={hasActiveFilters} />
              ) : (
                visibleTodos.map((todo) => (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    categories={categories}
                    team={team}
                    currentUserId={user.id}
                    lockedProjectId={scope.kind === 'team' ? scope.projectId : null}
                    onToggle={toggleTodo}
                    onCatch={onCatch}
                    onDelete={deleteTodo}
                    onUpdate={updateTodo}
                    onAddStep={addStep}
                    onToggleStep={toggleStep}
                    onDeleteStep={deleteStep}
                    onAddComment={addComment}
                    onDeleteComment={deleteComment}
                  />
                ))
              )}
            </ul>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-peach)] bg-[var(--card-peach)]/70 px-5 py-3.5 text-xs font-medium text-[var(--ink-brown-muted)] sm:px-6">
              <span className="inline-flex items-center gap-1.5">
                <PawIcon size={14} className="text-[var(--accent-orange-strong)]" />
                {pounceKey > 0 && <span className="pounce-toast font-bold text-[var(--accent-orange-strong)]">Rat caught! +1</span>}
                {todos.length === 0
                  ? (team ? 'Pounce quests are saved for every cat.' : 'Your quests are saved to your account.')
                  : `${completedCount} of ${todos.length} quests caught`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-bold text-[var(--accent-orange-strong)] hover:underline"
                >
                  Reset filters
                </button>
              )}
            </footer>
          </>
        )}
      </main>
      </div>
    </div>
  )
}

export default function App() {
  const { isDay } = useDayNight()
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [googleEnabled, setGoogleEnabled] = useState(false)
  const [teams, setTeams] = useState<Team[]>([])
  const [invites, setInvites] = useState<PendingInvite[]>([])
  const [personalActiveCount, setPersonalActiveCount] = useState(0)
  const [scope, setScope] = useState<Scope>({ kind: 'personal' })
  const [questDay, setQuestDay] = useState<QuestDay>({ started: false, startedAt: null, startedBy: null, startedByName: null })
  const [questDayLoading, setQuestDayLoading] = useState(true)
  const [startingQuest, setStartingQuest] = useState(false)
  const [pounceKey, setPounceKey] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [createTeamOpen, setCreateTeamOpen] = useState(false)
  const [managingTeamId, setManagingTeamId] = useState<string | null>(null)
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null)
  const [metaError, setMetaError] = useState('')
  const [today, setToday] = useState(localDate)

  const scopeKey = scopeKeyOf(scope)
  const activeTeam = scope.kind === 'team' ? teams.find((team) => team.id === scope.teamId) ?? null : null
  const canStartQuest = scope.kind === 'personal' || activeTeam?.role === 'owner' || activeTeam?.role === 'cohost'

  const refreshMeta = useCallback(async () => {
    try {
      const [teamResult, inviteResult, personalResult] = await Promise.all([
        api.getTeams(),
        api.getInvites(),
        api.getState({ kind: 'personal' }),
      ])
      setTeams(teamResult.teams)
      setInvites(inviteResult.invites)
      setPersonalActiveCount(personalResult.tasks.filter((task) => !task.completed).length)
      setMetaError('')
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Could not refresh workspace.')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([api.me(), api.authConfig()])
      .then(([meResult, config]) => {
        if (cancelled) return
        setUser(meResult.user)
        setGoogleEnabled(config.googleEnabled)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (user) void refreshMeta()
  }, [user, refreshMeta])

  // Refresh the local calendar day so a new day brings back the moon and "Start quest".
  useEffect(() => {
    const check = () => setToday(localDate())
    const timer = window.setInterval(check, 30_000)
    window.addEventListener('focus', check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setQuestDayLoading(true)
    api.getQuestDay(scope, today)
      .then((result) => { if (!cancelled) setQuestDay(result) })
      .catch(() => { if (!cancelled) setQuestDay({ started: false, startedAt: null, startedBy: null, startedByName: null }) })
      .finally(() => { if (!cancelled) setQuestDayLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, scopeKey, today])

  const flushRef = useRef<(() => Promise<void>) | null>(null)
  const registerFlush = useCallback((fn: () => Promise<void>) => {
    flushRef.current = fn
  }, [])

  async function handleSignOut() {
    await flushRef.current?.()
    try {
      await api.logout()
    } catch {
      // Ignore network errors on sign out.
    }
    setUser(null)
    setTeams([])
    setInvites([])
    setScope({ kind: 'personal' })
  }

  async function handleStartQuest() {
    setStartingQuest(true)
    try {
      const result = await api.startQuestDay(scope, localDate())
      // Let the sunrise chase play briefly before revealing the quest page.
      await new Promise((resolve) => window.setTimeout(resolve, 900))
      setQuestDay(result)
      setPounceKey((value) => value + 1)
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Could not start the quest.')
    } finally {
      setStartingQuest(false)
    }
  }

  async function handleCreateTeam(name: string, emails: string) {
    const { team } = await api.createTeam(name)
    if (emails.trim()) {
      await api.inviteMembers(team.id, emails)
    }
    await refreshMeta()
    setScope({ kind: 'team', teamId: team.id, projectId: null })
  }

  async function handleRespondInvite(invite: PendingInvite, action: 'accept' | 'decline') {
    setBusyInviteId(invite.id)
    try {
      await api.respondToInvite(invite.teamId, invite.id, action)
      await refreshMeta()
      if (action === 'accept') {
        setScope({ kind: 'team', teamId: invite.teamId, projectId: null })
      }
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Could not respond to invitation.')
    } finally {
      setBusyInviteId(null)
    }
  }

  if (checking) {
    return (
      <>
        <ForestBackdrop isDay={isDay} pounceKey={0} />
        <ThemeToggle />
        <div className="relative z-10 flex min-h-screen items-center justify-center text-sm font-semibold text-[var(--ink-brown-muted)]">
          <Loader2 size={20} className="mr-2 animate-spin text-[var(--accent-orange)]" aria-hidden="true" />
          Waking the forest...
        </div>
      </>
    )
  }

  if (!user) {
    return (
      <>
        <ForestBackdrop isDay={isDay} pounceKey={0} />
        <ThemeToggle />
        <AuthScreen googleEnabled={googleEnabled} onAuthenticated={setUser} />
      </>
    )
  }

  const managingTeam = teams.find((team) => team.id === managingTeamId) ?? null
  const showLanding = questDayLoading || startingQuest || !questDay.started
  const landingTitle = activeTeam ? activeTeam.name : 'My Quests'

  return (
    <>
      <ForestBackdrop isDay={isDay} pounceKey={pounceKey} />
      <ThemeToggle />

      <div className="flex min-h-screen">
        <Sidebar
          user={user}
          scope={scope}
          teams={teams}
          invites={invites}
          personalActiveCount={personalActiveCount}
          isDay={isDay}
          busyInviteId={busyInviteId}
          onSelectScope={setScope}
          onCreateTeam={() => setCreateTeamOpen(true)}
          onManageTeam={setManagingTeamId}
          onRespondInvite={handleRespondInvite}
          onSignOut={handleSignOut}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="relative min-w-0 flex-1">
          {metaError && (
            <div className="mx-auto mt-4 max-w-3xl px-4 sm:px-6">
              <p className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                {metaError}
              </p>
            </div>
          )}

          {showLanding ? (
            !questDayLoading && (
              <QuestLanding
                title={landingTitle}
                canStart={Boolean(canStartQuest)}
                starting={startingQuest}
                onStart={() => void handleStartQuest()}
                waitingOn={activeTeam?.members.find((m) => m.role === 'owner')?.name
                  || activeTeam?.members.find((m) => m.role === 'owner')?.email
                  || activeTeam?.members.find((m) => m.role === 'cohost')?.name
                  || 'the host cat'}
              />
            )
          ) : (
            <TodoWorkspace
              key={scope.kind === 'personal' ? 'personal' : `${scope.teamId}:${scope.projectId ?? 'all'}`}
              user={user}
              scope={scope}
              team={activeTeam}
              questDay={questDay}
              pounceKey={pounceKey}
              onCatch={() => setPounceKey((value) => value + 1)}
              onOpenSidebar={() => setSidebarOpen(true)}
              onManageTeam={() => activeTeam && setManagingTeamId(activeTeam.id)}
              onRefreshMeta={refreshMeta}
              onRegisterFlush={registerFlush}
            />
          )}
        </div>
      </div>

      {createTeamOpen && (
        <CreateTeamModal onClose={() => setCreateTeamOpen(false)} onCreate={handleCreateTeam} />
      )}

      {managingTeam && (
        <TeamManager
          team={managingTeam}
          user={user}
          onClose={() => setManagingTeamId(null)}
          onInvite={async (teamId, emails) => {
            await api.inviteMembers(teamId, emails)
            await refreshMeta()
          }}
          onCreateProject={async (teamId, name, color: CategoryColor) => {
            await api.createProject(teamId, name, color)
            await refreshMeta()
          }}
          onDeleteProject={async (teamId, projectId) => {
            await api.deleteProject(teamId, projectId)
            await refreshMeta()
            setScope((prev) =>
              prev.kind === 'team' && prev.projectId === projectId
                ? { kind: 'team', teamId: prev.teamId, projectId: null }
                : prev,
            )
          }}
          onRemoveMember={async (teamId, memberId) => {
            await api.removeMember(teamId, memberId)
            await refreshMeta()
          }}
          onSetMemberRole={async (teamId, memberId, role) => {
            await api.setMemberRole(teamId, memberId, role)
            await refreshMeta()
          }}
          onDeleteTeam={async (teamId) => {
            await api.deleteTeam(teamId)
            setManagingTeamId(null)
            if (scope.kind === 'team' && scope.teamId === teamId) setScope({ kind: 'personal' })
            await refreshMeta()
          }}
        />
      )}
    </>
  )
}
