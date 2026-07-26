import type { FieldDefinition } from "@/lib/resource";

interface RadioFieldProps {
  field: FieldDefinition;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function RadioField({ field, value, onChange, error }: RadioFieldProps) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-foreground">
        {field.label}
        {field.required && <span className="text-danger ml-1">*</span>}
      </label>
      <div className="space-y-2">
        {field.options?.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={
                "flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors " +
                (selected ? "border-accent bg-accent/5" : "border-border hover:border-accent/40")
              }
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">{opt.label}</span>
                {opt.description && (
                  <span className="mt-0.5 block text-xs text-text-muted">{opt.description}</span>
                )}
              </span>
              {opt.hint && (
                <span className={"shrink-0 text-sm font-medium " + (selected ? "text-accent" : "text-text-muted")}>
                  {opt.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {field.description && !error && (
        <p className="text-xs text-text-muted">{field.description}</p>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
