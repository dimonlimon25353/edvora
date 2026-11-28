import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileQuestion,
  FileText,
  FolderOpen,
  GraduationCap,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { all } from "@/lib/db";
import { displayAssignmentStatus, getStudentAssignments } from "@/lib/queries";
import { formatDate, formatDateTime, plural, relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { StudentAssignmentCard } from "@/components/student/assignment-card";
import { ProgressBar } from "@/components/ui/progress-bar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Главная" };

const typeTiles = [
  { type: "lesson", label: "Уроки", icon: BookOpen, href: "/student/lessons", tone: "bg-[#eaf3ff] text-[#2f80ed]" },
  { type: "homework", label: "Домашние задания", icon: FileText, href: "/student/homework", tone: "bg-[#e8f8f1] text-[#159b6c]" },
  { type: "test", label: "Тесты", icon: FileQuestion, href: "/student/tests", tone: "bg-[#f0eeff] text-[#6f5ce8]" },
  { type: "material", label: "Материалы", icon: FolderOpen, href: "/student/materials", tone: "bg-[#fff5e6] text-[#d88a1c]" },
];

export default async function StudentDashboard() {
  const user = await requireStudent();
  const rows = getStudentAssignments(user.id);

  const active = rows.filter(
    (row) => !["completed", "submitted", "checking"].includes(displayAssignmentStatus(row)),
  );
  const completed = rows.filter((row) => displayAssignmentStatus(row) === "completed");
  const checking = rows.filter((row) =>
    ["submitted", "checking"].includes(displayAssignmentStatus(row)),
  );
  const overdue = rows.filter((row) => displayAssignmentStatus(row) === "overdue");
  const scored = completed.filter(
    (row) => row.submission_score !== null && row.submission_max_score,
  );
  const avg =
    scored.length > 0
      ? Math.round(
          scored.reduce(
            (sum, row) =>
              sum + ((row.submission_score ?? 0) / (row.submission_max_score ?? 1)) * 100,
            0,
          ) / scored.length,
        )
      : null;
  const completion = rows.length ? Math.round((completed.length / rows.length) * 100) : 0;
  const next = active[0] ?? rows[0] ?? null;

  const deadlines = active
    .filter((row) => row.due_at)
    .sort((a, b) => new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime())
    .slice(0, 4);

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
        AND e.starts_at >= ?
      ORDER BY e.starts_at ASC LIMIT 3`,
    [user.id, user.id, new Date().toISOString()],
  );

  const notifications = all<{
    id: string;
    title: string;
    body: string;
    link: string;
    read: number;
    created_at: string;
  }>(
    `SELECT id, title, body, link, read, created_at FROM notifications
      WHERE user_id = ? ORDER BY created_at DESC LIMIT 4`,
    [user.id],
  );

  const date = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const circumference = 2 * Math.PI * 38;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2f80ed] via-[#2b7be7] to-[#1c5bbd] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-[#7fc4ff]/25 blur-3xl" />
        <div className="pointer-events-none absolute right-1/3 top-6 h-16 w-16 rotate-12 rounded-2xl border border-white/15 bg-white/5" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/65">
              {date}
            </p>
            <h1 className="mt-1.5 text-[28px] font-extrabold tracking-[-0.04em] sm:text-[34px]">
              Привет, {user.name.split(" ")[0]}!
            </h1>
            <p className="mt-2 max-w-xl text-[13px] leading-6 text-white/75">
              {active.length > 0
                ? `У вас ${active.length} ${plural(active.length, "активное задание", "активных задания", "активных заданий")}${
                    overdue.length ? `, ${overdue.length} просрочено` : ""
                  }. Продолжите обучение — прогресс сохраняется автоматически.`
                : "Все задания выполнены. Отличная работа! Загляните в материалы или повторите пройденное."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {next ? (
                <Link
                  href={`/student/card/${next.assignment_student_id}`}
                  className="btn btn-sm bg-white text-[#246bce] hover:bg-[#f4f9ff]"
                >
                  <Play size={14} />
                  {next.progress > 0 ? "Продолжить" : "Начать"} обучение
                </Link>
              ) : (
                <Link href="/levels" className="btn btn-sm bg-white text-[#246bce] hover:bg-[#f4f9ff]">
                  <GraduationCap size={14} /> Выбрать уровень
                </Link>
              )}
              <Link
                href="/student/results"
                className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15"
              >
                <TrendingUp size={14} /> Мой прогресс
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
            <div className="relative h-[92px] w-[92px] shrink-0">
              <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
                <circle cx="46" cy="46" r="38" stroke="rgba(255,255,255,0.18)" strokeWidth="8" fill="none" />
                <circle
                  cx="46"
                  cy="46"
                  r="38"
                  stroke="#9bd7ff"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${(completion / 100) * circumference} ${circumference}`}
                  transform="rotate(-90 46 46)"
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  <p className="text-[19px] font-extrabold leading-none">{completion}%</p>
                  <p className="mt-1 text-[8.5px] font-semibold uppercase tracking-wide text-white/60">
                    прогресс
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              <div>
                <p className="text-[19px] font-extrabold leading-none">{completed.length}</p>
                <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-white/60">
                  выполнено
                </p>
              </div>
              <div>
                <p className="text-[19px] font-extrabold leading-none">
                  {avg === null ? "—" : `${avg}%`}
                </p>
                <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-white/60">
                  средний балл
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Всего заданий", value: rows.length, hint: "от учителя", icon: BookOpen, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Активные", value: active.length, hint: "ждут выполнения", icon: Clock, tone: "bg-[#fff5e6] text-[#d88a1c]" },
          { label: "Выполнено", value: completed.length, hint: "принято учителем", icon: CheckCircle2, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "На проверке", value: checking.length, hint: "скоро будет результат", icon: Sparkles, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${stat.tone}`}>
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[21px] font-extrabold leading-none text-[#29324a]">{stat.value}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#929cb0]">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {typeTiles.map((tile) => {
          const Icon = tile.icon;
          const count = rows.filter((row) => row.type === tile.type).length;
          const activeCount = rows.filter(
            (row) =>
              row.type === tile.type &&
              !["completed", "submitted", "checking"].includes(displayAssignmentStatus(row)),
          ).length;
          return (
            <Link key={tile.type} href={tile.href} className="card card-hover flex items-center gap-3 p-4">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[13px] ${tile.tone}`}>
                <Icon size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-[#29324a]">{tile.label}</p>
                <p className="mt-0.5 text-[10.5px] text-[#929cb0]">
                  {count} всего{activeCount ? ` · ${activeCount} активн.` : ""}
                </p>
              </div>
              <ArrowRight size={14} className="shrink-0 text-[#c3ccdc]" />
            </Link>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Продолжить обучение</h2>
            <Link href="/student/lessons" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Все задания
            </Link>
          </div>
          {active.length === 0 ? (
            <div className="card p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f8f1] text-[#159b6c]">
                <CheckCircle2 size={23} />
              </span>
              <p className="mt-3 text-[15px] font-bold text-[#29324a]">Всё выполнено!</p>
              <p className="mt-1 text-[12px] text-[#929cb0]">
                Новые задания появятся здесь, когда учитель их назначит.
              </p>
              <Link href="/student/results" className="btn btn-soft btn-sm mt-4">
                <TrendingUp size={14} /> Посмотреть результаты
              </Link>
            </div>
          ) : (
            <div className="stagger grid gap-4 sm:grid-cols-2">
              {active.slice(0, 4).map((row) => (
                <StudentAssignmentCard key={row.assignment_student_id} row={row} />
              ))}
            </div>
          )}

          {completed.length > 0 ? (
            <>
              <div className="flex items-center justify-between pt-2">
                <h2 className="section-heading">Последние результаты</h2>
                <Link href="/student/results" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
                  Все результаты
                </Link>
              </div>
              <div className="card divide-y divide-[#f2f5fa] overflow-hidden">
                {completed.slice(0, 3).map((row) => {
                  const percent =
                    row.submission_score !== null && row.submission_max_score
                      ? Math.round((row.submission_score / row.submission_max_score) * 100)
                      : null;
                  return (
                    <Link
                      key={row.assignment_student_id}
                      href={`/student/card/${row.assignment_student_id}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-[#fbfdff]"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e8f8f1] text-[#159b6c]">
                        <CheckCircle2 size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-bold text-[#29324a]">{row.title}</p>
                        <p className="text-[10px] text-[#9aa4b8]">
                          {row.completed_at ? formatDate(row.completed_at) : "выполнено"}
                        </p>
                      </div>
                      <div className="w-[92px]">
                        <ProgressBar value={percent ?? 0} height={5} color="green" />
                        <p className="mt-0.5 text-right text-[8.5px] text-[#a2abbd]">{percent ?? 0}%</p>
                      </div>
                      <span className="text-[11px] font-bold text-[#29324a]">
                        {row.submission_score ?? 0}/{row.submission_max_score ?? 0}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="section-heading">Ближайшие дедлайны</h2>
              <Link href="/student/lessons" className="text-[10.5px] font-semibold text-[#2f80ed] hover:underline">
                Все
              </Link>
            </div>
            {deadlines.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <CalendarDays size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">Ближайших дедлайнов нет</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {deadlines.map((row) => {
                  const isOverdue = row.due_at && new Date(row.due_at).getTime() < Date.now();
                  return (
                    <Link
                      key={row.assignment_student_id}
                      href={`/student/card/${row.assignment_student_id}`}
                      className="flex gap-3 rounded-xl border border-[#edf1f8] p-3 transition hover:border-[#d7e5f8] hover:bg-[#fbfdff]"
                    >
                      <div className="w-9 shrink-0 text-center">
                        <p className={`text-[16px] font-extrabold leading-none ${isOverdue ? "text-[#d45160]" : "text-[#2f80ed]"}`}>
                          {row.due_at ? new Date(row.due_at).getDate() : "—"}
                        </p>
                        <p className="mt-0.5 text-[8px] font-bold uppercase text-[#a2abbd]">
                          {row.due_at
                            ? new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(row.due_at))
                            : ""}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-bold text-[#3a455f]">{row.title}</p>
                        <p className={`text-[9.5px] ${isOverdue ? "text-[#d45160]" : "text-[#9aa4b8]"}`}>
                          {row.due_at ? formatDateTime(row.due_at) : "без срока"} · {row.type === "test" ? "тест" : row.type === "homework" ? "домашка" : "урок"}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="section-heading">Расписание</h2>
              <Link href="/student/schedule" className="text-[10.5px] font-semibold text-[#2f80ed] hover:underline">
                Открыть
              </Link>
            </div>
            {events.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <CalendarDays size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">Событий пока нет</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {events.map((event) => (
                  <div key={event.id} className="rounded-xl border border-[#edf1f8] p-3">
                    <p className="text-[11.5px] font-bold text-[#3a455f]">{event.title}</p>
                    <p className="mt-0.5 text-[9.5px] text-[#9aa4b8]">
                      {formatDateTime(event.starts_at)}
                      {event.group_name ? ` · ${event.group_name}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="section-heading">Уведомления</h2>
              <Link href="/student/notifications" className="text-[10.5px] font-semibold text-[#2f80ed] hover:underline">
                Все
              </Link>
            </div>
            {notifications.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <Bell size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">Пока тихо</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {notifications.map((notification) => (
                  <Link
                    key={notification.id}
                    href={notification.link || "/student/notifications"}
                    className={`flex items-start gap-2.5 rounded-xl p-2.5 transition hover:bg-[#f7faff] ${
                      notification.read ? "" : "bg-[#f7fbff]"
                    }`}
                  >
                    <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${notification.read ? "bg-[#d5ddeb]" : "bg-[#2f80ed]"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-bold text-[#3a455f]">
                        {notification.title}
                      </span>
                      <span className="block truncate text-[10px] text-[#9aa4b8]">
                        {notification.body || relativeTime(notification.created_at)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#dceafa] bg-gradient-to-br from-[#f4faff] to-[#eef7ff] p-4">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#2e5f9e]">
              <GraduationCap size={15} /> Уровни английского
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-[#6d86a6]">
              Узнайте, что входит в каждый уровень CEFR — от A1 до C2.
            </p>
            <Link href="/levels" className="btn btn-soft btn-sm mt-3">
              Смотреть уровни <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
