import { useState, type FormEvent } from 'react'
import { Check, Plus, Settings2, Trash2, X } from 'lucide-react'
import { CATEGORY_COLORS, CATEGORY_COLOR_DOTS } from '../constants'
import type { CategoryColor, CategoryOption } from '../types'

interface CategoryManagerProps {
  categories: CategoryOption[]
  onAdd: (name: string, color: CategoryColor) => boolean
  onRename: (id: string, name: string) => boolean
  onSetColor: (id: string, color: CategoryColor) => void
  onDelete: (id: string) => boolean
}

export function CategoryManager({
  categories,
  onAdd,
  onRename,
  onSetColor,
  onDelete,
}: CategoryManagerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState<CategoryColor>('sky')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState('')

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const ok = onAdd(newName, newColor)
    if (!ok) {
      setError('Enter a unique category name.')
      return
    }
    setError('')
    setNewName('')
  }

  function handleRename(id: string) {
    const ok = onRename(id, editingName)
    if (!ok) {
      setError('Enter a unique category name.')
      return
    }
    setError('')
    setEditingId(null)
  }

  function handleDelete(id: string) {
    setError('')
    onDelete(id)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true)
          setError('')
        }}
        className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold text-[var(--ink-brown-muted)] transition hover:bg-[var(--card-cream)] hover:text-[var(--accent-orange-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-orange)]"
      >
        <Settings2 size={14} aria-hidden="true" />
        Categories
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#5b4032]/35 p-4 backdrop-blur-[2px]"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-manager-title"
            className="cat-ears theme-card animate-fade-in w-full max-w-md p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="category-manager-title" className="text-base font-semibold text-[var(--ink-brown)]">
                  Customize categories
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-brown-muted)]">
                  Add, rename, recolor, or remove categories.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close category manager"
                className="rounded-xl p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-[var(--card-cream)] hover:text-[var(--ink-brown)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {error && (
              <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}

            <ul className="mb-4 max-h-56 space-y-2 overflow-y-auto pr-1">
              {categories.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[var(--border-peach)] bg-[var(--card-peach)]/60 p-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${CATEGORY_COLOR_DOTS[item.color]}`} aria-hidden="true" />
                    {editingId === item.id ? (
                      <form
                        className="flex flex-1 items-center gap-1.5"
                        onSubmit={(event) => {
                          event.preventDefault()
                          handleRename(item.id)
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          maxLength={30}
                          aria-label="Category name"
                          className="field py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          aria-label="Save category name"
                          className="theme-btn rounded-xl p-1.5"
                        >
                          <Check size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEditingId(null); setError('') }}
                          aria-label="Cancel renaming"
                          className="rounded-lg p-1.5 text-[var(--ink-brown-muted)] hover:bg-white"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id)
                            setEditingName(item.name)
                            setError('')
                          }}
                          title="Rename category"
                          className="flex-1 truncate text-left text-sm font-medium text-[var(--ink-brown)] hover:text-[var(--accent-orange-strong)]"
                        >
                          {item.name}
                        </button>
                        <div className="flex items-center gap-1" aria-label={`Color for ${item.name}`}>
                          {CATEGORY_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => onSetColor(item.id, color)}
                              aria-label={`Set ${item.name} color to ${color}`}
                              title={color}
                              className={`flex h-4 w-4 items-center justify-center rounded-full transition ${
                                CATEGORY_COLOR_DOTS[color]
                              } ${item.color === color ? 'ring-2 ring-[var(--accent-orange-strong)] ring-offset-1' : 'opacity-70 hover:opacity-100'}`}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={categories.length <= 1}
                          aria-label={`Delete category ${item.name}`}
                          title={categories.length <= 1 ? 'At least one category is required' : 'Delete category (tasks move to Other)'}
                          className="rounded-lg p-1.5 text-[var(--ink-brown-muted)] transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAdd} className="rounded-2xl border border-dashed border-[var(--accent-orange)] p-3">
              <p className="mb-2 text-xs font-semibold text-[var(--ink-brown)]">New category</p>
              <div className="flex gap-1.5">
                <label htmlFor="new-category-name" className="sr-only">
                  Category name
                </label>
                <input
                  id="new-category-name"
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="e.g. Projects, Urgent..."
                  maxLength={30}
                  className="field py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={!newName.trim()}
                  className="inline-flex shrink-0 items-center gap-1 theme-btn rounded-xl px-3 text-xs font-extrabold disabled:opacity-50"
                >
                  <Plus size={14} aria-hidden="true" />
                  Add
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                <span className="mr-1 text-[11px] text-[var(--ink-brown-muted)]">Color</span>
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewColor(color)}
                    aria-label={`Choose ${color} color`}
                    aria-pressed={newColor === color}
                    className={`h-5 w-5 rounded-full transition ${CATEGORY_COLOR_DOTS[color]} ${
                      newColor === color ? 'ring-2 ring-[var(--accent-orange-strong)] ring-offset-1' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
