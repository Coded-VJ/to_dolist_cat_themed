import { useState, type FormEvent } from 'react'
import { CheckSquare2, MessageSquarePlus, Plus, Trash2 } from 'lucide-react'
import { PROGRESS_BAR_COLORS } from '../constants'
import type { CategoryColor, Todo } from '../types'
import { formatCreatedAt } from '../utils/date'
import { getTodoProgress } from '../hooks/useTodos'

interface TodoDetailsProps {
  todo: Todo
  categoryColor: CategoryColor
  readOnly?: boolean
  onAddStep: (text: string) => void
  onToggleStep: (stepId: string) => void
  onDeleteStep: (stepId: string) => void
  onAddComment: (text: string, progress: number | null) => void
  onDeleteComment: (commentId: string) => void
}

export function TodoDetails({
  todo,
  categoryColor,
  readOnly = false,
  onAddStep,
  onToggleStep,
  onDeleteStep,
  onAddComment,
  onDeleteComment,
}: TodoDetailsProps) {
  const [stepText, setStepText] = useState('')
  const [commentText, setCommentText] = useState('')
  const [progressInput, setProgressInput] = useState('')

  const progress = getTodoProgress(todo)
  const barColor = PROGRESS_BAR_COLORS[categoryColor]

  function handleAddStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!stepText.trim()) return
    onAddStep(stepText)
    setStepText('')
  }

  function handleAddComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = progressInput.trim() === '' ? null : Number(progressInput)
    if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0 || parsed > 100)) return
    if (!commentText.trim() && parsed === null) return
    onAddComment(commentText, parsed === null ? null : Math.round(parsed))
    setCommentText('')
    setProgressInput('')
  }

  return (
    <div className="border-t border-[var(--border-peach)] bg-[var(--card-peach)]/50 px-5 py-4 sm:px-6">
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--ink-brown-muted)]">
            {todo.steps.length > 0 ? 'Progress from breakdown' : 'Latest logged progress'}
          </span>
          <span className="tabular-nums text-[var(--ink-brown)]">
            {progress === null ? 'Not started' : `${progress}% done`}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--accent-orange-soft)]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${progress ?? 0}%` }}
          />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section aria-label="Task breakdown">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ink-brown-muted)]">
            <CheckSquare2 size={14} aria-hidden="true" />
            Breakdown ({todo.steps.filter((step) => step.done).length}/{todo.steps.length})
          </h3>

          {todo.steps.length > 0 && (
            <ul className="mb-2.5 space-y-1.5">
              {todo.steps.map((step) => (
                <li key={step.id} className="group flex items-center gap-2 rounded-lg bg-[var(--card-cream)] px-2.5 py-1.5 ring-1 ring-[var(--border-peach)]">
                  <input
                    type="checkbox"
                    checked={step.done}
                    disabled={readOnly}
                    onChange={() => onToggleStep(step.id)}
                    aria-label={`Mark part "${step.text}" as ${step.done ? 'incomplete' : 'done'}`}
                    className="h-4 w-4 shrink-0 rounded border-[var(--border-peach)] accent-[var(--accent-orange-strong)] disabled:cursor-default"
                  />
                  <span className={`flex-1 break-words text-sm ${step.done ? 'text-[var(--ink-brown-muted)] line-through' : 'text-[var(--ink-brown)]'}`}>
                    {step.text}
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => onDeleteStep(step.id)}
                      aria-label={`Remove part "${step.text}"`}
                      className="rounded p-1 text-[var(--ink-brown-muted)]/60 opacity-0 transition hover:text-rose-500 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {!readOnly && (
          <form onSubmit={handleAddStep} className="flex gap-1.5">
            <label htmlFor={`step-${todo.id}`} className="sr-only">
              Add a part to this task
            </label>
            <input
              id={`step-${todo.id}`}
              type="text"
              value={stepText}
              onChange={(event) => setStepText(event.target.value)}
              placeholder="Add a part, e.g. Draft outline"
              maxLength={160}
              className="field py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!stepText.trim()}
              className="cat-hover inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--card-cream)] px-2.5 text-xs font-extrabold text-[var(--accent-orange-strong)] ring-1 ring-[var(--border-peach)] transition disabled:opacity-50"
            >
              <Plus size={14} aria-hidden="true" />
              Part
            </button>
          </form>
          )}
        </section>

        <section aria-label="Progress comments">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ink-brown-muted)]">
            <MessageSquarePlus size={14} aria-hidden="true" />
            Progress log ({todo.comments.length})
          </h3>

          {todo.comments.length > 0 && (
            <ul className="mb-2.5 max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
              {todo.comments.map((comment) => (
                <li key={comment.id} className="group rounded-xl bg-[var(--card-cream)] px-2.5 py-2 ring-1 ring-[var(--border-peach)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {comment.progress !== null && (
                        <span className="chip bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)] ring-[var(--border-peach)]">
                          {comment.progress}% done
                        </span>
                      )}
                      <span className="text-[11px] text-[var(--ink-brown-muted)]">{formatCreatedAt(comment.createdAt)}</span>
                    </div>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment.id)}
                        aria-label="Delete progress comment"
                        className="rounded p-1 text-[var(--ink-brown-muted)]/60 opacity-0 transition hover:text-rose-500 group-hover:opacity-100 group-focus-within:opacity-100"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {comment.text && (
                    <p className="mt-1 break-words text-xs text-[var(--ink-brown)]">{comment.text}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {!readOnly && (
          <form onSubmit={handleAddComment} className="flex flex-col gap-1.5">
            <label htmlFor={`comment-${todo.id}`} className="sr-only">
              Write a progress update
            </label>
            <input
              id={`comment-${todo.id}`}
              type="text"
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="What have you done so far?"
              maxLength={300}
              className="field py-2 text-xs"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center gap-1 text-xs text-[var(--ink-brown-muted)]">
                <span>% done</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={progressInput}
                  onChange={(event) => setProgressInput(event.target.value)}
                  placeholder="—"
                  aria-label="Progress percentage"
                  className="w-16 rounded-xl border border-[var(--border-peach)] bg-[var(--card-cream)] px-2 py-1.5 text-xs font-bold text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
                />
              </label>
              {[25, 50, 75, 100].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setProgressInput(String(value))}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    progressInput === String(value)
                      ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-strong)]'
                      : 'bg-[var(--card-cream)] text-[var(--ink-brown-muted)] ring-1 ring-[var(--border-peach)] hover:text-[var(--accent-orange-strong)]'
                  }`}
                >
                  {value}%
                </button>
              ))}
              <button
                type="submit"
                disabled={!commentText.trim() && !progressInput.trim()}
                className="theme-btn ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold disabled:opacity-50"
              >
                Log update
              </button>
            </div>
          </form>
          )}
        </section>
      </div>
    </div>
  )
}
