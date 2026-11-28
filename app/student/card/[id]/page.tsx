import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Lock, Mail, ShieldAlert } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { get } from "@/lib/db";
import { getCardWithContent, getStudentAnswers } from "@/lib/queries";
import { checkStudentAccess, isSubmissionLocked } from "@/lib/student-access";
import { parseJson } from "@/lib/utils";
import { CardCover, LevelBadge } from "@/components/card-visuals";
import { StatusBadge } from "@/components/ui/status-badge";
import { StudentPlayer, type StudentExerciseResult } from "@/components/student/student-player";
import { cardTypeLabel } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Задание" };

const backByType: Record<string, string> = {
  lesson: "/student/lessons",
  homework: "/student/homework",
  test: "/student/tests",
  material: "/student/materials",
};

export default async function StudentCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStudent();
  const { id } = await params;
  const access = checkStudentAccess(user.id, id);
  if (!access.assignment) notFound();

  const assignment = access.assignment;
  const card = getCardWithContent(assignment.card_id);
  if (!card) notFound();
  const backHref = backByType[card.type] ?? "/student";

  if (!access.ok) {
    return (
      <div className="mx-auto max-w-[620px] space-y-4 py-6">
        <Link href={backHref} className="btn btn-secondary btn-icon" aria-label="Назад">
          <ArrowLeft size={17} />
        </Link>
        <div className="card overflow-hidden">
          <CardCover
            cover={card.cover_url}
            type={card.type}
            level={card.level}
            className="h-[150px]"
            iconSize={32}
          />
          <div className="p-6 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#fff5e6] text-[#d88a1c]">
              {assignment.access_open ? <Clock size={23} /> : <Lock size={23} />}
            </span>
            <h1 className="mt-3 text-[20px] font-extrabold tracking-[-0.03em] text-[#1e253a]">
              {card.title}
            </h1>
            <p className="mt-2 text-[13px] leading-6 text-[#818ba3]">{access.error}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <span className="badge badge-gray">{cardTypeLabel(card.type)}</span>
              <LevelBadge level={card.level} />
              <StatusBadge status={assignment.status} />
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11.5px] text-[#a2abbd]">
              <ShieldAlert size={13} /> Если это ошибка, напишите учителю
            </p>
            <Link href={backHref} className="btn btn-primary btn-sm mt-5">
              Вернуться к списку
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const submission = get<{
    id: string;
    status: string;
    score: number | null;
    max_score: number;
    teacher_comment: string;
    allow_answers_view: number;
    attempt: number;
  }>(
    `SELECT id, status, score, max_score, teacher_comment, allow_answers_view, attempt
       FROM submissions WHERE assignment_student_id = ?`,
    [id],
  );

  const answerRows = submission ? getStudentAnswers(submission.id) : [];
  const initialAnswers: Record<string, unknown> = {};
  const results: Record<string, StudentExerciseResult> = {};
  for (const row of answerRows) {
    initialAnswers[row.exercise_id] = parseJson<unknown>(row.answer_json, {});
    results[row.exercise_id] = {
      isCorrect: row.is_correct === null ? null : row.is_correct === 1,
      pointsAwarded: row.points_awarded,
      maxPoints:
        card.sections
          .flatMap((section) => section.exercises)
          .find((exercise) => exercise.id === row.exercise_id)?.points ?? 0,
      teacherComment: row.teacher_comment,
    };
  }

  const locked = isSubmissionLocked(submission ?? null);
  const showCorrect = submission?.status === "completed" && Boolean(submission.allow_answers_view);

  return (
    <StudentPlayer
      card={card}
      assignmentStudentId={id}
      initialAnswers={initialAnswers}
      submission={
        submission
          ? {
              id: submission.id,
              status: submission.status,
              score: submission.score,
              maxScore: submission.max_score,
              attempt: submission.attempt,
              teacherComment: submission.teacher_comment,
            }
          : null
      }
      locked={locked}
      showCorrect={showCorrect}
      allowRetry={Boolean(assignment.allow_retry)}
      allowEditAfterReview={Boolean(assignment.allow_edit_after_review)}
      allowSubmission={Boolean(assignment.allow_submission)}
      dueAt={assignment.due_at}
      results={results}
      backHref={backHref}
      teacherName={assignment.teacher_name}
    />
  );
}
