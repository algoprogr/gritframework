import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useState } from 'react'
import {
  CheckCircle2, Circle, Plus, Trash2, AlertCircle,
  ListTodo, Loader2, Flag
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
  user_id: string
  created_at: string
  updated_at: string
}

// ─── API helpers ──────────────────────────────────────────────────────────────

const api = axios.create({ baseURL: '/api' })

// Attach the stored access token on every request (bearer auth for the web)
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('access_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

async function fetchTasks(filter: string): Promise<Task[]> {
  const params: Record<string, string> = { page_size: '100' }
  if (filter === 'active') params.completed = 'false'
  if (filter === 'completed') params.completed = 'true'
  const { data } = await api.get<{ data: Task[] }>('/tasks', { params })
  return data.data ?? []
}

async function createTask(payload: { title: string; description: string; priority: string }) {
  const { data } = await api.post<{ data: Task }>('/tasks', payload)
  return data.data
}

async function toggleTask(id: string) {
  const { data } = await api.patch<{ data: Task }>(`/tasks/${id}/complete`)
  return data.data
}

async function deleteTask(id: string) {
  await api.delete(`/tasks/${id}`)
}

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/tasks')({
  component: TasksPage,
})

// ─── Priority badge ───────────────────────────────────────────────────────────

const PRIORITY_STYLES: Record<string, string> = {
  high:   'bg-red-500/15 text-red-400 border-red-500/30',
  medium: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  low:    'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
}

function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority] ?? ''}`}>
      <Flag size={10} />
      {priority}
    </span>
  )
}

// ─── Task Card ────────────────────────────────────────────────────────────────

function TaskCard({ task, onToggle, onDelete }: {
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <div
      className={`group flex items-start gap-3 rounded-xl border p-4 transition-all duration-200 ${
        task.completed
          ? 'border-border/20 bg-muted/30 opacity-60'
          : 'border-border/40 bg-card/60 hover:border-accent/40 hover:bg-card'
      }`}
    >
      <button
        onClick={() => onToggle(task.id)}
        className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-accent"
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.completed
          ? <CheckCircle2 size={20} className="text-accent" />
          : <Circle size={20} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium leading-snug ${task.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{task.description}</p>
        )}
        <div className="mt-2 flex items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <span className="text-xs text-muted-foreground">
            {new Date(task.created_at).toLocaleDateString()}
          </span>
        </div>
      </div>

      <button
        onClick={() => onDelete(task.id)}
        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-red-400"
        aria-label="Delete task"
      >
        <Trash2 size={16} />
      </button>
    </div>
  )
}

// ─── New Task Form ────────────────────────────────────────────────────────────

function NewTaskForm({ onSubmit, loading }: {
  onSubmit: (v: { title: string; description: string; priority: string }) => void
  loading: boolean
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [open, setOpen] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onSubmit({ title: title.trim(), description: description.trim(), priority })
    setTitle('')
    setDescription('')
    setPriority('medium')
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl border border-dashed border-border/50 p-4 text-sm text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
      >
        <Plus size={16} />
        Add a task…
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-accent/40 bg-card p-4 space-y-3">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title"
        className="w-full bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        rows={2}
        className="w-full resize-none bg-transparent text-xs text-muted-foreground placeholder:text-muted-foreground outline-none"
      />
      <div className="flex items-center gap-3">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="rounded-lg border border-border/40 bg-muted px-2 py-1 text-xs text-foreground outline-none"
        >
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
        </select>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !title.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-opacity disabled:opacity-50"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
            Add task
          </button>
        </div>
      </div>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Filter = 'all' | 'active' | 'completed'

function TasksPage() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Filter>('all')

  const { data: tasks = [], isLoading, error } = useQuery({
    queryKey: ['tasks', filter],
    queryFn: () => fetchTasks(filter),
  })

  const createMut = useMutation({
    mutationFn: createTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const toggleMut = useMutation({
    mutationFn: toggleTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const deleteMut = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const total = tasks.length
  const done = tasks.filter((t) => t.completed).length

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'completed', label: 'Completed' },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/30 bg-card/40 px-6 py-10">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20">
              <ListTodo size={20} className="text-accent" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Tasks</h1>
              <p className="text-sm text-muted-foreground">
                {done}/{total} completed
              </p>
            </div>
          </div>

          {/* Progress bar */}
          {total > 0 && (
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-purple-400 transition-all duration-500"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        {/* Filter tabs */}
        <div className="flex gap-1 rounded-lg border border-border/30 bg-muted/50 p-1 w-fit">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-all ${
                filter === f.key
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* New task */}
        <NewTaskForm
          onSubmit={(v) => createMut.mutate(v)}
          loading={createMut.isPending}
        />

        {/* Task list */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 size={24} className="animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={16} />
            Failed to load tasks. Make sure you're logged in.
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ListTodo size={40} className="mb-4 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No tasks yet. Add one above!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={(id) => toggleMut.mutate(id)}
                onDelete={(id) => deleteMut.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
