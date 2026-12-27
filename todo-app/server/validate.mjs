const COLORS = new Set(['indigo', 'violet', 'amber', 'emerald', 'rose', 'sky', 'slate'])
const PRIORITIES = new Set(['low', 'medium', 'high'])

export function cleanString(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export function cleanId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 120 ? value : null
}

function cleanDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

function cleanTimestamp(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : Date.now()
}

export function validateState(body, scope = 'personal') {
  if (!body || typeof body !== 'object') throw new Error('Invalid state payload')
  if (!Array.isArray(body.categories) || !Array.isArray(body.tasks)) {
    throw new Error('Invalid state payload')
  }
  if (body.tasks.length > 2000 || body.categories.length > 100) {
    throw new Error('State exceeds allowed size')
  }

  const seenCatIds = new Set()
  const categories = []
  for (const raw of body.categories) {
    if (!raw || typeof raw !== 'object') continue
    const id = cleanId(raw.id)
    const name = cleanString(raw.name, 30)
    if (!id || !name || seenCatIds.has(id)) continue
    seenCatIds.add(id)
    categories.push({
      id,
      name,
      color: COLORS.has(raw.color) ? raw.color : 'slate',
    })
  }
  if (categories.length === 0) throw new Error('At least one category is required')
  const allowedCategories = new Set(categories.map((category) => category.id))
  const fallbackCategory = categories[0].id

  const seenTaskIds = new Set()
  const tasks = []
  for (const raw of body.tasks) {
    if (!raw || typeof raw !== 'object') continue
    const id = cleanId(raw.id)
    const text = cleanString(raw.text, 200)
    if (!id || !text || seenTaskIds.has(id)) continue
    seenTaskIds.add(id)

    const steps = []
    if (Array.isArray(raw.steps)) {
      for (const rawStep of raw.steps.slice(0, 100)) {
        if (!rawStep || typeof rawStep !== 'object') continue
        const stepId = cleanId(rawStep.id)
        const stepText = cleanString(rawStep.text, 160)
        if (!stepId || !stepText) continue
        steps.push({ id: stepId, text: stepText, done: rawStep.done === true })
      }
    }

    const comments = []
    if (Array.isArray(raw.comments)) {
      for (const rawComment of raw.comments.slice(0, 500)) {
        if (!rawComment || typeof rawComment !== 'object') continue
        const commentId = cleanId(rawComment.id)
        const commentText = cleanString(rawComment.text, 300)
        const hasProgress =
          typeof rawComment.progress === 'number' &&
          Number.isFinite(rawComment.progress) &&
          rawComment.progress >= 0 &&
          rawComment.progress <= 100
        if (!commentId || (!commentText && !hasProgress)) continue
        comments.push({
          id: commentId,
          text: commentText,
          progress: hasProgress ? Math.round(rawComment.progress) : null,
          createdAt: cleanTimestamp(rawComment.createdAt),
        })
      }
    }

    tasks.push({
      id,
      text,
      completed: raw.completed === true,
      priority: PRIORITIES.has(raw.priority) ? raw.priority : 'medium',
      category: allowedCategories.has(raw.category) ? raw.category : fallbackCategory,
      dueDate: cleanDate(raw.dueDate),
      createdAt: cleanTimestamp(raw.createdAt),
      projectId: scope === 'team' ? cleanId(raw.projectId) : null,
      assigneeId: scope === 'team' ? cleanId(raw.assigneeId) : null,
      steps,
      comments,
    })
  }

  return {
    categories,
    tasks,
    hideCompleted: body.hideCompleted === true,
  }
}

export function validateName(value, maxLength = 60, label = 'Name') {
  const name = cleanString(value, maxLength)
  if (!name) throw new Error(`${label} is required.`)
  return name
}

export function validateColor(value) {
  return COLORS.has(value) ? value : 'indigo'
}

export function validateInviteEmails(value) {
  const raw = typeof value === 'string' ? value.split(/[\s,;]+/) : Array.isArray(value) ? value : []
  const emails = []
  const seen = new Set()
  for (const entry of raw) {
    const email = cleanString(entry, 254).toLowerCase()
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !seen.has(email)) {
      seen.add(email)
      emails.push(email)
    }
  }
  if (emails.length === 0) throw new Error('Enter at least one valid email address.')
  return emails.slice(0, 50)
}
