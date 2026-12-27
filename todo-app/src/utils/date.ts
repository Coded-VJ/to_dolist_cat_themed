/** Returns today's date as YYYY-MM-DD in local time. */
export function todayISO(): string {
  return offsetDaysISO(0)
}

/** Returns a date offset from today as YYYY-MM-DD in local time. */
export function offsetDaysISO(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Compares two YYYY-MM-DD strings without timezone drift. */
export function compareDates(a: string, b: string): number {
  return a.localeCompare(b)
}

export function isOverdue(dueDate: string): boolean {
  return compareDates(dueDate, todayISO()) < 0
}

export function formatDueDate(dueDate: string): { label: string; overdue: boolean } {
  const today = todayISO()
  const diff = compareDates(dueDate, today)

  if (diff === 0) return { label: 'Today', overdue: false }
  if (diff === 1) return { label: 'Tomorrow', overdue: false }
  if (diff === -1) return { label: 'Yesterday', overdue: true }

  const [year, month, day] = dueDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const label = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    ...(year !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  }).format(date)

  return { label, overdue: diff < 0 }
}

export function formatCreatedAt(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp))
}
