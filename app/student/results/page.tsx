import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileQuestion,
  FileText,
  FolderOpen,
  GraduationCap,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getStudentAssignments } from "@/lib/queries";
import { LEVELS } from "@/lib/types";
import { formatDate, plural } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { CardTypeIcon, LevelBadge } from "@/components/card-visuals";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мой прогресс и результаты" };

export default async function StudentResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await requireStudent();
  const query = await searchParams;
  const filterType = query.type || "all";

  const rows = getStudentAssignments(user.id);
  const completed = rows.filter((r) => r.status === "completed" || r.submission_status === "completed");
  const inProgress = rows.filter((r) => r.status === "in_progress" || r.progress > 0);

  const scored = completed.filter((r) => r.submission_score !== null && r.submission_max_score);
  const avgScore =
    scored.length > 0
      ? Math.round(
          scored.reduce(
            (sum, r) => sum + ((r.submission_score ?? 0) / (r.submission_max_score ?? 1)) * 100,
            0,
          ) / scored.length,
        )
      : null;

  const filteredRows = filterType === "all" ? rows : rows.filter((r) => r.type === filterType);

  const currentLevel = user.level || "A1";
  const levelIndex = Math.max(
    0,
    LEVELS.findIndex((l) => l.value === currentLevel),
  );
  const levelProgress = Math.min(100, Math.round(((levelIndex + 0.4) / LEVELS.length) * 100));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Обучение"
        title="Мой прогресс и аналитика"
        subtitle="Следите за освоением уровней, результатами домашних заданий и тестов."
        action={
          <Link href="/levels" className="btn btn-secondary btn-sm">
            <GraduationCap size={15} /> Уровни английского
          </Link>
        }
      />

      {/* Hero Level Banner */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#1e5fc4] via-[#2d7be5] to-[#3ca0ff] p-6 text-white sm:p-8 shadow-[0_20px_50px_rgba(45,123,229,0.2)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-[#80cbff]/20 blur-3xl" />

        <div className="relative grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur">
              <Sparkles size={12} /> Ваш текущий уровень
            </span>
            <div className="mt-3 flex items-baseline gap-3">
              <h1 className="text-[40px] font-black tracking-tight sm:text-[48px]">{currentLevel}</h1>
              <p className="text-[16px] font-bold text-[#d2ecff]">
                {LEVELS.find((l) => l.value === currentLevel)?.label || "Начальный уровень"}
              </p>
            </div>
            <p className="mt-2 max-w-lg text-[13px] leading-6 text-white/80">
              Вы успешно продвигаетесь по программе. Выполняйте карточки уроков и домашние задания для перехода на следующий уровень.
            </p>

            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-white/90">
                <span>Прогресс по шкале CEFR</span>
                <span>{levelIndex + 1} из {LEVELS.length} уровней ({levelProgress}%)</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-black/20 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#59f0b5] to-[#4de3a5] transition-all duration-500 shadow-sm"
                  style={{ width: `${levelProgress}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-bold text-white/60">
                {LEVELS.map((lvl, idx) => (
                  <span key={lvl.value} className={idx <= levelIndex ? "text-white font-black" : ""}>
                    {lvl.value}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-white/70">
                <CheckCircle2 size={16} />
                <span className="text-[11px] font-semibold">Сдано работ</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none">{completed.length}</p>
              <p className="mt-1 text-[10.5px] text-white/60">из {rows.length} выданных</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-white/70">
                <Award size={16} />
                <span className="text-[11px] font-semibold">Средний балл</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none">
                {avgScore !== null ? `${avgScore}%` : "—"}
              </p>
              <p className="mt-1 text-[10.5px] text-white/60">по проверкам учителя</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-white/70">
                <Clock size={16} />
                <span className="text-[11px] font-semibold">В процессе</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none">{inProgress.length}</p>
              <p className="mt-1 text-[10.5px] text-white/60">активные материалы</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-white/70">
                <Target size={16} />
                <span className="text-[11px] font-semibold">Точность тестов</span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none">
                {avgScore !== null && avgScore >= 80 ? "Высокая" : avgScore ? "Хорошая" : "—"}
              </p>
              <p className="mt-1 text-[10.5px] text-white/60">стабильный результат</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f8] pb-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "Все карточки" },
              { id: "lesson", label: "Уроки" },
              { id: "homework", label: "Домашние задания" },
              { id: "test", label: "Тесты" },
              { id: "material", label: "Материалы" },
            ].map((f) => (
              <Link
                key={f.id}
                href={`/student/results?type=${f.id}`}
                className={`rounded-xl px-3.5 py-1.5 text-[12px] font-bold transition ${
                  filterType === f.id
                    ? "bg-[#2f80ed] text-white shadow-sm"
                    : "bg-[#f4f7fc] text-[#63708a] hover:bg-[#e9effa]"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>

          <p className="text-[12px] font-semibold text-[#8a96ac]">
            Всего: <b className="text-[#2b354d]">{filteredRows.length}</b> {plural(filteredRows.length, "задание", "задания", "заданий")}
          </p>
        </div>

        {filteredRows.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Заданий в этой категории пока нет"
            description="Новые карточки появятся здесь, как только преподаватель назначит их вам."
            actionHref="/student/lessons"
            actionLabel="Перейти к урокам"
          />
        ) : (
          <div className="card overflow-hidden divide-y divide-[#f1f4f9]">
            <div className="hidden grid-cols-[1.5fr_1fr_1fr_120px_100px] gap-3 bg-[#fbfcff] px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9aa4b8] md:grid">
              <span>Карточка</span>
              <span>Преподаватель</span>
              <span>Статус и прогресс</span>
              <span>Результат</span>
              <span className="text-right">Действие</span>
            </div>

            {filteredRows.map((row) => {
              const percent =
                row.submission_score !== null && row.submission_max_score
                  ? Math.round((row.submission_score / row.submission_max_score) * 100)
                  : null;

              return (
                <div
                  key={row.assignment_student_id}
                  className="grid gap-3 p-4 transition hover:bg-[#fbfdff] md:grid-cols-[1.5fr_1fr_1fr_120px_100px] md:items-center sm:px-5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f0f4fa] text-[#2f80ed]">
                      <CardTypeIcon type={row.type} size={20} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/student/card/${row.assignment_student_id}`}
                          className="truncate text-[13.5px] font-bold text-[#232c43] hover:text-[#2f80ed]"
                        >
                          {row.title}
                        </Link>
                        <LevelBadge level={row.level} />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#8692a7]">
                        {row.section_count} {plural(row.section_count, "раздел", "раздела", "разделов")} · {row.exercise_count} {plural(row.exercise_count, "задание", "задания", "заданий")}
                      </p>
                    </div>
                  </div>

                  <div className="text-[12px] text-[#47536e]">
                    <p className="font-semibold">{row.teacher_name}</p>
                    {row.due_at ? (
                      <p className="mt-0.5 text-[10.5px] text-[#909cb1]">
                        Дедлайн: {formatDate(row.due_at)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={row.status as any} />
                      <span className="text-[11px] font-bold text-[#62708b]">{row.progress}%</span>
                    </div>
                    <div className="mt-1.5 w-full max-w-[140px]">
                      <ProgressBar
                        value={row.progress}
                        height={5}
                        color={row.status === "completed" ? "green" : "blue"}
                      />
                    </div>
                  </div>

                  <div>
                    {percent !== null ? (
                      <div>
                        <span
                          className={`inline-flex rounded-lg px-2 py-0.5 text-[12px] font-extrabold ${
                            percent >= 80
                              ? "bg-[#e8f8f1] text-[#159b6c]"
                              : percent >= 50
                              ? "bg-[#fff7ea] text-[#d98214]"
                              : "bg-[#fff0f2] text-[#e03d52]"
                          }`}
                        >
                          {percent}% ({row.submission_score}/{row.submission_max_score})
                        </span>
                        {row.submission_comment ? (
                          <p className="mt-1 line-clamp-1 text-[10.5px] text-[#8490a6] italic">
                            «{row.submission_comment}»
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-[11.5px] text-[#a4afc2]">—</span>
                    )}
                  </div>

                  <div className="text-right">
                    <Link
                      href={`/student/card/${row.assignment_student_id}`}
                      className="btn btn-soft btn-sm"
                    >
                      {row.status === "completed" ? "Просмотр" : "Открыть"} <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
