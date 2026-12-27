import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, FolderKanban, Plus, UserRound, X } from 'lucide-react'
import {
  CATEGORY_COLOR_STYLES,
  PRIORITIES,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
} from '../constants'
import type { CategoryOption, Priority, Team, TodoDraft } from '../types'
import { offsetDaysISO } from '../utils/date'

interface TodoFormProps {
  categories: CategoryOption[]
  onAdd: (draft: TodoDraft) => void
  team?: Team | null
  defaultProjectId?: string | null
  currentUserId?: string
}

const DEADLINE_PRESETS: readonly { label: string; days: number }[] = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'Next week', days: 7 },
]

export function TodoForm({
  categories,
  onAdd,
  team = null,
  defaultProjectId = null,
  currentUserId = '',
}: TodoFormProps) {
  const [text, setText] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [category, setCategory] = useState<string>(categories[0]?.id ?? 'Other')
  const [dueDate, setDueDate] = useState('')
  const [projectId, setProjectId] = useState<string | null>(defaultProjectId ?? team?.projects[0]?.id ?? null)
  const [assigneeId, setAssigneeId] = useState<string>(currentUserId)

  useEffect(() => {
    setProjectId(defaultProjectId ?? team?.projects[0]?.id ?? null)
  }, [defaultProjectId, team])

  useEffect(() => {
    if (team && currentUserId && !team.members.some((member) => member.userId === assigneeId)) {
      setAssigneeId(currentUserId)
    }
  }, [team, currentUserId, assigneeId])

  const selectedCategory = categories.find((item) => item.id === category)
  const selectedProject = team?.projects.find((project) => project.id === projectId)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return

    onAdd({
      text: trimmed,
      priority,
      category: categories.some((item) => item.id === category) ? category : (categories[0]?.id ?? 'Other'),
      dueDate: dueDate || null,
      projectId: team ? (selectedProject?.id ?? null) : null,
      assigneeId: team ? assigneeId || currentUserId : null,
    })

    setText('')
    setDueDate('')
  }

  return (
    <form onSubmit={handleSubmit} className="border-b border-[var(--border-peach)] bg-gradient-to-b from-[var(--card-peach)]/70 to-[var(--card-cream)] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="new-todo" className="sr-only">
          New quest
        </label>
        <input
          id="new-todo"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={team ? `Add a quest for ${team.name}...` : 'Spot a tiny rat to chase...'}
          maxLength={200}
          className="field flex-1 py-3 pl-4 text-base"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="theme-btn cat-hover inline-flex min-h-[46px] items-center justify-center gap-2 px-5 text-sm font-extrabold disabled:cursor-not-allowed"
        >
          <Plus size={18} strokeWidth={2.4} aria-hidden="true" />
          Add quest
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-brown-muted)]">
          <span>Priority</span>
          <select
            aria-label="Task priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            className={`rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none ring-1 ring-inset transition focus:ring-2 focus:ring-[var(--accent-orange)] ${PRIORITY_STYLES[priority]}`}
          >
            {PRIORITIES.map((value) => (
              <option key={value} value={value} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-brown-muted)]">
          <span>Category</span>
          <select
            aria-label="Task category"
            value={selectedCategory ? category : ''}
            onChange={(event) => setCategory(event.target.value)}
            className={`rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none ring-1 ring-inset transition focus:ring-2 focus:ring-[var(--accent-orange)] ${
              selectedCategory ? CATEGORY_COLOR_STYLES[selectedCategory.color] : 'bg-[var(--card-cream)] text-[var(--ink-brown)] ring-[var(--border-peach)]'
            }`}
          >
            {categories.map((item) => (
              <option key={item.id} value={item.id} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                {item.name}
              </option>
            ))}
          </select>
        </label>

        {team && (
          <>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-brown-muted)]">
              <FolderKanban size={13} aria-hidden="true" />
              <span>Project</span>
              {defaultProjectId ? (
                <span className="chip bg-[var(--accent-orange-soft)] text-[var(--ink-brown)] ring-[var(--border-peach)]">
                  {selectedProject?.name ?? 'General'}
                </span>
              ) : (
                <select
                  aria-label="Task project"
                  value={selectedProject?.id ?? ''}
                  onChange={(event) => setProjectId(event.target.value || null)}
                  className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
                >
                  {team.projects.map((project) => (
                    <option key={project.id} value={project.id} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                      {project.name}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-brown-muted)]">
              <UserRound size={13} aria-hidden="true" />
              <span>Assigned to</span>
              {team.role === 'owner' || team.role === 'cohost' ? (
                <select
                  aria-label="Task assignee"
                  value={assigneeId || currentUserId}
                  onChange={(event) => setAssigneeId(event.target.value)}
                  className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
                >
                  {team.members.map((member) => (
                    <option key={member.userId} value={member.userId} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                      {member.name || member.email}{member.userId === currentUserId ? ' (you)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="chip bg-[var(--accent-orange-soft)] text-[var(--ink-brown)] ring-[var(--border-peach)]">Me</span>
              )}
            </label>
          </>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-brown-muted)]">
            <CalendarDays size={13} aria-hidden="true" />
            Deadline
          </span>
          {DEADLINE_PRESETS.map((preset) => {
            const value = offsetDaysISO(preset.days)
            const isSelected = dueDate === value
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setDueDate(isSelected ? '' : value)}
                aria-pressed={isSelected}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                  isSelected
                    ? 'theme-btn'
                    : 'bg-[var(--card-peach)] text-[var(--ink-brown)] hover:bg-[var(--accent-orange-soft)]'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
          <input
            type="date"
            aria-label="Custom deadline"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className="rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none transition focus:border-[var(--accent-orange)] focus:ring-2 focus:ring-[var(--accent-orange-soft)]"
          />
          {dueDate && (
            <button
              type="button"
              onClick={() => setDueDate('')}
              aria-label="Clear deadline"
              title="Clear deadline"
              className="rounded-xl p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-[var(--accent-orange-soft)]"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
