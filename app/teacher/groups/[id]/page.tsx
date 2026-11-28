import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Send,
  Trash2,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { getTeacherStudents } from "@/lib/queries";
import {
  deleteGroupAction,
  removeGroupMemberAction,
} from "@/lib/actions/teacher";
import { formatDate, plural } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { LevelBadge } from "@/components/card-visuals";
import { GroupSettingsForm, AddGroupMemberForm } from "@/components/teacher/group-forms";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";

export const dynamic = "force-dynamic";
export const metadata = { title: "Группа" };

export default async function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  const { id } = await params;

  const group = get<{
    id: string;
    name: string;
    description: string;
    level: string;
    created_at: string;
  }>("SELECT id, name, description, level, created_at FROM groups WHERE id = ? AND teacher_id = ?", [
    id,
    teacher.id,
  ]);
  if (!group) notFound();

  const members = all<{
    id: string;
    name: string;
    email: string;
    level: string;
    avatar_url: string;
    assigned_count: number;
    completed_count: number;
    avg_score: number | null;
  }>(
    `SELECT u.id, u.name, u.email, COALESCE(st.level, 'A1') AS level,
            COALESCE(p.avatar_url, '') AS avatar_url,
            (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
              WHERE ast.student_id = u.id AND a.teacher_id = ?) AS assigned_count,
            (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
              WHERE ast.student_id = u.id AND a.teacher_id = ? AND ast.status = 'completed') AS completed_count,
            (SELECT AVG(sub.score * 100.0 / NULLIF(sub.max_score, 0))
               FROM submissions sub JOIN assignments a ON a.id = sub.assignment_id
              WHERE sub.student_id = u.id AND a.teacher_id = ? AND sub.score IS NOT NULL) AS avg_score
       FROM group_members gm
       JOIN users u ON u.id = gm.student_id
       JOIN students st ON st.user_id = u.id
       LEFT JOIN profiles p ON p.user_id = u.id
      WHERE gm.group_id = ?
      ORDER BY u.name COLLATE NOCASE`,
    [teacher.id, teacher.id, teacher.id, id],
  );

  const allStudents = getTeacherStudents(teacher.id);
  const memberIds = new Set(members.map((member) => member.id));
  const availableStudents = allStudents
    .filter((student) => !memberIds.has(student.id))
    .map((student) => ({ id: student.id, name: student.name, email: student.email }));

  const assignments = all<{
    id: string;
    card_id: string;
    title: string;
    type: string;
    level: string;
    created_at: string;
    due_at: string | null;
    recipient_count: number;
    completed_count: number;
  }>(
    `SELECT a.id, c.id AS card_id, c.title, c.type, c.level, a.created_at, a.due_at,
            (SELECT COUNT(*) FROM assignment_students ast WHERE ast.assignment_id = a.id) AS recipient_count,
            (SELECT COUNT(*) FROM assignment_students ast WHERE ast.assignment_id = a.id AND ast.status = 'completed') AS completed_count
       FROM assignments a
       JOIN cards c ON c.id = a.card_id
      WHERE a.teacher_id = ? AND a.group_id = ?
      ORDER BY a.created_at DESC`,
    [teacher.id, id],
  );

  const avg = members.length
    ? Math.round(
        members.reduce((sum, member) => sum + (member.avg_score ?? 0), 0) / members.length,
      )
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href="/teacher/groups" className="btn btn-secondary btn-icon" aria-label="Назад">
            <ArrowLeft size={17} />
          </Link>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">Группа</p>
            <h1 className="text-[22px] font-extrabold tracking-[-0.035em] text-[#1e253a]">{group.name}</h1>
          </div>
          <LevelBadge level={group.level} />
        </div>
        <Link href="/teacher/cards" className="btn btn-primary btn-sm">
          <Send size={15} /> Назначить карточку группе
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#29324a]">{group.name}</h2>
              <p className="mt-1 max-w-xl text-[12px] leading-6 text-[#818ba3]">
                {group.description || "Описание группы не добавлено."}
              </p>
              <p className="mt-2 text-[10.5px] text-[#a2abbd]">Создана {formatDate(group.created_at)}</p>
            </div>
            <div className="flex gap-2">
              <div className="rounded-xl bg-[#f7faff] px-3 py-2 text-center">
                <p className="text-[18px] font-extrabold leading-none text-[#2f80ed]">{members.length}</p>
                <p className="mt-1 text-[9px] text-[#929cb0]">учеников</p>
              </div>
              <div className="rounded-xl bg-[#f7faff] px-3 py-2 text-center">
                <p className="text-[18px] font-extrabold leading-none text-[#159b6c]">{avg}%</p>
                <p className="mt-1 text-[9px] text-[#929cb0]">средний балл</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <h3 className="text-[13px] font-bold text-[#29324a]">Ученики группы</h3>
            <span className="badge badge-gray">{members.length} {plural(members.length, "ученик", "ученика", "учеников")}</span>
          </div>
          {members.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-[#dce5f2] p-5 text-center">
              <Users size={22} className="mx-auto text-[#b5c1d4]" />
              <p className="mt-2 text-[12px] font-semibold text-[#5d6982]">В группе пока нет учеников</p>
              <p className="mt-1 text-[11px] text-[#9aa4b8]">Добавьте учеников с помощью формы справа.</p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[#f2f5fa]">
              {members.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center gap-2.5 py-3">
                  <Avatar name={member.name} src={member.avatar_url} size={34} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/teacher/students/${member.id}`} className="truncate text-[12px] font-bold text-[#29324a] hover:text-[#2f80ed]">
                      {member.name}
                    </Link>
                    <p className="truncate text-[10px] text-[#9aa4b8]">{member.email}</p>
                  </div>
                  <div className="w-[100px]">
                    <ProgressBar value={member.avg_score ?? 0} height={5} color={(member.avg_score ?? 0) >= 75 ? "green" : "blue"} />
                    <p className="mt-0.5 text-right text-[8.5px] text-[#a2abbd]">
                      {member.avg_score === null ? "нет оценок" : `${Math.round(member.avg_score)}%`}
                    </p>
                  </div>
                  <span className="text-[10px] text-[#929cb0]">{member.completed_count}/{member.assigned_count}</span>
                  <form action={removeGroupMemberAction}>
                    <input type="hidden" name="group_id" value={group.id} />
                    <input type="hidden" name="student_id" value={member.id} />
                    <button type="submit" className="grid h-7 w-7 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]" aria-label="Удалить из группы" title="Удалить из группы">
                      <Trash2 size={13} />
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 border-t border-[#edf1f8] pt-4">
            <p className="label">Добавить ученика</p>
            <AddGroupMemberForm groupId={group.id} students={availableStudents} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-[13.5px] font-bold text-[#29324a]">Настройки группы</h2>
            <div className="mt-3">
              <GroupSettingsForm group={group} />
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13.5px] font-bold text-[#29324a]">Выданные карточки</h2>
              <span className="badge badge-gray">{assignments.length}</span>
            </div>
            {assignments.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-[#dce5f2] p-4 text-center">
                <BookOpen size={20} className="mx-auto text-[#b5c1d4]" />
                <p className="mt-2 text-[11px] text-[#8b96ac]">Группе ещё ничего не назначено</p>
                <Link href="/teacher/cards" className="mt-2 inline-block text-[11px] font-semibold text-[#2f80ed] hover:underline">
                  Выбрать карточку
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {assignments.map((assignment) => (
                  <Link key={assignment.id} href={`/teacher/cards/${assignment.card_id}`} className="block rounded-xl border border-[#edf1f8] p-2.5 transition hover:border-[#d7e5f8]">
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#f4f7fc] text-[#7c879f]">
                        <BookOpen size={13} />
                      </span>
                      <p className="min-w-0 flex-1 truncate text-[11px] font-bold text-[#3a455f]">{assignment.title}</p>
                      <LevelBadge level={assignment.level} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[9.5px] text-[#9aa4b8]">
                      <span>{assignment.completed_count} из {assignment.recipient_count} выполнили</span>
                      <span>{assignment.due_at ? formatDate(assignment.due_at) : "без срока"}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card border-[#ffe0e3] p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#d45160]">Удаление группы</p>
            <p className="mt-1 text-[10.5px] leading-5 text-[#929cb0]">
              Ученики и их аккаунты сохранятся, но группа будет удалена. Выданные карточки останутся у учеников.
            </p>
            <form action={deleteGroupAction} className="mt-2">
              <input type="hidden" name="group_id" value={group.id} />
              <ConfirmSubmit
                title="Удалить группу?"
                description={`Группа «${group.name}» будет удалена. Ученики и их работы сохранятся.`}
                confirmLabel="Удалить группу"
                className="btn btn-danger btn-sm"
              >
                <Trash2 size={13} /> Удалить группу
              </ConfirmSubmit>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
