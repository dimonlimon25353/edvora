import { STATUS_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  draft: "badge-gray",
  published: "badge-green",
  new: "badge-blue",
  not_started: "badge-gray",
  in_progress: "badge-amber",
  submitted: "badge-blue",
  checking: "badge-violet",
  completed: "badge-green",
  returned: "badge-red",
  overdue: "badge-red",
  open: "badge-green",
  closed: "badge-gray",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  return (
    <span className={cn("badge", styles[status] ?? "badge-gray", className)}>
      {label ?? STATUS_LABELS[status] ?? status}
    </span>
  );
}
