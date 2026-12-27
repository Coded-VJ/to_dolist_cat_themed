import { EyeOff, Search, X } from 'lucide-react'
import { PRIORITIES, PRIORITY_LABELS, PRIORITY_STYLES } from '../constants'
import type { CategoryColor, CategoryOption, Priority, StatusFilter } from '../types'
import { CategoryManager } from './CategoryManager'

interface FilterBarProps {
  status: StatusFilter
  onStatusChange: (status: StatusFilter) => void
  search: string
  onSearchChange: (value: string) => void
  category: string
  onCategoryChange: (value: string) => void
  priority: Priority | 'all'
  onPriorityChange: (value: Priority | 'all') => void
  hideCompleted: boolean
  onHideCompletedChange: (value: boolean) => void
  activeCount: number
  completedCount: number
  onClearCompleted: () => void
  categories: CategoryOption[]
  onAddCategory: (name: string, color: CategoryColor) => boolean
  onRenameCategory: (id: string, name: string) => boolean
  onSetCategoryColor: (id: string, color: CategoryColor) => void
  onDeleteCategory: (id: string) => boolean
}

const STATUS_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Hunting' },
  { value: 'completed', label: 'Caught' },
]

export function FilterBar({
  status,
  onStatusChange,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  priority,
  onPriorityChange,
  hideCompleted,
  onHideCompletedChange,
  activeCount,
  completedCount,
  onClearCompleted,
  categories,
  onAddCategory,
  onRenameCategory,
  onSetCategoryColor,
  onDeleteCategory,
}: FilterBarProps) {
  const categoryExists = categories.some((item) => item.id === category)

  return (
    <div className="border-b border-[var(--border-peach)] bg-[var(--card-peach)]/60">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
        <div
          className="inline-flex rounded-2xl bg-[var(--accent-orange-soft)]/70 p-1"
          role="group"
          aria-label="Filter by status"
        >
          {STATUS_OPTIONS.map((option) => {
            const isActive = status === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onStatusChange(option.value)}
                disabled={hideCompleted && option.value === 'completed'}
                aria-pressed={isActive}
                title={hideCompleted && option.value === 'completed' ? 'Turn off Hide caught to view caught rats' : undefined}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-orange)] ${
                  isActive
                    ? 'bg-[var(--card-cream)] text-[var(--accent-orange-strong)] shadow-sm'
                    : 'text-[var(--ink-brown-muted)] hover:text-[var(--ink-brown)] disabled:cursor-not-allowed disabled:opacity-40'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold text-[var(--ink-brown-muted)]">
          <span className="tabular-nums" aria-live="polite">
            {activeCount} {activeCount === 1 ? 'rat' : 'rats'} left
          </span>
          <button
            type="button"
            onClick={onClearCompleted}
            disabled={completedCount === 0}
            className="font-bold text-[var(--ink-brown-muted)] transition hover:text-rose-600 disabled:cursor-default disabled:opacity-40"
          >
            Clear caught
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border-peach)] px-5 py-3 sm:px-6">
        <div className="relative min-w-[170px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-brown-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="todo-search" className="sr-only">
            Search tasks
          </label>
          <input
            id="todo-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search quests..."
            className="field py-2 pl-9 pr-9 text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-brown-muted)] hover:text-[var(--ink-brown)]"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-brown-muted)]">
          <span>Category</span>
          <select
            aria-label="Filter by category"
            value={categoryExists ? category : 'all'}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="rounded-lg border border-[var(--border-peach)] bg-[var(--card-cream)] px-2.5 py-2 text-xs font-medium text-[var(--ink-brown)] outline-none focus:border-[var(--accent-orange)]"
          >
            <option value="all">All</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-brown-muted)]">
          <span>Priority</span>
          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(event) => onPriorityChange(event.target.value as Priority | 'all')}
            className={`rounded-lg px-2.5 py-2 text-xs font-medium outline-none ring-1 ring-inset ${
              priority === 'all'
                ? 'border border-[var(--border-peach)] bg-[var(--card-cream)] text-[var(--ink-brown)] ring-0'
                : PRIORITY_STYLES[priority]
            }`}
          >
            <option value="all" className="bg-[var(--card-cream)] text-[var(--ink-brown)]">All</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value} className="bg-[var(--card-cream)] text-[var(--ink-brown)]">
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </label>

        <label className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ink-brown)] transition hover:bg-white">
          <input
            type="checkbox"
            checked={hideCompleted}
            onChange={(event) => onHideCompletedChange(event.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer rounded border-[var(--border-peach)] accent-[var(--accent-orange-strong)]"
          />
          <EyeOff size={13} aria-hidden="true" />
          Hide caught
        </label>

        <CategoryManager
          categories={categories}
          onAdd={onAddCategory}
          onRename={onRenameCategory}
          onSetColor={onSetCategoryColor}
          onDelete={onDeleteCategory}
        />
      </div>
    </div>
  )
}
