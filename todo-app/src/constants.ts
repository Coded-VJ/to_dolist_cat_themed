import type { CategoryColor, CategoryOption, Priority } from './types'

export const DEFAULT_CATEGORIES: readonly CategoryOption[] = [
  { id: 'Work', name: 'Work', color: 'indigo' },
  { id: 'Personal', name: 'Personal', color: 'violet' },
  { id: 'Shopping', name: 'Shopping', color: 'amber' },
  { id: 'Health', name: 'Health', color: 'emerald' },
  { id: 'Other', name: 'Other', color: 'slate' },
]

export const CATEGORY_COLORS: readonly CategoryColor[] = [
  'indigo',
  'violet',
  'amber',
  'emerald',
  'rose',
  'sky',
  'slate',
]

export const CATEGORY_COLOR_STYLES: Record<CategoryColor, string> = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export const CATEGORY_COLOR_DOTS: Record<CategoryColor, string> = {
  indigo: 'bg-indigo-500',
  violet: 'bg-violet-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  slate: 'bg-slate-400',
}

export const PROGRESS_BAR_COLORS: Record<CategoryColor, string> = {
  indigo: 'bg-indigo-500',
  violet: 'bg-violet-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  slate: 'bg-slate-400',
}

export const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high']

export const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'bg-slate-100 text-slate-600 ring-slate-200',
  medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  high: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}
