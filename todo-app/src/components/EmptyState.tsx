import { SearchX } from 'lucide-react'
import { OrangeCatIcon, RatIcon } from './CritterIcons'

interface EmptyStateProps {
  hasTasks: boolean
  hasActiveFilters: boolean
}

export function EmptyState({ hasTasks, hasActiveFilters }: EmptyStateProps) {
  let title = 'No rats in the clearing'
  let message = 'Add your first quest above and give the cat something to chase.'
  let illustration = <RatIcon size={36} />

  if (hasActiveFilters) {
    title = 'No matching quests'
    message = 'Try a different search or reset your filters.'
    illustration = <SearchX size={28} />
  } else if (hasTasks) {
    title = 'Every rat caught!'
    message = 'The orange cat is taking a nap.'
    illustration = <OrangeCatIcon size={48} />
  }

  return (
    <li className="flex flex-col items-center px-6 py-14 text-center" role="status">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--card-peach)] text-[var(--accent-orange-strong)]">
        {illustration}
      </div>
      <h2 className="text-base font-extrabold text-[var(--ink-brown)]">{title}</h2>
      <p className="mt-1 text-sm text-[var(--ink-brown-muted)]">{message}</p>
    </li>
  )
}
