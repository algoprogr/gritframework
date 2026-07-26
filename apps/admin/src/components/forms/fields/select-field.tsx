import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { FieldDefinition } from "@/lib/resource";

interface SelectFieldProps {
  field: FieldDefinition;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function SelectField({ field, value, onChange, error }: SelectFieldProps) {
  const labelKey = field.optionsLabelKey ?? "name";
  const valueKey = field.optionsValueKey ?? "name";

  // Only fires when the field opts into a remote source.
  const { data: remote } = useQuery({
    queryKey: ["select-options", field.optionsUrl],
    enabled: !!field.optionsUrl,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiClient.get(field.optionsUrl as string);
      const rows = (res.data?.data ?? res.data ?? []) as Record<string, unknown>[];
      return rows.map((r) => ({ label: String(r[labelKey]), value: String(r[valueKey]) }));
    },
  });

  // Remote choices win, then static options fill in — deduped by value so a
  // built-in that appears in both isn't listed twice.
  const merged = [...(remote ?? []), ...(field.options ?? [])];
  const seen = new Set<string>();
  const options = merged.filter((o) => (seen.has(o.value) ? false : seen.add(o.value)));

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-foreground">
        {field.label}
        {field.required && <span className="text-danger ml-1">*</span>}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border border-border bg-bg-tertiary px-4 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent ${error ? "border-danger" : ""}`}
      >
        <option value="">{field.placeholder ?? "Select..."}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {field.description && !error && (
        <p className="text-xs text-text-muted">{field.description}</p>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
