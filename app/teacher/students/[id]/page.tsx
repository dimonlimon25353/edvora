import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Mail,
  Phone,
  Trash2,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { removeStudentAction } from "@/lib/actions/teacher";
import { cardTypeLabel } from "@/lib/types";
import { formatDate, formatDateTime, plural } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { LevelBadge, CardTypeIcon } from "@/components/card-visuals";
import { StudentEditForm } from "@/components/teacher/student-forms";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";

export const dynamic = "force-dynamic";
export const metadata = { title: "Профиль ученика" };

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  const { id } = await params;

  const student = get<{
    id: string;
    name: string;
    email: string;
    created_at: string;
    level: string;
    avatar_url: string;
    bio: string;
    phone: string;
  }>(
    `SELECT u.id, u.name, u.email, u.created_at, COALESCE(st.level, 'A1') AS level,
            COALESCE(p.avatar_url, '') AS avatar_url, COALESCE(p.bio, '') AS bio,
            COALESCE(p.phone, '') AS phone
       FROM teacher_students ts
       JOIN users u ON u.id = ts.student_id
       JOIN students st ON st.user_id = u.id
       LEFT JOIN profiles p ON p.user_id = u.id
      WHERE ts.teacher_id = ? AND ts.student_id = ?`,
    [teacher.id, id],
  );
  if (!student) notFound();

  const groups = all<{ id: string; name: string; level: string }>(
    `SELECT g.id, g.name, g.level FROM group_members gm
     JOIN groups g ON g.id = gm.group_id
     WHERE gm.student_id = ? AND g.teacher_id = ? ORDER BY g.name`,
    [id, teacher.id],
  );

  const assignments = all<{
    ast_id: string;
    status: string;
    progress: number;
    score: number | null;
    submitted_at: string | null;
    completed_at: string | null;
    card_id: string;
    title: string;
    type: string;
    level: string;
    due_at: string | null;
    mandatory: number;
    submission_id: string | null;
    submission_status: string | null;
    max_score: number | null;
  }>(
    `SELECT ast.id AS ast_id, ast.status, ast.progress, ast.score, ast.submitted_at, ast.completed_at,
            c.id AS card_id, c.title, c.type, c.level, a.due_at, a.mandatory,
            sub.id AS submission_id, sub.status AS submission_status, sub.max_score
       FROM assignment_students ast
       JOIN assignments a ON a.id = ast.assignment_id
       JOIN cards c ON c.id = a.card_id
       LEFT JOIN submissions sub ON sub.assignment_student_id = ast.id
      WHERE ast.student_id = ? AND a.teacher_id = ?
      ORDER BY COALESCE(a.due_at, ast.created_at) DESC`,
    [id, teacher.id],
  );

  const completed = assignments.filter((row) => row.status === "completed").length;
  const overdue = assignments.filter(
    (row) =>
      row.due_at &&
      new Date(row.due_at).getTime() < Date.now() &&
      !["completed", "submitted", "checking"].includes(row.status),
  ).length;
  const scored = assignments.filter((row) => row.score !== null && row.max_score);
  const avg = scored.length
    ? Math.round(
        scored.reduce((sum, row) => sum + ((row.score ?? 0) / (row.max_score || 1)) * 100, 0) /
          scored.length,
      )
    : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/teacher/students" className="btn btn-secondary btn-icon" aria-label="Назад">
          <ArrowLeft size={17} />
        </Link>
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">Ученик</p>
          <h1 className="text-[22px] font-extrabold tracking-[-0.035em] text-[#1e253a]">{student.name}</h1>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card p-5">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar name={student.name} src={student.avatar_url} size={62} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-bold text-[#29324a]">{student.name}</h2>
                <LevelBadge level={student.level} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#7c879f]">
                <span className="inline-flex items-center gap-1"><Mail size={12} /> {student.email}</span>
                {student.phone ? <span className="inline-flex items-center gap-1"><Phone size={12} /> {student.phone}</span> : null}
                <span>С нами с {formatDate(student.created_at)}</span>
              </div>
              {student.bio ? <p className="mt-3 whitespace-pre-wrap text-[12px] leading-6 text-[#818ba3]">{student.bio}</p> : null}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {groups.length ? groups.map((group) => (
                  <Link key={group.id} href={`/teacher/groups/${group.id}`} className="badge badge-violet hover:bg-[#e5e0ff]">
                    <UsersRound size={11} /> {group.name}
                  </Link>
                )) : <span className="text-[10.5px] text-[#a2abbd]">Не добавлен ни в одну группу</span>}
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Назначено", value: assignments.length, icon: ClipboardCheck, tone: "text-[#2f80ed] bg-[#eaf3ff]" },
              { label: "Выполнено", value: completed, icon: CheckCircle2, tone: "text-[#159b6c] bg-[#e8f8f1]" },
              { label: "Средний балл", value: avg === null ? "—" : `${avg}%`, icon: BarChart3, tone: "text-[#6f5ce8] bg-[#f0eeff]" },
              { label: "Просрочено", value: overdue, icon: Clock, tone: "text-[#e04c5c] bg-[#ffedef]" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-xl border border-[#edf1f8] p-3">
                  <span className={`grid h-7 w-7 place-items-center rounded-lg ${stat.tone}`}><Icon size={14} /></span>
                  <p className="mt-2 text-[18px] font-extrabold leading-none text-[#29324a]">{stat.value}</p>
                  <p className="mt-1 text-[9.5px] font-semibold text-[#929cb0]">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-[13.5px] font-bold text-[#29324a]">Данные ученика</h2>
          <div className="mt-3">
            <StudentEditForm student={{ id: student.id, name: student.name, level: student.level }} />
          </div>
          <div className="mt-5 border-t border-[#edf1f8] pt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#d45160]">Опасная зона</p>
            <p className="mt-1 text-[10.5px] leading-5 text-[#929cb0]">
              Ученик исчезнет из вашего списка, его доступ к вашим карточкам будет закрыт.
            </p>
            <form action={removeStudentAction} className="mt-2">
              <input type="hidden" name="student_id" value={student.id} />
              <ConfirmSubmit
                title="Удалить ученика?"
                description={`${student.name} будет удалён из ваших учеников и групп. Выданные вами работы и ответы будут удалены. Аккаунт ученика сохранится.`}
                confirmLabel="Удалить из учеников"
                className="btn btn-danger btn-sm"
              >
                <Trash2 size={13} /> Удалить из учеников
              </ConfirmSubmit>
            </form>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="section-heading">Карточки и работы</h2>
          <Link href="/teacher/cards" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
            Перейти в библиотеку
          </Link>
        </div>
        {assignments.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon"><ClipboardCheck size={23} /></span>
            <h3 className="text-[14px] font-bold text-[#29324a]">Ученику пока ничего не назначено</h3>
            <p className="mt-1 max-w-sm text-center text-[12px] leading-5 text-[#818ba3]">
              Откройте карточку в библиотеке и нажмите «Назначить», чтобы выдать её этому ученику.
            </p>
            <Link href="/teacher/cards" className="btn btn-primary btn-sm mt-4">Открыть карточки</Link>
          </div>
        ) : (
          <div className="card divide-y divide-[#f2f5fa] overflow-hidden">
            {assignments.map((row) => (
              <div key={row.ast_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f4f7fc] text-[#7c879f]">
                  <CardTypeIcon type={row.type} size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/teacher/cards/${row.card_id}`} className="truncate text-[12.5px] font-bold text-[#29324a] hover:text-[#2f80ed]">
                      {row.title}
                    </Link>
                    <LevelBadge level={row.level} />
                    {row.mandatory ? <span className="badge badge-amber">Обязательно</span> : null}
                  </div>
                  <p className="mt-0.5 text-[10px] text-[#9aa4b8]">
                    {cardTypeLabel(row.type)} · {row.due_at ? `дедлайн ${formatDateTime(row.due_at)}` : "без дедлайна"}
                  </p>
                </div>
                <div className="w-[110px]">
                  <ProgressBar value={row.progress} height={5} />
                  <p className="mt-0.5 text-right text-[8.5px] text-[#a2abbd]">{row.progress}%</p>
                </div>
                <StatusBadge status={row.status} />
                {row.score !== null ? (
                  <span className="text-[11px] font-bold text-[#29324a]">{row.score}/{row.max_score ?? "—"}</span>
                ) : null}
                {row.submission_id ? (
                  <Link href={`/teacher/review/${row.submission_id}`} className="btn btn-secondary btn-sm">
                    Проверить <ArrowRight size={12} />
                  </Link>
                ) : (
                  <span className="text-[10px] text-[#b0b9c9]">Нет отправки</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
