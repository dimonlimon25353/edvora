import Link from "next/link";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  KeyRound,
  Layers3,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { getTeacherCardStats, getTeacherGroups } from "@/lib/queries";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { formatDate, plural } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { ProfileForm, PasswordForm } from "@/components/profile-forms";
import { ProgressBar } from "@/components/ui/progress-bar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Настройки" };

export default async function TeacherSettingsPage() {
  const user = await requireTeacher();
  const stats = getTeacherCardStats(user.id);
  const groups = getTeacherGroups(user.id).slice(0, 4);
  const verification = getTeacherVerification(user.id);

  const teacher = get<{ specialization: string }>(
    "SELECT COALESCE(specialization, '') AS specialization FROM teachers WHERE user_id = ?",
    [user.id],
  ) ?? { specialization: "" };

  const recentStudents = all<{
    id: string;
    name: string;
    email: string;
    avatar_url: string;
    level: string;
    created_at: string;
  }>(
    `SELECT u.id, u.name, u.email, COALESCE(p.avatar_url, '') AS avatar_url,
            COALESCE(st.level, 'A1') AS level, ts.created_at
       FROM teacher_students ts
       JOIN users u ON u.id = ts.student_id
       JOIN students st ON st.user_id = u.id
       LEFT JOIN profiles p ON p.user_id = u.id
      WHERE ts.teacher_id = ?
      ORDER BY ts.created_at DESC LIMIT 5`,
    [user.id],
  );

  const avg = stats.avgScore === null ? null : Math.round(stats.avgScore);
  const completion = stats.assignments
    ? Math.min(100, Math.round(((stats.assignments - stats.overdue) / stats.assignments) * 100))
    : 0;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#1f63c9] via-[#2f80ed] to-[#4b9cf5] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#9bd7ff]/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar
            name={user.name}
            src={user.avatar_url}
            size={84}
            className="ring-4 ring-white/25"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/60">
              Кабинет учителя
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="mt-1 text-[27px] font-extrabold tracking-[-0.045em] sm:text-[32px]">
                {user.name}
              </h1>
              {verification.status === "passed" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100 ring-1 ring-emerald-400/40">
                  <ShieldCheck size={13} /> Native C2 Verified
                </span>
              ) : (
                <Link
                  href="/teacher/verification"
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-100 ring-1 ring-amber-400/40 hover:bg-amber-400/35"
                >
                  <ShieldCheck size={13} /> Проверка квалификации
                </Link>
              )}
            </div>
            <p className="mt-1 text-[12px] text-white/70">
              {teacher.specialization || "Преподаватель английского языка"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <Mail size={12} /> {user.email}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/40" />
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={12} /> с {formatDate(user.created_at)}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "учеников", value: stats.students },
              { label: "карточек", value: stats.cards },
              { label: "средний балл", value: avg === null ? "—" : `${avg}%` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-center backdrop-blur"
              >
                <p className="text-[19px] font-extrabold leading-none">
                  {item.value}
                </p>
                <p className="mt-1 text-[8.5px] font-semibold uppercase tracking-wide text-white/60">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <a href="#edit" className="btn btn-sm bg-white !text-[#1f63c9] hover:bg-[#f4f9ff] font-bold shadow-sm">
            <UserRound size={14} className="text-[#1f63c9]" /> Редактировать профиль
          </a>
          <a
            href="#password"
            className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15"
          >
            <KeyRound size={14} /> Сменить пароль
          </a>
          <Link
            href="/teacher/statistics"
            className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15"
          >
            <BarChart3 size={14} /> Статистика
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Ученики", value: stats.students, icon: Users, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Группы", value: stats.groups, icon: UsersRound, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
          { label: "Опубликовано", value: stats.published, icon: Layers3, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "На проверке", value: stats.pending, icon: CheckCircle2, tone: "bg-[#fff5e6] text-[#d88a1c]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone}`}>
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[20px] font-extrabold leading-none text-[#29324a]">
                  {item.value}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-[#929cb0]">
                  {item.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`grid h-9 w-9 place-items-center rounded-xl ${
                  verification.status === "passed"
                    ? "bg-emerald-50 text-emerald-600"
                    : verification.isOnCooldown
                    ? "bg-amber-50 text-amber-700"
                    : "bg-[#eaf3ff] text-[#2f80ed]"
                }`}>
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[#29324a]">
                    Квалификация преподавателя
                  </h2>
                  <p className="text-[11px] text-[#929cb0]">
                    Подтверждение уровня владения английским языком
                  </p>
                </div>
              </div>

              {verification.status === "passed" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 size={13} /> Сдано (Native C2)
                </span>
              ) : verification.isOnCooldown ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                  Кулдаун 7 дней
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                  Требуется проверка
                </span>
              )}
            </div>

            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-[13px] text-slate-600">
              {verification.status === "passed" ? (
                <p>
                  Ваш уровень подтверждён на высшем уровне <strong>Native (C2)</strong>. Результат теста: <strong>{verification.score} из 20</strong> баллов. Вам доступны все возможности создания карточек и проведения уроков.
                </p>
              ) : verification.isOnCooldown ? (
                <div>
                  <p className="text-amber-900">
                    Предыдущая попытка теста не набрала проходной балл (16 из 20).
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    Повторное прохождение откроется через: <span className="text-amber-700">{verification.cooldownRemainingFormatted}</span>.
                  </p>
                </div>
              ) : (
                <p>
                  Для подтверждения статуса учителя необходимо пройти <strong>тест из 20 вопросов за 10 минут</strong>. Проходной балл: 16 из 20 (80%).
                </p>
              )}
            </div>

            {verification.status === "passed" && (
              <div className="mt-4 flex justify-end">
                <Link
                  href="/teacher/verification?test=1"
                  className="btn btn-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Пройти тест (20 вопросов, 10 мин)
                </Link>
              </div>
            )}
            {verification.status !== "passed" && !verification.isOnCooldown && (
              <div className="mt-4 flex justify-end">
                <Link
                  href="/teacher/verification"
                  className="btn btn-sm btn-primary"
                >
                  Пройти тестирование (10 мин)
                </Link>
              </div>
            )}
            {verification.isOnCooldown && (
              <div className="mt-4 flex justify-end">
                <Link
                  href="/teacher/verification"
                  className="btn btn-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  Подробнее о кулдауне
                </Link>
              </div>
            )}
          </div>

          <div id="edit" className="card scroll-mt-24 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#29324a]">
                  Профиль учителя
                </h2>
                <p className="text-[11px] text-[#929cb0]">
                  Как вас видят ученики в кабинете и заданиях
                </p>
              </div>
            </div>
            <div className="mt-5">
              <ProfileForm user={user} specialization={teacher.specialization} />
            </div>
          </div>

          <div id="password" className="card scroll-mt-24 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f0eeff] text-[#6f5ce8]">
                <KeyRound size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#29324a]">
                  Пароль и безопасность
                </h2>
                <p className="text-[11px] text-[#929cb0]">
                  Регулярно меняйте пароль и не передавайте его ученикам
                </p>
              </div>
            </div>
            <div className="mt-5">
              <PasswordForm />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e8f8f1] text-[#159b6c]">
                <BarChart3 size={18} />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#29324a]">
                Итоги обучения
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-[10.5px] font-semibold text-[#7c879f]">
                  <span>Средний результат учеников</span>
                  <span>{avg === null ? "—" : `${avg}%`}</span>
                </div>
                <ProgressBar value={avg ?? 0} className="mt-1.5" color="green" />
              </div>
              <div>
                <div className="flex justify-between text-[10.5px] font-semibold text-[#7c879f]">
                  <span>Выдачи без просрочки</span>
                  <span>{completion}%</span>
                </div>
                <ProgressBar value={completion} className="mt-1.5" color="blue" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#f7faff] p-3">
                  <p className="text-[18px] font-extrabold text-[#29324a]">
                    {stats.assignments}
                  </p>
                  <p className="text-[9.5px] text-[#929cb0]">выдач карточек</p>
                </div>
                <div className="rounded-xl bg-[#f7faff] p-3">
                  <p className="text-[18px] font-extrabold text-[#29324a]">
                    {stats.groups}
                  </p>
                  <p className="text-[9.5px] text-[#929cb0]">групп</p>
                </div>
              </div>
              <Link href="/teacher/statistics" className="btn btn-secondary btn-sm w-full">
                Подробная статистика
              </Link>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
                  <Users size={18} />
                </span>
                <h2 className="text-[14.5px] font-bold text-[#29324a]">
                  Новые ученики
                </h2>
              </div>
              <Link
                href="/teacher/students"
                className="text-[10.5px] font-semibold text-[#2f80ed] hover:underline"
              >
                Все
              </Link>
            </div>
            {recentStudents.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <Users size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">
                  Добавьте первого ученика
                </p>
                <Link href="/teacher/students" className="btn btn-soft btn-sm mt-3">
                  Добавить ученика
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {recentStudents.map((student) => (
                  <Link
                    key={student.id}
                    href={`/teacher/students/${student.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-[#edf1f8] p-2.5 transition hover:border-[#d7e5f8] hover:bg-[#fbfdff]"
                  >
                    <Avatar
                      name={student.name}
                      src={student.avatar_url}
                      size={32}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-bold text-[#3a455f]">
                        {student.name}
                      </p>
                      <p className="truncate text-[9.5px] text-[#9aa4b8]">
                        {student.email}
                      </p>
                    </div>
                    <span className="badge badge-gray shrink-0">
                      {student.level}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f0eeff] text-[#6f5ce8]">
                  <UsersRound size={18} />
                </span>
                <h2 className="text-[14.5px] font-bold text-[#29324a]">
                  Мои группы
                </h2>
              </div>
              <Link
                href="/teacher/groups"
                className="text-[10.5px] font-semibold text-[#2f80ed] hover:underline"
              >
                Все
              </Link>
            </div>
            {groups.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <UsersRound size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] text-[#8b96ac]">
                  Групп пока нет
                </p>
                <Link href="/teacher/groups" className="btn btn-soft btn-sm mt-3">
                  Создать группу
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {groups.map((group) => (
                  <Link
                    key={group.id}
                    href={`/teacher/groups/${group.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-[#edf1f8] p-2.5 transition hover:border-[#d7e5f8] hover:bg-[#fbfdff]"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f0eeff] text-[10px] font-extrabold text-[#6f5ce8]">
                      {group.level}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-bold text-[#3a455f]">
                        {group.name}
                      </p>
                      <p className="text-[9.5px] text-[#9aa4b8]">
                        {group.member_count}{" "}
                        {plural(group.member_count, "ученик", "ученика", "учеников")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e7f9fc] text-[#1597aa]">
                <ShieldCheck size={18} />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#29324a]">
                Аккаунт
              </h2>
            </div>
            <div className="mt-4 space-y-2.5 text-[11.5px]">
              {[
                { label: "Email", value: user.email },
                { label: "Роль", value: "Учитель" },
                { label: "Специализация", value: teacher.specialization || "не указана" },
                { label: "Регистрация", value: formatDate(user.created_at) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <span className="text-[#929cb0]">{row.label}</span>
                  <span className="truncate font-semibold text-[#3a455f]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#dceafa] bg-gradient-to-br from-[#f4faff] to-[#eef7ff] p-4">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#2e5f9e]">
              <Sparkles size={15} /> Всё под контролем
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-[#6d86a6]">
              Карточки, ученики и группы управляются из одного кабинета. Данные
              видны только вам и вашим ученикам.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/teacher/cards/new" className="btn btn-primary btn-sm">
                <BookOpen size={13} /> Создать карточку
              </Link>
              <Link href="/teacher/review" className="btn btn-secondary btn-sm">
                <Bell size={13} /> Проверить работы
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
