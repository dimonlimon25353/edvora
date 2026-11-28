import Link from "next/link";
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { all } from "@/lib/db";
import { getStudentAssignments } from "@/lib/queries";
import { formatDate, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { CardTypeIcon, LevelBadge } from "@/components/card-visuals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Моё расписание" };

export default async function StudentSchedulePage() {
  const user = await requireStudent();

  const events = all<{
    id: string;
    title: string;
    description: string;
    starts_at: string;
    ends_at: string | null;
    group_name: string | null;
  }>(
    `SELECT e.id, e.title, e.description, e.starts_at, e.ends_at, g.name AS group_name
       FROM schedule_events e
       LEFT JOIN groups g ON g.id = e.group_id
      WHERE (e.student_id = ? OR e.group_id IN (
        SELECT group_id FROM group_members WHERE student_id = ?
      ))
      ORDER BY e.starts_at ASC`,
    [user.id, user.id],
  );

  const assignments = getStudentAssignments(user.id).filter((a) => a.due_at);
  const now = Date.now();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Обучение"
        title="Моё расписание и дедлайны"
        subtitle="Следите за уроками с преподавателем и сроками сдачи домашних работ."
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Events / Lessons */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#edf1f8] pb-3">
            <h2 className="text-[16px] font-bold text-[#1e253a]">Уроки и занятия</h2>
            <span className="text-[11.5px] font-semibold text-[#8b96ac]">
              {events.length} запланировано
            </span>
          </div>

          {events.length === 0 ? (
            <div className="card p-8 text-center">
              <CalendarDays size={32} className="mx-auto text-[#b2bfd4]" />
              <p className="mt-3 text-[14px] font-bold text-[#2e374e]">
                Запланированных уроков пока нет
              </p>
              <p className="mt-1 text-[11.5px] text-[#8692a7]">
                Когда учитель добавит урок в расписание, он появится здесь.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="card flex items-start gap-4 p-4 transition hover:border-[#ccdcf5]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
                    <Clock size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-[14px] text-[#202941]">{ev.title}</p>
                      {ev.group_name ? (
                        <span className="badge badge-violet">{ev.group_name}</span>
                      ) : null}
                    </div>
                    {ev.description ? (
                      <p className="mt-1 text-[12px] text-[#6b778f]">{ev.description}</p>
                    ) : null}
                    <p className="mt-2 text-[11px] font-semibold text-[#2f80ed]">
                      {formatDateTime(ev.starts_at)}
                      {ev.ends_at ? ` — ${new Date(ev.ends_at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Deadlines list */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#edf1f8] pb-3">
            <h2 className="text-[16px] font-bold text-[#1e253a]">Дедлайны по заданиям</h2>
            <span className="text-[11.5px] font-semibold text-[#8b96ac]">
              {assignments.length} с дедлайном
            </span>
          </div>

          {assignments.length === 0 ? (
            <div className="card p-8 text-center">
              <CheckCircle2 size={32} className="mx-auto text-[#22b07d]" />
              <p className="mt-3 text-[14px] font-bold text-[#2e374e]">Срочных дедлайнов нет</p>
              <p className="mt-1 text-[11.5px] text-[#8692a7]">Все задания можно выполнять в свободном темпе.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {assignments.map((item) => {
                const isOverdue =
                  new Date(item.due_at!).getTime() < now &&
                  !["completed", "submitted"].includes(item.status);
                return (
                  <Link
                    key={item.assignment_student_id}
                    href={`/student/card/${item.assignment_student_id}`}
                    className={`card flex items-center justify-between gap-3 p-4 transition hover:border-[#ccdcf5] ${
                      isOverdue ? "border-[#ffd4d8] bg-[#fffcfc]" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                          isOverdue ? "bg-[#ffebee] text-[#e03d52]" : "bg-[#f2f6fc] text-[#2f80ed]"
                        }`}
                      >
                        <CardTypeIcon type={item.type} size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-[#232c44]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#8592a8]">
                          {isOverdue ? "Просрочено · " : "Сдать до: "}
                          <b className={isOverdue ? "text-[#e03d52]" : "text-[#2e374f]"}>
                            {formatDateTime(item.due_at!)}
                          </b>
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={15} className="text-[#a5b2c7] shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
