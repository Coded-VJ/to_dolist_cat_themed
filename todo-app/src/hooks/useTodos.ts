import { useCallback, useEffect, useRef, useState } from 'react'
import { api, type AppState } from '../api'
import type {
  CategoryColor,
  CategoryOption,
  Scope,
  Todo,
  TodoDraft,
  TodoUpdate,
  User,
} from '../types'

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

function scopeKeyOf(scope: Scope): string {
  if (scope.kind === 'personal') return 'personal'
  return `team:${scope.teamId}:${scope.projectId ?? 'all'}`
}

/** Progress from breakdown steps when present, otherwise from the latest progress comment. */
export function getTodoProgress(todo: Todo): number | null {
  if (todo.steps.length > 0) {
    const done = todo.steps.filter((step) => step.done).length
    return Math.round((done / todo.steps.length) * 100)
  }
  const withProgress = todo.comments.find((comment) => comment.progress !== null)
  return withProgress ? withProgress.progress : null
}

export function useTodos(scope: Scope, user: User, onSaved?: () => void) {
  const scopeKey = scopeKeyOf(scope)
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const onSavedRef = useRef(onSaved)
  onSavedRef.current = onSaved

  const [todos, setTodos] = useState<Todo[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [hideCompleted, setHideCompleted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saveError, setSaveError] = useState<string | null>(null)
  const loadedFor = useRef<string | null>(null)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setTodos([])
    setCategories([])
    setSaveError(null)

    api.getState(scope)
      .then((state) => {
        if (cancelled) return
        setTodos(state.tasks)
        setCategories(state.categories)
        setHideCompleted(state.hideCompleted)
        loadedFor.current = scopeKey
      })
      .catch((error: Error) => {
        if (!cancelled) setSaveError(error.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, user.id])

  useEffect(() => {
    if (loading || loadedFor.current !== scopeKey) return
    const currentScope = scopeRef.current
    const snapshot: AppState & { projectId?: string | null } = {
      scope: currentScope.kind,
      teamId: currentScope.kind === 'team' ? currentScope.teamId : null,
      projectId: currentScope.kind === 'team' ? currentScope.projectId : null,
      tasks: todos,
      categories,
      hideCompleted,
    }
    const timer = setTimeout(() => {
      saveQueue.current = saveQueue.current
        .then(() => api.saveState(snapshot))
        .then(() => {
          if (loadedFor.current === scopeKey) setSaveError(null)
          onSavedRef.current?.()
        })
        .catch((error: Error) => {
          if (loadedFor.current === scopeKey) setSaveError(error.message)
        })
    }, 150)
    return () => clearTimeout(timer)
  }, [todos, categories, hideCompleted, scopeKey, loading])

  const flush = useCallback(() => saveQueue.current, [])

  const addTodo = useCallback((draft: TodoDraft) => {
    const text = draft.text.trim()
    if (!text) return
    const currentScope = scopeRef.current
    const isTeam = currentScope.kind === 'team'
    setTodos((prev) => [{
      id: generateId('todo'),
      text,
      completed: false,
      priority: draft.priority,
      category: draft.category,
      dueDate: draft.dueDate,
      createdAt: Date.now(),
      steps: [],
      comments: [],
      scope: isTeam ? 'team' : 'personal',
      teamId: isTeam ? currentScope.teamId : null,
      projectId: isTeam ? (draft.projectId ?? currentScope.projectId) : null,
      assigneeId: isTeam ? (draft.assigneeId ?? user.id) : null,
      creatorName: user.name || user.email,
      canEdit: true,
    }, ...prev])
  }, [user.id, user.name, user.email])

  const updateTodo = useCallback((id: string, update: TodoUpdate) => {
    setTodos((prev) => prev.map((todo) => {
      if (todo.id !== id || !todo.canEdit) return todo
      const next = { ...todo, ...update }
      if (typeof update.text === 'string') next.text = update.text.trim() || todo.text
      return next
    }))
  }, [])

  const toggleTodo = useCallback((id: string) => {
    setTodos((prev) => prev.map((todo) =>
      todo.id === id && todo.canEdit ? { ...todo, completed: !todo.completed } : todo,
    ))
  }, [])

  const deleteTodo = useCallback((id: string) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id || !todo.canEdit))
  }, [])

  const clearCompleted = useCallback(() => {
    setTodos((prev) => prev.filter((todo) => !todo.canEdit || !todo.completed))
  }, [])

  const addStep = useCallback((todoId: string, text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setTodos((prev) => prev.map((todo) =>
      todo.id === todoId && todo.canEdit
        ? { ...todo, steps: [...todo.steps, { id: generateId('step'), text: trimmed, done: false }] }
        : todo,
    ))
  }, [])

  const toggleStep = useCallback((todoId: string, stepId: string) => {
    setTodos((prev) => prev.map((todo) =>
      todo.id === todoId && todo.canEdit
        ? {
            ...todo,
            steps: todo.steps.map((step) =>
              step.id === stepId ? { ...step, done: !step.done } : step,
            ),
          }
        : todo,
    ))
  }, [])

  const deleteStep = useCallback((todoId: string, stepId: string) => {
    setTodos((prev) => prev.map((todo) =>
      todo.id === todoId && todo.canEdit
        ? { ...todo, steps: todo.steps.filter((step) => step.id !== stepId) }
        : todo,
    ))
  }, [])

  const addComment = useCallback((todoId: string, text: string, progress: number | null) => {
    const trimmed = text.trim()
    if (!trimmed && progress === null) return
    setTodos((prev) => prev.map((todo) =>
      todo.id === todoId && todo.canEdit
        ? {
            ...todo,
            comments: [{
              id: generateId('comment'),
              text: trimmed,
              progress,
              createdAt: Date.now(),
            }, ...todo.comments],
          }
        : todo,
    ))
  }, [])

  const deleteComment = useCallback((todoId: string, commentId: string) => {
    setTodos((prev) => prev.map((todo) =>
      todo.id === todoId && todo.canEdit
        ? { ...todo, comments: todo.comments.filter((comment) => comment.id !== commentId) }
        : todo,
    ))
  }, [])

  const addCategory = useCallback((name: string, color: CategoryColor): boolean => {
    const trimmed = name.trim()
    if (!trimmed || categories.some((category) => category.name.toLowerCase() === trimmed.toLowerCase())) {
      return false
    }
    setCategories((prev) => [...prev, { id: generateId('cat'), name: trimmed, color }])
    return true
  }, [categories])

  const renameCategory = useCallback((id: string, name: string): boolean => {
    const trimmed = name.trim()
    if (!trimmed || categories.some((category) => category.id !== id && category.name.toLowerCase() === trimmed.toLowerCase())) {
      return false
    }
    setCategories((prev) => prev.map((category) =>
      category.id === id ? { ...category, name: trimmed } : category,
    ))
    return true
  }, [categories])

  const setCategoryColor = useCallback((id: string, color: CategoryColor) => {
    setCategories((prev) => prev.map((category) =>
      category.id === id ? { ...category, color } : category,
    ))
  }, [])

  const deleteCategory = useCallback((id: string): boolean => {
    const remaining = categories.filter((category) => category.id !== id)
    if (remaining.length === 0 || remaining.length === categories.length) return false
    const fallback = remaining.find((category) => category.id === 'Other')?.id ?? remaining[0].id
    setCategories((prev) => prev.filter((category) => category.id !== id))
    setTodos((current) => current.map((todo) =>
      todo.category === id ? { ...todo, category: fallback } : todo,
    ))
    return true
  }, [categories])

  return {
    todos,
    categories,
    hideCompleted,
    setHideCompleted,
    loading,
    saveError,
    flush,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    clearCompleted,
    addStep,
    toggleStep,
    deleteStep,
    addComment,
    deleteComment,
    addCategory,
    renameCategory,
    setCategoryColor,
    deleteCategory,
  }
}
