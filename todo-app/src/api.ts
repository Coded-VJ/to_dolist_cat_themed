import type {
  CategoryColor,
  CategoryOption,
  PendingInvite,
  QuestDay,
  Scope,
  Team,
  TeamInvite,
  TeamProject,
  Todo,
  User,
} from './types'

export interface AppState {
  scope: 'personal' | 'team'
  teamId: string | null
  categories: CategoryOption[]
  tasks: Todo[]
  hideCompleted: boolean
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
  } catch {
    throw new Error('Cannot reach the server. Check that the API is running.')
  }

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : `Request failed (${response.status})`)
  }
  return body as T
}

export const api = {
  authConfig: () => request<{ googleEnabled: boolean }>('/api/auth/config'),

  me: () => request<{ user: User | null }>('/api/auth/me'),

  register: (email: string, password: string) =>
    request<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),

  getState: (scope: Scope) => {
    const params = new URLSearchParams()
    if (scope.kind === 'team') {
      params.set('scope', 'team')
      params.set('teamId', scope.teamId)
      if (scope.projectId) params.set('projectId', scope.projectId)
    }
    const query = params.toString()
    return request<AppState>(`/api/state${query ? `?${query}` : ''}`)
  },

  saveState: (state: AppState & { projectId?: string | null }) =>
    request<{ ok: true }>('/api/state', {
      method: 'PUT',
      body: JSON.stringify(state),
    }),

  getTeams: () => request<{ teams: Team[] }>('/api/teams'),

  createTeam: (name: string) =>
    request<{ team: Team }>('/api/teams', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  deleteTeam: (teamId: string) =>
    request<{ ok: true }>(`/api/teams/${encodeURIComponent(teamId)}`, { method: 'DELETE' }),

  getInvites: () => request<{ invites: PendingInvite[] }>('/api/invites'),

  inviteMembers: (teamId: string, emails: string) =>
    request<{ created: number; pendingInvites: TeamInvite[] }>(
      `/api/teams/${encodeURIComponent(teamId)}/invites`,
      { method: 'POST', body: JSON.stringify({ emails }) },
    ),

  respondToInvite: (teamId: string, inviteId: string, action: 'accept' | 'decline') =>
    request<{ ok: true }>(
      `/api/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}/${action}`,
      { method: 'POST' },
    ),

  createProject: (teamId: string, name: string, color: CategoryColor) =>
    request<{ project: TeamProject }>(`/api/teams/${encodeURIComponent(teamId)}/projects`, {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    }),

  deleteProject: (teamId: string, projectId: string) =>
    request<{ ok: true }>(
      `/api/teams/${encodeURIComponent(teamId)}/projects/${encodeURIComponent(projectId)}`,
      { method: 'DELETE' },
    ),

  removeMember: (teamId: string, memberId: string) =>
    request<{ ok: true }>(
      `/api/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' },
    ),

  setMemberRole: (teamId: string, memberId: string, role: 'cohost' | 'member') =>
    request<{ ok: true }>(
      `/api/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(memberId)}/role`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
    ),

  getQuestDay: (scope: Scope, date: string) => {
    const params = new URLSearchParams({ date })
    if (scope.kind === 'team') {
      params.set('scope', 'team')
      params.set('teamId', scope.teamId)
    }
    return request<QuestDay>(`/api/quest-day?${params}`)
  },

  startQuestDay: (scope: Scope, date: string) =>
    request<QuestDay>('/api/quest-day/start', {
      method: 'POST',
      body: JSON.stringify({
        scope: scope.kind,
        teamId: scope.kind === 'team' ? scope.teamId : null,
        date,
      }),
    }),
}

export function localDate(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}
