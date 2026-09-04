import { cn } from "@/lib/utils";
import type { FormResult } from "@tribune/shared";

export function FormChips({ form }: { form: FormResult[] }) {
  if (form.length === 0) return <span className="text-xs text-muted">—</span>;
  return (
    <div className="flex gap-0.5">
      {form.map((r, i) => (
        <span
          key={`${r}-${i}`}
          className={cn(
            "inline-flex h-5 w-5 items-center justify-center rounded-[4px] text-[10px] font-bold text-white",
            r === "W" && "bg-pitch",
            r === "D" && "bg-muted",
            r === "L" && "bg-attention",
          )}
        >
          {r}
        </span>
      ))}
    </div>
  );
}

export function ResultBadge({ result }: { result: FormResult | null | undefined }) {
  if (!result) return null;
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase text-white",
        result === "W" && "bg-pitch",
        result === "D" && "bg-muted",
        result === "L" && "bg-attention",
      )}
    >
      {result}
    </span>
  );
}
