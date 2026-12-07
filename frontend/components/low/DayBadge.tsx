import { cn } from "@/lib/utils";

interface DayBadgeProps {
  label?: string;
  color: string;
  className?: string;
}

export function DayBadge({ label, color, className }: DayBadgeProps) {
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
        className,
      )}
    >
      {label ?? "•"}
    </span>
  );
}
