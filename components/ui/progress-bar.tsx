import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
  color = "blue",
  height = 8,
}: {
  value: number;
  className?: string;
  color?: "blue" | "green" | "amber" | "violet";
  height?: number;
}) {
  const colors = {
    blue: "bg-gradient-to-r from-[#60b6ff] to-[#2f80ed]",
    green: "bg-gradient-to-r from-[#4cd7a5] to-[#22b07d]",
    amber: "bg-gradient-to-r from-[#ffd177] to-[#f2a33b]",
    violet: "bg-gradient-to-r from-[#a89bff] to-[#7c6cf0]",
  };
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-[#edf1f8]", className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500", colors[color])}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
