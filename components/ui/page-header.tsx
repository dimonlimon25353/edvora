import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#2f80ed]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle max-w-2xl">{subtitle}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
  delay = 0,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: "blue" | "green" | "amber" | "violet" | "red" | "cyan";
  delay?: number;
}) {
  const tones = {
    blue: "bg-[#eaf3ff] text-[#2f80ed]",
    green: "bg-[#e8f8f1] text-[#159b6c]",
    amber: "bg-[#fff5e6] text-[#d88a1c]",
    violet: "bg-[#f0eeff] text-[#6f5ce8]",
    red: "bg-[#ffedef] text-[#e04c5c]",
    cyan: "bg-[#e7f9fc] text-[#1597aa]",
  };
  return (
    <div
      className="card card-hover animate-fade-up p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-semibold text-[#818ba3]">{label}</p>
          <p className="mt-2 text-[28px] font-extrabold leading-none tracking-[-0.04em] text-[#1e253a]">
            {value}
          </p>
          {hint ? <p className="mt-2 text-[11.5px] text-[#9aa4b8]">{hint}</p> : null}
        </div>
        <span className={cn("grid h-11 w-11 place-items-center rounded-[14px]", tones[tone])}>
          <Icon size={21} strokeWidth={1.9} />
        </span>
      </div>
    </div>
  );
}
