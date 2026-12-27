export interface User {
  id: string
  email: string
  name: string | null
  picture: string | null
}

export type Priority = 'low' | 'medium' | 'high'

export type StatusFilter = 'all' | 'active' | 'completed'

export type CategoryColor =
  | 'indigo'
  | 'violet'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'sky'
  | 'slate'

export interface CategoryOption {
  id: string
  name: string
  color: CategoryColor
}

export interface TeamMember {
  userId: string
  email: string
  name: string | null
  picture: string | null
  role: 'owner' | 'cohost' | 'member'
  joinedAt: number
}

export interface QuestDay {
  started: boolean
  startedAt: number | null
  startedBy: string | null
  startedByName: string | null
}

export interface TeamProject {
  id: string
  teamId: string
  name: string
  color: CategoryColor
  createdAt: number
}

export interface TeamInvite {
  id: string
  teamId: string
  email: string
  status?: string
  createdAt: number
  invitedByEmail?: string
}

export interface PendingInvite extends TeamInvite {
  teamName: string
}

export interface Team {
  id: string
  name: string
  ownerId: string
  role: 'owner' | 'cohost' | 'member'
  createdAt: number
  members: TeamMember[]
  projects: TeamProject[]
  pendingInvites: TeamInvite[]
}

export type Scope =
  | { kind: 'personal' }
  | { kind: 'team'; teamId: string; projectId: string | null }

export interface TodoStep {
  id: string
  text: string
  done: boolean
}

export interface ProgressComment {
  id: string
  text: string
  /** Optional progress percentage (0-100) logged with this comment. */
  progress: number | null
  createdAt: number
}

export interface Todo {
  id: string
  text: string
  completed: boolean
  priority: Priority
  category: string
  /** ISO calendar date (YYYY-MM-DD), or null when no deadline is set. */
  dueDate: string | null
  createdAt: number
  steps: TodoStep[]
  comments: ProgressComment[]
  scope: 'personal' | 'team'
  teamId: string | null
  projectId: string | null
  assigneeId: string | null
  creatorName: string | null
  canEdit: boolean
}

export type TodoDraft = Pick<Todo, 'text' | 'priority' | 'category' | 'dueDate'> & {
  projectId?: string | null
  assigneeId?: string | null
}

export type TodoUpdate = Partial<TodoDraft> & { completed?: boolean }
