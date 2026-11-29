import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Mail,
  Search,
  UserPlus,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all } from "@/lib/db";
import { getTeacherStudents } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/progress-bar";
import { AddStudentPanel } from "@/components/teacher/student-forms";
import { percent } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои ученики" };

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; removed?: string }>;
}) {
  const user = await requireTeacher();
  const query = await searchParams;
  const q = (query.q ?? "").trim().toLowerCase();
  const students = getTeacherStudents(user.id).filter(
    (student) =>
      !q ||
      student.name.toLowerCase().includes(q) ||
      student.email.toLowerCase().includes(q),
  );

  const groupRows = all<{ student_id: string; name: string }>(
    `SELECT gm.student_id, g.name FROM group_members gm
     JOIN groups g ON g.id = gm.group_id
     WHERE g.teacher_id = ? ORDER BY g.name`,
    [user.id],
  );
  const groupsByStudent = new Map<string, string[]>();
  for (const row of groupRows) {
    const list = groupsByStudent.get(row.student_id) ?? [];
    list.push(row.name);
    groupsByStudent.set(row.student_id, list);
  }

  const totalCompleted = students.reduce((sum, student) => sum + student.completed_count, 0);
  const avg =
    students.filter((student) => student.avg_score !== null).length > 0
      ? Math.round(
          students
            .filter((student) => student.avg_score !== null)
            .reduce((sum, student) => sum + (student.avg_score ?? 0), 0) /
            students.filter((student) => student.avg_score !== null).length,
        )
      : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Ученики"
        title="Мои ученики"
        subtitle="Управляйте учениками, следите за прогрессом и назначайте им карточки."
        action={<AddStudentPanel />}
      />

      {query.removed === "1" ? <div className="form-success">Ученик удалён из вашего списка</div> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Всего учеников", value: students.length, icon: Users, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Выполнено работ", value: totalCompleted, icon: CheckCircle2, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "Средний результат", value: avg === null ? "—" : `${avg}%`, icon: BarChart3, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
          { label: "Группы", value: new Set(groupRows.map((row) => row.name)).size, icon: UsersRound, tone: "bg-[#fff5e6] text-[#d88a1c]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone}`}>
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[20px] font-extrabold leading-none text-[#29324a]">{item.value}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#929cb0]">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card p-3.5">
        <form method="get" className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input name="q" defaultValue={q} placeholder="Поиск по имени или email..." className="input h-[40px] pl-10" />
          </div>
          <button type="submit" className="btn btn-secondary h-[40px]">Найти</button>
          {q ? <Link href="/teacher/students" className="btn btn-ghost h-[40px]">Сбросить</Link> : null}
        </form>
      </div>

      {students.length === 0 ? (
        q ? (
          <EmptyState icon={Search} title="Ученики не найдены" description="Попробуйте изменить поисковый запрос." actionHref="/teacher/students" actionLabel="Сбросить поиск" />
        ) : (
          <EmptyState
            icon={UserPlus}
            title="У вас пока нет учеников"
            description="Создайте аккаунт ученика, отправьте приглашение по ссылке или добавьте уже зарегистрированного ученика по email."
          >
            <AddStudentPanel />
          </EmptyState>
        )
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.5fr_1fr_0.9fr_1fr_90px] gap-3 border-b border-[#edf1f8] bg-[#fbfcff] px-4 py-2.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#a2abbd] md:grid">
            <span>Ученик</span>
            <span>Группы</span>
            <span>Прогресс</span>
            <span>Работы</span>
            <span />
          </div>
          <div className="divide-y divide-[#f2f5fa]">
            {students.map((student) => (
              <div key={student.id} className="grid gap-3 px-4 py-3.5 transition hover:bg-[#fbfdff] md:grid-cols-[1.5fr_1fr_0.9fr_1fr_90px] md:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={student.name} src={student.avatar_url} size={38} />
                  <div className="min-w-0">
                    <Link href={`/teacher/students/${student.id}`} className="block truncate text-[13px] font-bold text-[#29324a] hover:text-[#2f80ed]">
                      {student.name}
                    </Link>
                    <p className="flex items-center gap-1 truncate text-[10.5px] text-[#9aa4b8]">
                      <Mail size={10} /> {student.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(groupsByStudent.get(student.id) ?? []).length ? (
                    (groupsByStudent.get(student.id) ?? []).map((name) => (
                      <span key={name} className="badge badge-violet">{name}</span>
                    ))
                  ) : (
                    <span className="text-[10.5px] text-[#b0b9c9]">Без группы</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#7c879f]">
                    <span>{student.avg_score === null ? "Нет оценок" : `${Math.round(student.avg_score)}%`}</span>
                    <span>{student.level}</span>
                  </div>
                  <ProgressBar value={student.avg_score ?? 0} height={5} className="mt-1" color={student.avg_score && student.avg_score >= 75 ? "green" : "blue"} />
                </div>
                <div className="flex items-center gap-3 text-[10.5px] text-[#7c879f]">
                  <span><b className="text-[12px] text-[#29324a]">{student.completed_count}</b> / {student.assigned_count}</span>
                  <span className="text-[#c3ccdc]">выполнено</span>
                </div>
                <div className="flex items-center justify-end">
                  <Link href={`/teacher/students/${student.id}`} className="btn btn-secondary btn-sm">
                    Профиль <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
