import Link from "next/link";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flame,
  GraduationCap,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  Users,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { formatDate, plural } from "@/lib/utils";
import { levelLabel } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { ProfileForm, PasswordForm } from "@/components/profile-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Профиль" };

export default async function StudentProfilePage() {
  const user = await requireStudent();

  const stats = get<{
    assigned: number;
    completed: number;
    avg_score: number | null;
    groups: number;
    teachers: number;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
         WHERE ast.student_id = ?) AS assigned,
       (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
         WHERE ast.student_id = ? AND ast.status = 'completed') AS completed,
       (SELECT AVG(sub.score * 100.0 / NULLIF(sub.max_score, 0))
          FROM submissions sub JOIN assignments a ON a.id = sub.assignment_id
         WHERE sub.student_id = ? AND sub.score IS NOT NULL AND sub.max_score > 0) AS avg_score,
       (SELECT COUNT(*) FROM group_members gm WHERE gm.student_id = ?) AS groups,
       (SELECT COUNT(*) FROM teacher_students ts WHERE ts.student_id = ?) AS teachers`,
    [user.id, user.id, user.id, user.id, user.id],
  ) ?? { assigned: 0, completed: 0, avg_score: null, groups: 0, teachers: 0 };

  const teachers = all<{
    id: string;
    name: string;
    email: string;
    avatar_url: string;
    specialization: string;
  }>(
    `SELECT u.id, u.name, u.email, COALESCE(p.avatar_url, '') AS avatar_url,
            COALESCE(t.specialization, '') AS specialization
       FROM teacher_students ts
       JOIN users u ON u.id = ts.teacher_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN teachers t ON t.user_id = u.id
      WHERE ts.student_id = ?
      ORDER BY u.name COLLATE NOCASE`,
    [user.id],
  );

  const avg = stats.avg_score === null ? null : Math.round(stats.avg_score);
  const completion = stats.assigned
    ? Math.round((stats.completed / stats.assigned) * 100)
    : 0;

  const achievements = [
    {
      title: "Первый шаг",
      description: "Получить первое задание от учителя",
      earned: stats.assigned > 0,
      icon: Target,
      tone: "bg-[#eaf3ff] text-[#2f80ed]",
    },
    {
      title: "В ритме",
      description: "Выполнить 5 работ",
      earned: stats.completed >= 5,
      icon: Flame,
      tone: "bg-[#fff5e6] text-[#d88a1c]",
    },
    {
      title: "Отличник",
      description: "Средний результат 80% и выше",
      earned: (avg ?? 0) >= 80,
      icon: Award,
      tone: "bg-[#f0eeff] text-[#6f5ce8]",
    },
    {
      title: "Без хвостов",
      description: "Закрыть все назначенные работы",
      earned: stats.assigned > 0 && stats.completed === stats.assigned,
      icon: CheckCircle2,
      tone: "bg-[#e8f8f1] text-[#159b6c]",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2f80ed] via-[#2b7be7] to-[#1c5bbd] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-[#7fc4ff]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar
            name={user.name}
            src={user.avatar_url}
            size={84}
            className="ring-4 ring-white/25"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/60">
              Профиль ученика
            </p>
            <h1 className="mt-1 text-[27px] font-extrabold tracking-[-0.045em] sm:text-[32px]">
              {user.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <Mail size={12} /> {user.email}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/40" />
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={12} /> с {formatDate(user.created_at)}
              </span>
              {user.level ? (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] font-bold backdrop-blur">
                  {user.level} · {levelLabel(user.level)}
                </span>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "выполнено", value: stats.completed },
              { label: "средний балл", value: avg === null ? "—" : `${avg}%` },
              { label: "учителей", value: stats.teachers },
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
          <a href="#edit" className="btn btn-sm bg-white text-[#246bce] hover:bg-[#f4f9ff]">
            <UserRound size={14} /> Редактировать профиль
          </a>
          <a
            href="#password"
            className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15"
          >
            <LockKeyhole size={14} /> Сменить пароль
          </a>
          <Link
            href="/student/results"
            className="btn btn-sm border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/15"
          >
            <BarChart3 size={14} /> Мой прогресс
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Назначено", value: stats.assigned, icon: BookOpen, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Выполнено", value: stats.completed, icon: CheckCircle2, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "Завершено", value: `${completion}%`, icon: BarChart3, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
          { label: "Группы", value: stats.groups, icon: Users, tone: "bg-[#fff5e6] text-[#d88a1c]" },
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
          <div id="edit" className="card scroll-mt-24 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#29324a]">
                  Личные данные
                </h2>
                <p className="text-[11px] text-[#929cb0]">
                  Имя, фото, контакты и уровень английского
                </p>
              </div>
            </div>
            <div className="mt-5">
              <ProfileForm user={user} />
            </div>
          </div>

          <div id="password" className="card scroll-mt-24 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f0eeff] text-[#6f5ce8]">
                <KeyRound size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#29324a]">
                  Безопасность
                </h2>
                <p className="text-[11px] text-[#929cb0]">
                  Смена пароля и защита аккаунта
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
                <Award size={18} />
              </span>
              <div>
                <h2 className="text-[14.5px] font-bold text-[#29324a]">
                  Достижения
                </h2>
                <p className="text-[10.5px] text-[#929cb0]">
                  {achievements.filter((item) => item.earned).length} из{" "}
                  {achievements.length} открыто
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5">
              {achievements.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                      item.earned
                        ? "border-[#d9f0e6] bg-[#f6fdf9]"
                        : "border-[#edf1f8] bg-[#fbfcff] opacity-70"
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                        item.earned ? item.tone : "bg-[#f0f3f9] text-[#a2abbd]"
                      }`}
                    >
                      {item.earned ? <Icon size={17} /> : <LockKeyhole size={15} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-bold text-[#3a455f]">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[#929cb0]">
                        {item.description}
                      </p>
                    </div>
                    {item.earned ? (
                      <CheckCircle2 size={15} className="shrink-0 text-[#159b6c]" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff5e6] text-[#d88a1c]">
                  <GraduationCap size={18} />
                </span>
                <h2 className="text-[14.5px] font-bold text-[#29324a]">
                  Мои учителя
                </h2>
              </div>
              <span className="badge badge-gray">{teachers.length}</span>
            </div>
            {teachers.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <Users size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11.5px] leading-5 text-[#8b96ac]">
                  Пока нет привязанных учителей. Примите приглашение или
                  зарегистрируйтесь по ссылке учителя.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {teachers.map((teacher) => (
                  <div
                    key={teacher.id}
                    className="flex items-center gap-3 rounded-xl border border-[#edf1f8] p-3"
                  >
                    <Avatar
                      name={teacher.name}
                      src={teacher.avatar_url}
                      size={36}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-bold text-[#3a455f]">
                        {teacher.name}
                      </p>
                      <p className="truncate text-[10px] text-[#9aa4b8]">
                        {teacher.specialization || teacher.email}
                      </p>
                    </div>
                  </div>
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
                { label: "Роль", value: "Ученик" },
                { label: "Уровень", value: user.level ?? "A1" },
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
            <div className="mt-4 rounded-xl bg-[#f7faff] p-3 text-[10.5px] leading-5 text-[#7c879f]">
              <Sparkles size={12} className="mr-1 inline text-[#2f80ed]" />
              Данные видны только вам и вашим учителям. Пароль хранится в виде
              безопасного хеша.
            </div>
          </div>

          <div className="rounded-2xl border border-[#dceafa] bg-gradient-to-br from-[#f4faff] to-[#eef7ff] p-4">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#2e5f9e]">
              <GraduationCap size={15} /> {plural(stats.assigned, "задание", "задания", "заданий")} от учителей
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-[#6d86a6]">
              Проверьте, что все работы выполнены. Новые задания появятся в
              разделе «Мои уроки».
            </p>
            <Link href="/student/lessons" className="btn btn-soft btn-sm mt-3">
              Перейти к заданиям <Sparkles size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
