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
      <div className="rounded-xl border border-[#e5dfd3] bg-white p-6 shadow-xs sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a7369]">
              {date}
            </p>
            <h1 className="mt-1.5 font-serif text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917] sm:text-[34px]">
              Привет, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-2 max-w-xl text-[14px] leading-6 text-[#5c564e]">
              {active.length > 0
                ? `У вас ${active.length} ${plural(active.length, "активное задание", "активных задания", "активных заданий")}${
                    overdue.length ? `, ${overdue.length} просрочено` : ""
                  }. Продолжите обучение — прогресс сохраняется автоматически.`
                : "Все задания выполнены. Отличная работа! Загляните в материалы или повторите пройденное."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {next ? (
                <Link
                  href={`/student/card/${next.assignment_student_id}`}
                  className="btn btn-primary btn-sm"
                >
                  <Play size={14} />
                  {next.progress > 0 ? "Продолжить" : "Начать"} обучение
                </Link>
              ) : (
                <Link href="/levels" className="btn btn-primary btn-sm">
                  <GraduationCap size={14} /> Выбрать уровень
                </Link>
              )}
              <Link
                href="/student/results"
                className="btn btn-secondary btn-sm"
              >
                <TrendingUp size={14} /> Мой прогресс
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-xl border border-[#e5dfd3] bg-[#faf7f2] p-4">
            <div className="relative h-[88px] w-[88px] shrink-0">
              <svg width="88" height="88" viewBox="0 0 92 92" aria-hidden="true">
                <circle cx="46" cy="46" r="38" stroke="#e5dfd3" strokeWidth="7" fill="none" />
                <circle
                  cx="46"
                  cy="46"
                  r="38"
                  stroke="#1b4332"
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${(completion / 100) * circumference} ${circumference}`}
                  transform="rotate(-90 46 46)"
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  <p className="font-mono text-[18px] font-bold leading-none text-[#1a1917]">{completion}%</p>
                  <p className="mt-1 text-[8.5px] font-semibold uppercase tracking-wide text-[#7a7369]">
                    прогресс
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              <div>
                <p className="font-mono text-[19px] font-bold leading-none text-[#1a1917]">{completed.length}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a7369]">
                  выполнено
                </p>
              </div>
              <div>
                <p className="font-mono text-[19px] font-bold leading-none text-[#1a1917]">
                  {avg === null ? "—" : `${avg}%`}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a7369]">
                  средний балл
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Сводка показателей без цветных шаблонных квадратиков */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#e5dfd3] rounded-xl border border-[#e5dfd3] bg-white sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: "Всего заданий", value: rows.length, hint: "от учителя" },
          { label: "Активные", value: active.length, hint: "ждут выполнения" },
          { label: "Выполнено", value: completed.length, hint: "принято учителем" },
          { label: "На проверке", value: checking.length, hint: "скоро результат" },
        ].map((stat) => (
          <div key={stat.label} className="px-5 py-4">
            <p className="font-serif text-[26px] font-semibold leading-none text-[#1a1917]">{stat.value}</p>
            <p className="mt-1.5 text-[12px] font-semibold text-[#5c564e]">{stat.label}</p>
            <p className="mt-0.5 text-[11px] text-[#8d867b]">{stat.hint}</p>
          </div>
        ))}
      </div>

      {/* Разделы обучения в едином строгом стиле */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {typeTiles.map((tile) => {
          const Icon = tile.icon;
          const count = rows.filter((row) => row.type === tile.type).length;
          const activeCount = rows.filter(
            (row) =>
              row.type === tile.type &&
              !["completed", "submitted", "checking"].includes(displayAssignmentStatus(row)),
          ).length;
          return (
            <Link
              key={tile.type}
              href={tile.href}
              className="group flex items-center gap-3 rounded-xl border border-[#e5dfd3] bg-white px-4 py-3.5 transition hover:border-[#cfc6b5] hover:bg-[#faf7f2]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f2ede4] text-[#1b4332]">
                <Icon size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#1a1917]">{tile.label}</p>
                <p className="mt-0.5 text-[11px] text-[#7a7369]">
                  {count} всего{activeCount ? ` · ${activeCount} активн.` : ""}
                </p>
              </div>
              <ArrowRight size={14} className="shrink-0 text-[#a39b8e] transition group-hover:translate-x-0.5 group-hover:text-[#1b4332]" />
            </Link>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-[20px] font-semibold text-[#1a1917]">Продолжить обучение</h2>
            <Link href="/student/lessons" className="text-[12px] font-semibold text-[#1b4332] hover:underline">
              Все задания
            </Link>
          </div>
          {active.length === 0 ? (
            <div className="rounded-xl border border-[#e5dfd3] bg-white p-7 text-center">
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#e9f2ed] text-[#1b6b46]">
                <CheckCircle2 size={21} />
              </span>
              <p className="mt-3 font-serif text-[18px] font-semibold text-[#1a1917]">Всё выполнено</p>
              <p className="mt-1 text-[13px] text-[#6e685f]">
                Новые задания появятся здесь, когда учитель их назначит.
              </p>
              <Link href="/student/results" className="btn btn-secondary btn-sm mt-4">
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
                <h2 className="font-serif text-[20px] font-semibold text-[#1a1917]">Последние результаты</h2>
                <Link href="/student/results" className="text-[12px] font-semibold text-[#1b4332] hover:underline">
                  Все результаты
                </Link>
              </div>
              <div className="divide-y divide-[#efeae0] overflow-hidden rounded-xl border border-[#e5dfd3] bg-white">
                {completed.slice(0, 3).map((row) => {
                  const percent =
                    row.submission_score !== null && row.submission_max_score
                      ? Math.round((row.submission_score / row.submission_max_score) * 100)
                      : null;
                  return (
                    <Link
                      key={row.assignment_student_id}
                      href={`/student/card/${row.assignment_student_id}`}
                      className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#faf7f2]"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e9f2ed] text-[#1b6b46]">
                        <CheckCircle2 size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-[#1a1917]">{row.title}</p>
                        <p className="text-[11px] text-[#7a7369]">
                          {row.completed_at ? formatDate(row.completed_at) : "выполнено"}
                        </p>
                      </div>
                      <div className="w-[92px]">
                        <ProgressBar value={percent ?? 0} height={5} color="green" />
                        <p className="mt-0.5 text-right font-mono text-[10px] text-[#7a7369]">{percent ?? 0}%</p>
                      </div>
                      <span className="font-mono text-[12px] font-bold text-[#1a1917]">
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
          <div className="rounded-xl border border-[#e5dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#1a1917]">Ближайшие дедлайны</h2>
              <Link href="/student/lessons" className="text-[11.5px] font-semibold text-[#1b4332] hover:underline">
                Все
              </Link>
            </div>
            {deadlines.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#dcd4c6] bg-[#faf7f2] p-4 text-center">
                <CalendarDays size={18} className="mx-auto text-[#8d867b]" />
                <p className="mt-1.5 text-[12px] text-[#6e685f]">Ближайших дедлайнов нет</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {deadlines.map((row) => {
                  const isOverdue = row.due_at && new Date(row.due_at).getTime() < Date.now();
                  return (
                    <Link
                      key={row.assignment_student_id}
                      href={`/student/card/${row.assignment_student_id}`}
                      className="flex gap-3 rounded-lg border border-[#e5dfd3] p-3 transition hover:bg-[#faf7f2]"
                    >
                      <div className="w-9 shrink-0 text-center">
                        <p className={`font-mono text-[16px] font-bold leading-none ${isOverdue ? "text-[#b9382c]" : "text-[#1b4332]"}`}>
                          {row.due_at ? new Date(row.due_at).getDate() : "—"}
                        </p>
                        <p className="mt-0.5 text-[9px] font-bold uppercase text-[#7a7369]">
                          {row.due_at
                            ? new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(row.due_at))
                            : ""}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-bold text-[#1a1917]">{row.title}</p>
                        <p className={`text-[10.5px] ${isOverdue ? "text-[#b9382c]" : "text-[#7a7369]"}`}>
                          {row.due_at ? formatDateTime(row.due_at) : "без срока"} · {row.type === "test" ? "тест" : row.type === "homework" ? "домашка" : "урок"}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#e5dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#1a1917]">Расписание</h2>
              <Link href="/student/schedule" className="text-[11.5px] font-semibold text-[#1b4332] hover:underline">
                Открыть
              </Link>
            </div>
            {events.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#dcd4c6] bg-[#faf7f2] p-4 text-center">
                <CalendarDays size={18} className="mx-auto text-[#8d867b]" />
                <p className="mt-1.5 text-[12px] text-[#6e685f]">Событий пока нет</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {events.map((event) => (
                  <div key={event.id} className="rounded-lg border border-[#e5dfd3] p-3">
                    <p className="text-[12.5px] font-bold text-[#1a1917]">{event.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-[#7a7369]">
                      {formatDateTime(event.starts_at)}
                      {event.group_name ? ` · ${event.group_name}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#e5dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#1a1917]">Уведомления</h2>
              <Link href="/student/notifications" className="text-[11.5px] font-semibold text-[#1b4332] hover:underline">
                Все
              </Link>
            </div>
            {notifications.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#dcd4c6] bg-[#faf7f2] p-4 text-center">
                <Bell size={18} className="mx-auto text-[#8d867b]" />
                <p className="mt-1.5 text-[12px] text-[#6e685f]">Пока тихо</p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {notifications.map((notification) => (
                  <Link
                    key={notification.id}
                    href={notification.link || "/student/notifications"}
                    className={`flex items-start gap-2.5 rounded-lg p-2.5 transition hover:bg-[#faf7f2] ${
                      notification.read ? "" : "bg-[#f4f1ea]"
                    }`}
                  >
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${notification.read ? "bg-[#cfc6b5]" : "bg-[#1b4332]"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-bold text-[#1a1917]">
                        {notification.title}
                      </span>
                      <span className="block truncate text-[11px] text-[#7a7369]">
                        {notification.body || relativeTime(notification.created_at)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#dcd4c6] bg-[#f2ede4] p-4">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#1a1917]">
              <GraduationCap size={16} className="text-[#1b4332]" /> Уровни английского
            </div>
            <p className="mt-1.5 text-[12px] leading-5 text-[#5c564e]">
              Узнайте, что входит в каждый уровень CEFR — от A1 до C2.
            </p>
            <Link href="/levels" className="btn btn-secondary btn-sm mt-3">
              Смотреть уровни <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
