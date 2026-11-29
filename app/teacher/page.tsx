import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileQuestion,
  FileText,
  FolderOpen,
  Layers3,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all } from "@/lib/db";
import { getTeacherCardStats } from "@/lib/queries";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { formatDate, formatDateTime, percent, plural } from "@/lib/utils";
import { StatCard } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { CardCover, LevelBadge } from "@/components/card-visuals";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";
export const metadata = { title: "Главная" };

export default async function TeacherDashboard() {
  const user = await requireTeacher();
  const stats = getTeacherCardStats(user.id);
  const verification = getTeacherVerification(user.id);

  const recentCards = all<{
    id: string;
    title: string;
    cover_url: string;
    type: string;
    level: string;
    status: string;
    updated_at: string;
  }>(
    "SELECT id, title, cover_url, type, level, status, updated_at FROM cards WHERE teacher_id = ? ORDER BY updated_at DESC LIMIT 3",
    [user.id],
  );

  const pending = all<{
    submission_id: string;
    submitted_at: string;
    score: number | null;
    max_score: number;
    status: string;
    student_name: string;
    card_title: string;
    card_level: string;
    card_type: string;
  }>(
    `SELECT sub.id AS submission_id, sub.submitted_at, sub.score, sub.max_score, sub.status,
            u.name AS student_name, c.title AS card_title, c.level AS card_level, c.type AS card_type
       FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       JOIN cards c ON c.id = a.card_id
       JOIN users u ON u.id = sub.student_id
      WHERE a.teacher_id = ? AND sub.status IN ('submitted', 'checking')
      ORDER BY sub.submitted_at ASC LIMIT 4`,
    [user.id],
  );

  const events = all<{
    id: string;
    title: string;
    starts_at: string;
    group_name: string | null;
  }>(
    `SELECT e.id, e.title, e.starts_at, g.name AS group_name
       FROM schedule_events e LEFT JOIN groups g ON g.id = e.group_id
      WHERE e.teacher_id = ? AND e.starts_at >= ?
      ORDER BY e.starts_at ASC LIMIT 3`,
    [user.id, new Date().toISOString()],
  );

  const avgPercent = stats.avgScore === null ? null : Math.round(stats.avgScore);
  const date = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      {verification.status !== "passed" && (
        verification.isOnCooldown ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-amber-200 bg-amber-50/90 p-5 text-amber-950 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-800">
                <Clock size={22} />
              </div>
              <div>
                <h3 className="font-bold text-[15px]">Подтверждение квалификации на паузе (кулдаун)</h3>
                <p className="text-[13px] text-amber-800/90">
                  Предыдущая попытка теста Native C2 не была завершена успешно. Повторная попытка откроется через {verification.cooldownRemainingFormatted}.
                </p>
              </div>
            </div>
            <Link href="/teacher/verification" className="btn btn-sm bg-amber-900 text-white hover:bg-amber-950">
              Подробнее
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-blue-200 bg-blue-50/90 p-5 text-blue-950 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-100 text-[#2f80ed]">
                <ShieldAlert size={22} />
              </div>
              <div>
                <h3 className="font-bold text-[15px]">Пройдите верификацию преподавателя (20 вопросов, 10 минут)</h3>
                <p className="text-[13px] text-blue-800/90">
                  Для подтверждения статуса учителя необходимо пройти тест на знание языка на уровне носителя (Native C2).
                </p>
              </div>
            </div>
            <Link href="/teacher/verification" className="btn btn-sm bg-[#2f80ed] text-white hover:bg-[#256ecf]">
              Пройти тест (10 мин) <ArrowRight size={14} />
            </Link>
          </div>
        )
      )}

      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2f80ed] via-[#2b7be7] to-[#1f63c9] p-6 text-white sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-xl" />
        <div className="pointer-events-none absolute bottom-[-60px] left-1/3 h-44 w-44 rounded-full bg-[#7fc4ff]/20 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/65">
                {date}
              </p>
              {verification.status === "passed" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-sm">
                  <ShieldCheck size={12} /> Native C2
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-[28px] font-extrabold tracking-[-0.04em] sm:text-[32px]">
              Здравствуйте, {user.name.split(" ")[0]}!
            </h1>
            <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-white/75">
              {stats.pending > 0
                ? `У вас ${stats.pending} ${plural(stats.pending, "работа", "работы", "работ")} на проверке.`
                : "Все работы проверены. Самое время создать новый урок."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/teacher/cards/new" className="btn btn-sm bg-white text-[#246bce] hover:bg-[#f4f9ff]">
                <Plus size={15} /> Создать карточку
              </Link>
              <Link href="/teacher/review" className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15">
                <ClipboardCheck size={15} /> Проверить работы
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/12 px-4 py-3 backdrop-blur">
              <p className="text-[21px] font-extrabold leading-none">{stats.students}</p>
              <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-wide text-white/65">учеников</p>
            </div>
            <div className="rounded-xl bg-white/12 px-4 py-3 backdrop-blur">
              <p className="text-[21px] font-extrabold leading-none">{stats.cards}</p>
              <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-wide text-white/65">карточек</p>
            </div>
            <div className="rounded-xl bg-white/12 px-4 py-3 backdrop-blur">
              <p className="text-[21px] font-extrabold leading-none">{stats.groups}</p>
              <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-wide text-white/65">групп</p>
            </div>
            <div className="rounded-xl bg-white/12 px-4 py-3 backdrop-blur">
              <p className="text-[21px] font-extrabold leading-none">{avgPercent === null ? "—" : `${avgPercent}%`}</p>
              <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-wide text-white/65">средний балл</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Мои ученики" value={stats.students} hint="привязаны к вашему аккаунту" icon={Users} tone="blue" delay={0} />
        <StatCard label="Карточки" value={stats.cards} hint={`${stats.published} опубликовано`} icon={Layers3} tone="violet" delay={50} />
        <StatCard label="На проверке" value={stats.pending} hint="работы ждут проверки" icon={ClipboardCheck} tone="amber" delay={100} />
        <StatCard label="Просрочено" value={stats.overdue} hint="задания с истёкшим сроком" icon={Clock} tone="red" delay={150} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { href: "/teacher/cards/new?type=lesson", icon: BookOpen, label: "Новый урок", text: "Секции и интерактивные задания", tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { href: "/teacher/cards/new?type=homework", icon: FileText, label: "Домашняя работа", text: "Задания для самостоятельной работы", tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { href: "/teacher/cards/new?type=test", icon: FileQuestion, label: "Новый тест", text: "Автопроверка и результаты", tone: "bg-[#f0eeff] text-[#6f5ce8]" },
          { href: "/teacher/cards/new?type=material", icon: FolderOpen, label: "Материал", text: "Файлы, ссылки и заметки", tone: "bg-[#fff5e6] text-[#d88a1c]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="card card-hover flex items-center gap-3 p-4">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[13px] ${item.tone}`}>
                <Icon size={20} />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#29324a]">{item.label}</p>
                <p className="mt-0.5 text-[10.5px] text-[#929cb0]">{item.text}</p>
              </div>
              <ArrowRight size={14} className="ml-auto shrink-0 text-[#c3ccdc]" />
            </Link>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Последние карточки</h2>
            <Link href="/teacher/cards" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Все карточки
            </Link>
          </div>
          {recentCards.length === 0 ? (
            <EmptyState
              icon={Layers3}
              title="Карточек пока нет"
              description="Создайте первый урок, домашнюю работу, тест или материал — и он появится здесь."
              actionHref="/teacher/cards/new"
              actionLabel="Создать карточку"
            />
          ) : (
            <div className="space-y-2.5">
              {recentCards.map((card) => (
                <Link key={card.id} href={`/teacher/cards/${card.id}`} className="card card-hover flex items-center gap-3 p-3">
                  <CardCover cover={card.cover_url} type={card.type} level={card.level} className="h-[62px] w-[86px] shrink-0 rounded-xl" iconSize={20} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <LevelBadge level={card.level} />
                      <StatusBadge status={card.status} />
                    </div>
                    <p className="mt-1 truncate text-[12.5px] font-bold text-[#29324a]">{card.title}</p>
                    <p className="text-[10px] text-[#a2abbd]">Изменена {formatDate(card.updated_at)}</p>
                  </div>
                  <ArrowRight size={15} className="shrink-0 text-[#c3ccdc]" />
                </Link>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <h2 className="section-heading">Работы на проверке</h2>
            <Link href="/teacher/review" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Все работы
            </Link>
          </div>
          {pending.length === 0 ? (
            <div className="card p-5 text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-[#e8f8f1] text-[#159b6c]">
                <CheckCircle2 size={19} />
              </span>
              <p className="mt-2 text-[13px] font-bold text-[#29324a]">Всё проверено</p>
              <p className="mt-1 text-[11.5px] text-[#929cb0]">Новые отправленные работы появятся здесь.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pending.map((row) => (
                <Link key={row.submission_id} href={`/teacher/review/${row.submission_id}`} className="card card-hover flex items-center gap-3 p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#fff5e6] text-[#d88a1c]">
                    <ClipboardCheck size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold text-[#29324a]">{row.student_name}</p>
                    <p className="truncate text-[10.5px] text-[#929cb0]">{row.card_title}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={row.status} />
                    <p className="mt-1 text-[9.5px] text-[#a2abbd]">{formatDate(row.submitted_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="section-heading">Ближайшие события</h2>
              <Link href="/teacher/schedule" className="text-[11px] font-semibold text-[#2f80ed] hover:underline">
                Расписание
              </Link>
            </div>
            {events.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <CalendarDays size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">Событий пока нет</p>
                <Link href="/teacher/schedule" className="text-[11px] font-semibold text-[#2f80ed] hover:underline">
                  Добавить событие
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {events.map((event) => (
                  <div key={event.id} className="flex gap-3 rounded-xl border border-[#edf1f8] p-3">
                    <div className="w-9 shrink-0 text-center">
                      <p className="text-[16px] font-extrabold leading-none text-[#2f80ed]">
                        {new Date(event.starts_at).getDate()}
                      </p>
                      <p className="mt-0.5 text-[8px] font-bold uppercase text-[#a2abbd]">
                        {new Intl.DateTimeFormat("ru-RU", { month: "short" }).format(new Date(event.starts_at))}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-bold text-[#3a455f]">{event.title}</p>
                      <p className="text-[9.5px] text-[#9aa4b8]">
                        {formatDateTime(event.starts_at)}{event.group_name ? ` · ${event.group_name}` : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f0eeff] text-[#6f5ce8]">
                <BarChart3 size={16} />
              </span>
              <h2 className="text-[13.5px] font-bold text-[#29324a]">Прогресс учеников</h2>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-[10.5px] font-semibold text-[#7c879f]">
                  <span>Средний результат</span>
                  <span>{avgPercent === null ? "—" : `${avgPercent}%`}</span>
                </div>
                <ProgressBar value={avgPercent ?? 0} className="mt-1.5" color="green" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#f7faff] p-3">
                  <p className="text-[18px] font-extrabold text-[#29324a]">{stats.assignments}</p>
                  <p className="text-[9.5px] text-[#929cb0]">выдач карточек</p>
                </div>
                <div className="rounded-xl bg-[#f7faff] p-3">
                  <p className="text-[18px] font-extrabold text-[#29324a]">{stats.groups}</p>
                  <p className="text-[9.5px] text-[#929cb0]">групп</p>
                </div>
              </div>
              <Link href="/teacher/statistics" className="btn btn-secondary btn-sm w-full">
                Открыть статистику <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[#dceafa] bg-gradient-to-br from-[#f4faff] to-[#eef7ff] p-4">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#2e5f9e]">
              <Sparkles size={15} /> Начните с простого
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-[#6d86a6]">
              Создайте карточку урока, добавьте 2–3 секции и назначьте её ученику.
              Всё остальное появится в процессе.
            </p>
            <Link href="/teacher/cards/new" className="btn btn-primary btn-sm mt-3">
              <Plus size={14} /> Создать карточку
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
