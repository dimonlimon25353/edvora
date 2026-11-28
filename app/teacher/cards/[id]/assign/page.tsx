import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle, CheckCircle2, Eye } from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all } from "@/lib/db";
import { getCardWithContent, getTeacherGroups, getTeacherStudents } from "@/lib/queries";
import { AssignForm, type AssignGroup, type AssignStudent } from "@/components/teacher/assign-form";
import { toggleCardStatusAction } from "@/lib/actions/teacher";
import { PageHeader } from "@/components/ui/page-header";
import { LevelBadge } from "@/components/card-visuals";
import { SubmitButton } from "@/components/ui/submit-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Назначить карточку" };

export default async function AssignPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireTeacher();
  const { id } = await params;
  const card = getCardWithContent(id, user.id);
  if (!card) notFound();

  const students: AssignStudent[] = getTeacherStudents(user.id).map((student) => ({
    id: student.id,
    name: student.name,
    email: student.email,
    avatar_url: student.avatar_url,
    level: student.level,
  }));

  const groups: AssignGroup[] = getTeacherGroups(user.id).map((group) => ({
    id: group.id,
    name: group.name,
    level: group.level,
    member_ids: all<{ student_id: string }>(
      "SELECT student_id FROM group_members WHERE group_id = ?",
      [group.id],
    ).map((row) => row.student_id),
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href={`/teacher/cards/${card.id}`} className="btn btn-secondary btn-icon" aria-label="Назад">
          <ArrowLeft size={17} />
        </Link>
        <PageHeader
          eyebrow="Выдача карточки"
          title="Назначить ученикам"
          subtitle="Карточка появится только у выбранных учеников. Настройте сроки и правила доступа."
          action={
            <Link
              href={`/teacher/cards/${card.id}/preview`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <Eye size={15} /> Предпросмотр
            </Link>
          }
        />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <LevelBadge level={card.level} />
        <span className="badge badge-gray">{card.sections.length} секций</span>
        <span className="badge badge-gray">
          {card.sections.reduce((sum, section) => sum + section.exercises.length, 0)} заданий
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#29324a]">{card.title}</span>
      </div>

      {card.status !== "published" ? (
        <div className="card border-[#ffe1b8] bg-[#fffaf2] p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fff1da] text-[#c47a12]">
              <AlertTriangle size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[14px] font-bold text-[#7a5218]">Карточка пока в черновике</h2>
              <p className="mt-1 text-[12px] leading-5 text-[#9c7535]">
                Чтобы назначить её ученикам, опубликуйте карточку. Черновики видны
                только вам.
              </p>
              <form action={toggleCardStatusAction} className="mt-3">
                <input type="hidden" name="card_id" value={card.id} />
                <SubmitButton className="btn btn-primary btn-sm" pendingText="Публикуем...">
                  <CheckCircle2 size={14} /> Опубликовать карточку
                </SubmitButton>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {card.status === "published" ? (
        <AssignForm
          cardId={card.id}
          cardTitle={card.title}
          cardLevel={card.level}
          students={students}
          groups={groups}
        />
      ) : (
        <div className="card p-5 text-[12.5px] text-[#818ba3]">
          После публикации здесь появятся настройки выдачи.{" "}
          <Link href={`/teacher/cards/${card.id}/edit`} className="font-semibold text-[#2f80ed] hover:underline">
            Вернуться к редактированию
          </Link>
        </div>
      )}
    </div>
  );
}
