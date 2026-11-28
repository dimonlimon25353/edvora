import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CheckCircle2, Clock, Layers3, Search, Timer } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getStudentAssignments, displayAssignmentStatus } from "@/lib/queries";
import type { CardType } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StudentAssignmentCard } from "@/components/student/assignment-card";

const filters = [
  { value: "all", label: "Все" },
  { value: "active", label: "Активные" },
  { value: "completed", label: "Выполненные" },
  { value: "overdue", label: "Просроченные" },
];

export async function StudentAssignmentsScreen({
  type,
  eyebrow,
  title,
  description,
  icon: Icon,
  emptyTitle,
  emptyDescription,
  searchParams,
}: {
  type: CardType;
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  searchParams: { status?: string; q?: string };
}) {
  const user = await requireStudent();
  const rows = getStudentAssignments(user.id, { type });
  const status = searchParams.status ?? "all";
  const q = (searchParams.q ?? "").trim().toLowerCase();

  const counts = {
    all: rows.length,
    active: rows.filter((row) =>
      ["new", "not_started", "in_progress", "returned"].includes(displayAssignmentStatus(row)),
    ).length,
    completed: rows.filter((row) => displayAssignmentStatus(row) === "completed").length,
    overdue: rows.filter((row) => displayAssignmentStatus(row) === "overdue").length,
  };

  const visible = rows.filter((row) => {
    const display = displayAssignmentStatus(row);
    if (status === "active") {
      if (!["new", "not_started", "in_progress", "returned"].includes(display)) return false;
    } else if (status === "completed") {
      if (display !== "completed") return false;
    } else if (status === "overdue") {
      if (display !== "overdue") return false;
    }
    if (
      q &&
      !row.title.toLowerCase().includes(q) &&
      !row.description.toLowerCase().includes(q) &&
      !row.teacher_name.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const completed = rows.filter((row) => displayAssignmentStatus(row) === "completed");
  const avg =
    completed.filter((row) => row.submission_score !== null && row.submission_max_score).length > 0
      ? Math.round(
          completed
            .filter((row) => row.submission_score !== null && row.submission_max_score)
            .reduce(
              (sum, row) =>
                sum + ((row.submission_score ?? 0) / (row.submission_max_score ?? 1)) * 100,
              0,
            ) /
            completed.filter((row) => row.submission_score !== null && row.submission_max_score)
              .length,
        )
      : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={description}
        action={
          <div className="flex gap-2">
            <span className="badge badge-blue">
              <Layers3 size={12} /> {counts.all} всего
            </span>
            <span className="badge badge-green">
              <CheckCircle2 size={12} /> {counts.completed}
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Всего", value: counts.all, icon: Layers3, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Активные", value: counts.active, icon: Clock, tone: "bg-[#fff5e6] text-[#d88a1c]" },
          { label: "Выполнено", value: counts.completed, icon: CheckCircle2, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "Средний балл", value: avg === null ? "—" : `${avg}%`, icon: Timer, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
        ].map((item) => {
          const StatIcon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone}`}>
                <StatIcon size={18} />
              </span>
              <div>
                <p className="text-[20px] font-extrabold leading-none text-[#29324a]">{item.value}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#929cb0]">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card flex flex-col gap-2.5 p-3.5 lg:flex-row lg:items-center">
        <div className="flex flex-1 gap-2">
          <form method="get" className="flex min-w-0 flex-1 gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
              <input
                name="q"
                defaultValue={searchParams.q ?? ""}
                placeholder="Поиск по названию или учителю..."
                className="input h-[38px] pl-9 text-[12.5px]"
              />
            </div>
            {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
            <button type="submit" className="btn btn-secondary btn-sm h-[38px]">
              Найти
            </button>
          </form>
        </div>
        <div className="flex gap-1 overflow-x-auto hide-scrollbar">
          {filters.map((filter) => (
            <Link
              key={filter.value}
              href={`?status=${filter.value}${searchParams.q ? `&q=${encodeURIComponent(searchParams.q)}` : ""}`}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition ${
                status === filter.value
                  ? "bg-[#eaf3ff] text-[#2470cf]"
                  : "text-[#7c879f] hover:bg-[#f4f7fc]"
              }`}
            >
              {filter.label}
              <span className="ml-1 text-[9.5px] opacity-60">
                {counts[filter.value as keyof typeof counts]}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        q || status !== "all" ? (
          <EmptyState
            icon={Search}
            title="Ничего не найдено"
            description="Попробуйте изменить фильтр или поисковый запрос."
            actionHref="?"
            actionLabel="Сбросить"
          />
        ) : (
          <EmptyState icon={Icon} title={emptyTitle} description={emptyDescription} />
        )
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((row) => (
            <StudentAssignmentCard key={row.assignment_student_id} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}
