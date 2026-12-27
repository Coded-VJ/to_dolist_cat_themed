import { useState, type FormEvent } from 'react'
import {
  Calendar,
  Check,
  ChevronDown,
  Eye,
  FolderKanban,
  MessageSquare,
  Pencil,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import {
  CATEGORY_COLOR_STYLES,
  PRIORITIES,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  PROGRESS_BAR_COLORS,
} from '../constants'
import { getTodoProgress } from '../hooks/useTodos'
import type { CategoryColor, CategoryOption, Priority, Team, Todo, TodoDraft } from '../types'
import { formatCreatedAt, formatDueDate } from '../utils/date'
import { PawIcon, RatIcon } from './CritterIcons'
import { TodoDetails } from './TodoDetails'

type EditDraft = Omit<TodoDraft, 'dueDate'> & { dueDate: string }

interface TodoItemProps {
  todo: Todo
  categories: CategoryOption[]
  team?: Team | null
  currentUserId?: string
  lockedProjectId?: string | null
  onToggle: (id: string) => void
  onCatch?: () => void
  onDelete: (id: string) => void
  onUpdate: (id: string, draft: TodoDraft) => void
  onAddStep: (todoId: string, text: string) => void
  onToggleStep: (todoId: string, stepId: string) => void
  onDeleteStep: (todoId: string, stepId: string) => void
  onAddComment: (todoId: string, text: string, progress: number | null) => void
  onDeleteComment: (todoId: string, commentId: string) => void
}

export function TodoItem({
  todo,
  categories,
  team = null,
  currentUserId = '',
  lockedProjectId = null,
  onToggle,
  onCatch,
  onDelete,
  onUpdate,
  onAddStep,
  onToggleStep,
  onDeleteStep,
  onAddComment,
  onDeleteComment,
}: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [draft, setDraft] = useState<EditDraft>({
    text: todo.text,
    priority: todo.priority,
    category: todo.category,
    dueDate: todo.dueDate ?? '',
    projectId: todo.projectId,
    assigneeId: todo.assigneeId,
  })

  const category = categories.find((item) => item.id === todo.category)
  const categoryName = category?.name ?? todo.category
  const categoryColor: CategoryColor = category?.color ?? 'slate'
  const progress = getTodoProgress(todo)
  const readOnly = !todo.canEdit
  const project = team?.projects.find((item) => item.id === todo.projectId)
  const assignee = team?.members.find((member) => member.userId === todo.assigneeId)
  const assigneeName = assignee?.name || assignee?.email || 'Unassigned'

  function startEditing() {
    setDraft({
      text: todo.text,
      priority: todo.priority,
      category: categories.some((item) => item.id === todo.category) ? todo.category : (categories[0]?.id ?? 'Other'),
      dueDate: todo.dueDate ?? '',
      projectId: todo.projectId ?? team?.projects[0]?.id ?? null,
      assigneeId: todo.assigneeId ?? currentUserId,
    })
    setIsEditing(true)
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.text.trim()) return
    onUpdate(todo.id, {
      text: draft.text,
      priority: draft.priority,
      category: draft.category,
      dueDate: draft.dueDate || null,
      projectId: team ? (lockedProjectId ?? draft.projectId) : null,
      assigneeId: team ? draft.assigneeId : null,
    })
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <li className="animate-fade-in border-b border-[var(--border-peach)] bg-[var(--card-peach)]/70 p-4 sm:p-5">
        <form onSubmit={handleSave}>
          <label htmlFor={`edit-${todo.id}`} className="sr-only">
            Edit task
          </label>
          <input
            id={`edit-${todo.id}`}
            type="text"
            autoFocus
            value={draft.text}
            onChange={(event) => setDraft((prev) => ({ ...prev, text: event.target.value }))}
            maxLength={200}
            className="field"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Priority"
              value={draft.priority}
              onChange={(event) => setDraft((prev) => ({ ...prev, priority: event.target.value as Priority }))}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none ring-1 ring-inset ${PRIORITY_STYLES[draft.priority]}`}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                  {PRIORITY_LABELS[value]}
                </option>
              ))}
            </select>

            <select
              aria-label="Category"
              value={draft.category}
              onChange={(event) => setDraft((prev) => ({ ...prev, category: event.target.value }))}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none ring-1 ring-inset ${CATEGORY_COLOR_STYLES[categories.find((item) => item.id === draft.category)?.color ?? 'slate']}`}
            >
              {categories.map((item) => (
                <option key={item.id} value={item.id} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                  {item.name}
                </option>
              ))}
            </select>

            {team && (
              <>
                {lockedProjectId ? (
                  <span className="chip bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]">
                    {team.projects.find((item) => item.id === lockedProjectId)?.name ?? 'General'}
                  </span>
                ) : (
                  <select
                    aria-label="Project"
                    value={draft.projectId ?? ''}
                    onChange={(event) => setDraft((prev) => ({ ...prev, projectId: event.target.value || null }))}
                    className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
                  >
                    {team.projects.map((item) => (
                      <option key={item.id} value={item.id} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                        {item.name}
                      </option>
                    ))}
                  </select>
                )}
                {team.role === 'owner' || team.role === 'cohost' ? (
                  <select
                    aria-label="Assignee"
                    value={draft.assigneeId ?? currentUserId}
                    onChange={(event) => setDraft((prev) => ({ ...prev, assigneeId: event.target.value }))}
                    className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
                  >
                    {team.members.map((member) => (
                      <option key={member.userId} value={member.userId} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                        {member.name || member.email}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="chip bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]">Assigned to me</span>
                )}
              </>
            )}

            <input
              type="date"
              aria-label="Deadline"
              value={draft.dueDate}
              onChange={(event) => setDraft((prev) => ({ ...prev, dueDate: event.target.value }))}
              className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
            />

            <div className="ml-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--ink-brown-muted)] transition hover:bg-[var(--card-cream)]"
              >
                <X size={14} aria-hidden="true" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={!draft.text.trim()}
                className="theme-btn inline-flex items-center gap-1 px-3 py-1.5 text-xs font-extrabold disabled:opacity-50"
              >
                <Check size={14} aria-hidden="true" />
                Save
              </button>
            </div>
          </div>
        </form>
      </li>
    )
  }

  const due = todo.dueDate ? formatDueDate(todo.dueDate) : null
  const dueStyle = due
    ? todo.completed
      ? 'bg-[var(--card-peach)] text-[var(--ink-brown-muted)] ring-[var(--border-peach)]'
      : due.overdue
        ? 'bg-rose-50 text-rose-600 ring-rose-200'
        : due.label === 'Today'
          ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]'
          : 'bg-[var(--card-peach)] text-[var(--ink-brown)] ring-[var(--border-peach)]'
    : ''
  return (
    <li className="group animate-fade-in border-b border-[var(--border-peach)]/60 bg-[var(--card-cream)]/90 transition hover:bg-[var(--card-peach)]/70 last:border-b-0">
      <div className="flex items-start gap-3.5 px-5 py-4 sm:px-6">
        <input
          type="checkbox"
          checked={todo.completed}
          disabled={readOnly}
          onChange={() => {
            if (!todo.completed) onCatch?.()
            onToggle(todo.id)
          }}
          aria-label={`Mark "${todo.text}" as ${todo.completed ? 'incomplete' : 'complete'}`}
          className="mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-[var(--border-peach)] bg-[var(--card-cream)] accent-[var(--accent-orange-strong)] transition focus:ring-4 focus:ring-[var(--accent-orange-soft)] disabled:cursor-default disabled:opacity-60"
        />

        <div className="min-w-0 flex-1">
          <p className={`flex items-start gap-2 break-words text-[15px] font-semibold transition ${todo.completed ? 'text-[var(--ink-brown-muted)] line-through decoration-[var(--border-peach)]' : 'text-[var(--ink-brown)]'}`}>
            <RatIcon size={20} className={`mt-0.5 shrink-0 transition ${todo.completed ? 'opacity-40' : ''}`} />
            <span>{todo.text}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {todo.completed && (
              <span className="chip bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]">
                <PawIcon size={11} />
                Rat caught
              </span>
            )}
            <span className={`chip ${CATEGORY_COLOR_STYLES[categoryColor]} ${todo.completed ? 'opacity-60' : ''}`}>
              {categoryName}
            </span>
            <span className={`chip ${PRIORITY_STYLES[todo.priority]} ${todo.completed ? 'opacity-60' : ''}`}>
              {PRIORITY_LABELS[todo.priority]}
            </span>
            {due && (
              <span className={`chip ${dueStyle}`}>
                <Calendar size={11} strokeWidth={2} aria-hidden="true" />
                {due.label}
              </span>
            )}
            {team && project && (
              <span className="chip bg-[var(--card-peach)] text-[var(--ink-brown)] ring-[var(--border-peach)]">
                <FolderKanban size={11} aria-hidden="true" />
                {project.name}
              </span>
            )}
            {team && (
              <span
                className={`chip ${todo.assigneeId === currentUserId ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]' : 'bg-[var(--card-peach)] text-[var(--ink-brown)] ring-[var(--border-peach)]'}`}
                title={`Assigned to ${assigneeName}`}
              >
                <UserRound size={11} aria-hidden="true" />
                {assigneeName}
              </span>
            )}
            {readOnly && (
              <span className="chip bg-amber-50 text-amber-700 ring-amber-200" title="Assigned to another team member">
                <Eye size={11} aria-hidden="true" />
                View only
              </span>
            )}
            <span className="ml-1 text-[11px] text-[var(--ink-brown-muted)]">
              Added {formatCreatedAt(todo.createdAt)}
              {team && todo.creatorName ? ` by ${todo.creatorName}` : ''}
            </span>
          </div>

          {progress !== null && (
            <div className="mt-2.5 flex max-w-sm items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--accent-orange-soft)]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${PROGRESS_BAR_COLORS[categoryColor]}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-[11px] font-extrabold tabular-nums text-[var(--ink-brown-muted)]">{progress}%</span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => setIsExpanded((value) => !value)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} details and progress for "${todo.text}"`}
            title="Breakdown & progress comments"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)] hover:text-[var(--accent-orange-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-orange)]"
          >
            <MessageSquare size={15} aria-hidden="true" />
            {(todo.comments.length > 0 || todo.steps.length > 0) && (
              <span className="tabular-nums">{todo.comments.length + todo.steps.length}</span>
            )}
            <ChevronDown
              size={13}
              className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={startEditing}
                aria-label={`Edit "${todo.text}"`}
                title="Edit task"
                className="rounded-lg p-2 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)] hover:text-[var(--accent-orange-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-orange)]"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(todo.id)}
                aria-label={`Delete "${todo.text}"`}
                title="Delete task"
                className="rounded-xl p-2 text-[var(--ink-brown-muted)] transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-orange)]"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {isExpanded && (
        <TodoDetails
          todo={todo}
          categoryColor={categoryColor}
          readOnly={readOnly}
          onAddStep={(text) => onAddStep(todo.id, text)}
          onToggleStep={(stepId) => onToggleStep(todo.id, stepId)}
          onDeleteStep={(stepId) => onDeleteStep(todo.id, stepId)}
          onAddComment={(text, progressValue) => onAddComment(todo.id, text, progressValue)}
          onDeleteComment={(commentId) => onDeleteComment(todo.id, commentId)}
        />
      )}
    </li>
  )
}
