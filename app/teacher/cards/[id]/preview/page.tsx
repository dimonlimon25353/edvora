import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Pencil, Send, Sparkles } from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { getCardWithContent } from "@/lib/queries";
import { StudentPlayer } from "@/components/student/student-player";

export const dynamic = "force-dynamic";
export const metadata = { title: "Предпросмотр карточки" };

export default async function CardPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const teacher = await requireTeacher();
  const { id } = await params;
  const card = getCardWithContent(id, teacher.id);
  if (!card) notFound();

  return (
    <div className="space-y-4">
      {/* Teacher Preview Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6e8fd] bg-[#f0f7ff] p-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href={`/teacher/cards/${card.id}`}
            className="btn btn-secondary btn-icon h-9 w-9 bg-white"
            aria-label="Назад к карточке"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#2f80ed] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Предпросмотр
              </span>
              <p className="text-[13.5px] font-bold text-[#1f283f]">{card.title}</p>
            </div>
            <p className="text-[11px] text-[#6b7b99]">
              Так карточка будет выглядеть в кабинете ваших учеников
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/teacher/cards/${card.id}/edit`} className="btn btn-secondary btn-sm bg-white">
            <Pencil size={14} /> Редактировать
          </Link>
          <Link href={`/teacher/cards/${card.id}/assign`} className="btn btn-primary btn-sm">
            <Send size={14} /> Назначить ученикам
          </Link>
        </div>
      </div>

      {/* Interactive Student Player in Preview Mode */}
      <StudentPlayer
        card={card}
        assignmentStudentId="preview"
        initialAnswers={{}}
        submission={null}
        locked={false}
        showCorrect={true}
        allowRetry={true}
        allowEditAfterReview={true}
        allowSubmission={false}
        dueAt={null}
        results={{}}
        preview={true}
        backHref={`/teacher/cards/${card.id}`}
        teacherName={teacher.name}
      />
    </div>
  );
}
