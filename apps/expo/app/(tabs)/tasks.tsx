import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Types ─────────────────────────────────────────────────────────────────

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
  created_at: string;
}

// ─── API helpers ────────────────────────────────────────────────────────────

async function fetchTasks(filter: "all" | "active" | "completed") {
  const params =
    filter === "active"
      ? "/tasks?completed=false&page_size=100"
      : filter === "completed"
      ? "/tasks?completed=true&page_size=100"
      : "/tasks?page_size=100";
  const res = await api.get(params);
  return (res.data as Task[]) ?? [];
}

// ─── Priority colours ───────────────────────────────────────────────────────

const PRIORITY_COLOR = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#22c55e",
} as const;

const PRIORITY_BG = {
  high: "rgba(239,68,68,0.12)",
  medium: "rgba(245,158,11,0.12)",
  low: "rgba(34,197,94,0.12)",
} as const;

// ─── Task row ───────────────────────────────────────────────────────────────

function TaskRow({
  task,
  onToggle,
  onDelete,
  palette,
}: {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
  palette: ReturnType<typeof useTheme>["palette"];
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: palette.card,
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: palette.border,
        opacity: task.completed ? 0.55 : 1,
      }}
    >
      <TouchableOpacity onPress={onToggle} style={{ marginTop: 2, marginRight: 12 }}>
        <Ionicons
          name={task.completed ? "checkmark-circle" : "ellipse-outline"}
          size={22}
          color={task.completed ? "#7c6cf7" : palette.muted}
        />
      </TouchableOpacity>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: task.completed ? palette.muted : palette.text,
            textDecorationLine: task.completed ? "line-through" : "none",
          }}
          numberOfLines={2}
        >
          {task.title}
        </Text>
        {!!task.description && (
          <Text style={{ fontSize: 12, color: palette.muted, marginTop: 2 }} numberOfLines={1}>
            {task.description}
          </Text>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6, gap: 8 }}>
          <View
            style={{
              backgroundColor: PRIORITY_BG[task.priority] ?? "transparent",
              borderRadius: 20,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text style={{ fontSize: 11, color: PRIORITY_COLOR[task.priority] ?? palette.muted, fontWeight: "600" }}>
              {task.priority}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: palette.muted }}>
            {new Date(task.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>

      <TouchableOpacity onPress={onDelete} hitSlop={8}>
        <Ionicons name="trash-outline" size={16} color={palette.muted} />
      </TouchableOpacity>
    </View>
  );
}

// ─── Screen ─────────────────────────────────────────────────────────────────

type Filter = "all" | "active" | "completed";

export default function TasksScreen() {
  const { palette } = useTheme();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>("all");
  const [newTitle, setNewTitle] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: tasks = [], isLoading, refetch } = useQuery({
    queryKey: ["tasks", filter],
    queryFn: () => fetchTasks(filter),
  });

  const createMut = useMutation({
    mutationFn: (title: string) => api.post("/tasks", { title, priority: "medium" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setNewTitle("");
    },
    onError: () => Alert.alert("Error", "Could not create task"),
  });

  const toggleMut = useMutation({
    mutationFn: (id: string) => api.put(`/tasks/${id}/complete`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "completed", label: "Done" },
  ];

  const done = tasks.filter((t) => t.completed).length;
  const total = tasks.length;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: palette.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 16,
          borderBottomWidth: 1,
          borderBottomColor: palette.border,
          backgroundColor: palette.card,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              backgroundColor: "rgba(124,108,247,0.18)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="checkbox-outline" size={20} color="#7c6cf7" />
          </View>
          <View>
            <Text style={{ fontSize: 20, fontWeight: "700", color: palette.text }}>Tasks</Text>
            <Text style={{ fontSize: 12, color: palette.muted }}>
              {done}/{total} completed
            </Text>
          </View>
        </View>

        {/* Progress bar */}
        {total > 0 && (
          <View
            style={{
              height: 4,
              borderRadius: 4,
              backgroundColor: palette.border,
              marginTop: 10,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                height: 4,
                width: `${(done / total) * 100}%`,
                borderRadius: 4,
                backgroundColor: "#7c6cf7",
              }}
            />
          </View>
        )}

        {/* Filter pills */}
        <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: filter === f.key ? "#7c6cf7" : palette.muted + "22",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: filter === f.key ? "#fff" : palette.muted,
                }}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Task list */}
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#7c6cf7" />
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: insets.bottom + 100,
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c6cf7" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 60 }}>
              <Ionicons name="checkbox-outline" size={48} color={palette.muted} style={{ opacity: 0.4, marginBottom: 12 }} />
              <Text style={{ color: palette.muted, fontSize: 14 }}>No tasks yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              palette={palette}
              onToggle={() => toggleMut.mutate(item.id)}
              onDelete={() =>
                Alert.alert("Delete Task", "Remove this task?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => deleteMut.mutate(item.id) },
                ])
              }
            />
          )}
        />
      )}

      {/* New task input */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 90,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: palette.border,
          backgroundColor: palette.card,
        }}
      >
        <TextInput
          value={newTitle}
          onChangeText={setNewTitle}
          placeholder="New task…"
          placeholderTextColor={palette.muted}
          style={{
            flex: 1,
            height: 44,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette.border,
            backgroundColor: palette.background,
            paddingHorizontal: 14,
            fontSize: 14,
            color: palette.text,
          }}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (newTitle.trim()) createMut.mutate(newTitle.trim());
          }}
        />
        <TouchableOpacity
          onPress={() => {
            if (newTitle.trim()) createMut.mutate(newTitle.trim());
          }}
          disabled={!newTitle.trim() || createMut.isPending}
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: newTitle.trim() ? "#7c6cf7" : palette.muted + "44",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {createMut.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="add" size={22} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
