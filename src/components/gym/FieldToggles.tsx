import { Button } from "@/components/ui/button";
import type { SetFields } from "@/lib/gym";

const OPTIONS: Array<{ key: keyof SetFields; label: string }> = [
  { key: "weight", label: "Pes (kg)" },
  { key: "reps", label: "Repeticions" },
  { key: "duration", label: "Temps (min)" },
];

export function FieldToggles({
  value,
  onChange,
}: {
  value: SetFields;
  onChange: (v: SetFields) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {OPTIONS.map((o) => {
        const active = value[o.key];
        return (
          <Button
            key={o.key}
            type="button"
            size="sm"
            variant={active ? "default" : "outline"}
            aria-pressed={active}
            onClick={() => {
              const next = { ...value, [o.key]: !active };
              if (!next.weight && !next.reps && !next.duration) return;
              onChange(next);
            }}
          >
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}
