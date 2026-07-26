import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/page-header";
import { useConfirm } from "@/components/confirm-dialog";
import { apiClient } from "@/lib/api-client";
import {
  CheckCircle2, Circle, Plus, Trash2, Loader2,
  Flag, ListTodo, AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/app/tasks")({
  component: TasksPage,
});

// ─── Types ───────────────────────────────────────────────────────────────────

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
  created_at: string;
  updated_at: string;
}

// ─── API helpers ─────────────────────────────────────────────────────────────

async function fetchTasks(filter: "all" | "active" | "completed") {
  try {
    const params =
      filter === "active"
        ? "/tasks?completed=false&page_size=200"
        : filter === "completed"
        ? "/tasks?completed=true&page_size=200"
        : "/tasks?page_size=200";
    const { data } = await apiClient.get<{ data: Task[] }>(params);
    return data.data ?? [];
  } catch {
    return [];
  }
}

// ─── Priority badge ───────────────────────────────────────────────────────────

const PRIORITY_CLS: Record<string, string> = {
  high:   "bg-red-500/15 text-red-400 border border-red-500/25",
  medium: "bg-amber-500/15 text-amber-400 border border-amber-500/25",
  low:    "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25",
};

function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_CLS[priority] ?? ""}`}>
      <Flag size={9} />
      {priority}
    </span>
  );
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({ task, onToggle, onDelete }: {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className={`group flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-150 ${
      task.completed
        ? "border-border/20 bg-surface-1/40 opacity-55"
        : "border-border/50 bg-surface-2 hover:border-accent/40"
    }`}>
      <button
        onClick={onToggle}
        className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-accent"
      >
        {task.completed
          ? <CheckCircle2 size={18} className="text-accent" />
          : <Circle size={18} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`text-[13px] font-medium leading-snug ${
          task.completed ? "line-through text-muted-foreground" : "text-foreground"
        }`}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-1 text-[11px] text-muted-foreground line-clamp-1">
            {task.description}
          </p>
        )}
        <div className="mt-2 flex items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <span className="text-[11px] text-muted-foreground">
            {new Date(task.created_at).toLocaleDateString()}
          </span>
        </div>
      </div>

      <button
        onClick={onDelete}
        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-red-400 mt-0.5"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

// ─── New task form ────────────────────────────────────────────────────────────

function NewTaskBar({ onAdd, loading }: {
  onAdd: (v: { title: string; priority: string }) => void;
  loading: boolean;
}) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && title.trim()) {
      onAdd({ title: title.trim(), priority });
      setTitle("");
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/50 bg-surface-1/50 px-4 py-3">
      <Plus size={15} className="shrink-0 text-muted-foreground" />
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add a task… (press Enter)"
        className="flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground outline-none"
      />
      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        className="rounded-lg border border-border/40 bg-surface-2 px-2 py-1 text-[11px] text-foreground outline-none"
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>
      <button
        onClick={() => { if (title.trim()) { onAdd({ title: title.trim(), priority }); setTitle(""); } }}
        disabled={!title.trim() || loading}
        className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[12px] font-medium text-white transition-opacity disabled:opacity-40"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
        Add
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Filter = "all" | "active" | "completed";

function TasksPage() {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<Filter>("all");

  const { data: tasks = [], isLoading, error } = useQuery({
    queryKey: ["tasks", filter],
    queryFn: () => fetchTasks(filter),
    refetchInterval: 30_000,
  });

  const createMut = useMutation({
    mutationFn: (v: { title: string; priority: string }) =>
      apiClient.post<{ data: Task }>("/tasks", v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const toggleMut = useMutation({
    mutationFn: (id: string) => apiClient.patch(`/tasks/${id}/complete`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/tasks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  async function handleDelete(task: Task) {
    const ok = await confirm({
      title: "Delete task",
      message: `Remove "${task.title}"? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (ok) deleteMut.mutate(task.id);
  }

  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Tasks"
        description={`${done} of ${total} completed`}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Progress */}
        {total > 0 && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-purple-400 transition-all duration-500"
              style={{ width: `${(done / total) * 100}%` }}
            />
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-1 rounded-lg border border-border/30 bg-surface-1 p-1 w-fit">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-md px-3 py-1 text-[12px] font-medium transition-all ${
                filter === f.key
                  ? "bg-surface-2 text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* New task bar */}
        <NewTaskBar
          onAdd={(v) => createMut.mutate(v)}
          loading={createMut.isPending}
        />

        {/* Task list */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 size={20} className="animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-400">
            <AlertCircle size={15} />
            Failed to load tasks. Ensure you're connected and logged in.
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ListTodo size={36} className="mb-3 text-muted-foreground/30" />
            <p className="text-[13px] text-muted-foreground">No tasks here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={() => toggleMut.mutate(task.id)}
                onDelete={() => handleDelete(task)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
