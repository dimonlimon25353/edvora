import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Layers3,
  Mail,
  RotateCcw,
  Send,
  Target,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { get } from "@/lib/db";
import { getCardWithContent, getStudentAnswers } from "@/lib/queries";
import { cardTypeLabel } from "@/lib/types";
import { formatDateTime, plural } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { LevelBadge, CardTypeIcon } from "@/components/card-visuals";
import { GradingForm } from "@/components/teacher/grading-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Проверка работы" };

interface SubmissionRow {
  id: string;
  status: string;
  score: number | null;
  max_score: number;
  teacher_comment: string;
  allow_answers_view: number;
  attempt: number;
  submitted_at: string;
  reviewed_at: string | null;
  student_id: string;
  student_name: string;
  student_email: string;
  student_avatar: string;
  card_id: string;
  card_title: string;
  card_type: string;
  card_level: string;
  ast_id: string;
  ast_status: string;
  due_at: string | null;
  allow_edit_after_review: number;
  allow_retry: number;
}

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const teacher = await requireTeacher();
  const { id } = await params;

  const submission = get<SubmissionRow>(
    `SELECT sub.id, sub.status, sub.score, sub.max_score, sub.teacher_comment,
            sub.allow_answers_view, sub.attempt, sub.submitted_at, sub.reviewed_at,
            sub.student_id,
            u.name AS student_name, u.email AS student_email,
            COALESCE(p.avatar_url, '') AS student_avatar,
            c.id AS card_id, c.title AS card_title, c.type AS card_type, c.level AS card_level,
            ast.id AS ast_id, ast.status AS ast_status,
            a.due_at, a.allow_edit_after_review, a.allow_retry
       FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       JOIN cards c ON c.id = a.card_id
       JOIN users u ON u.id = sub.student_id
       LEFT JOIN profiles p ON p.user_id = u.id
       JOIN assignment_students ast ON ast.id = sub.assignment_student_id
      WHERE sub.id = ? AND a.teacher_id = ?`,
    [id, teacher.id],
  );
  if (!submission) notFound();

  const card = getCardWithContent(submission.card_id);
  if (!card) notFound();

  const answers = getStudentAnswers(submission.id);
  const exerciseCount = card.sections.reduce(
    (sum, section) => sum + section.exercises.length,
    0,
  );
  const manualCount = card.sections
    .flatMap((section) => section.exercises)
    .filter((exercise) => !["single_choice", "multiple_choice", "text_input", "fill_blank", "matching", "word_image", "drag_words", "ordering", "translation"].includes(exercise.type))
    .length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href="/teacher/review" className="btn btn-secondary btn-icon" aria-label="Назад">
            <ArrowLeft size={17} />
          </Link>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
              Проверка работы
            </p>
            <h1 className="text-[22px] font-extrabold tracking-[-0.035em] text-[#1e253a]">
              {submission.student_name}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/teacher/cards/${card.id}`} className="btn btn-secondary btn-sm">
            <Layers3 size={14} /> Карточка
          </Link>
          <Link href={`/teacher/students/${submission.student_id}`} className="btn btn-secondary btn-sm">
            <Target size={14} /> Профиль ученика
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-start gap-4 p-5">
            <Avatar name={submission.student_name} src={submission.student_avatar} size={56} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-bold text-[#29324a]">{submission.student_name}</h2>
                <StatusBadge status={submission.status} />
                <span className="badge badge-gray">Попытка {submission.attempt}</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#8b96ac]">
                <Mail size={12} /> {submission.student_email}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="badge badge-gray">
                  <CardTypeIcon type={submission.card_type} size={12} />
                  {cardTypeLabel(submission.card_type)}
                </span>
                <LevelBadge level={submission.card_level} />
                <span className="text-[12px] font-bold text-[#3a455f]">{submission.card_title}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-[#edf1f8] bg-[#edf1f8] sm:grid-cols-4">
            {[
              {
                label: "Отправлено",
                value: formatDateTime(submission.submitted_at),
                icon: Send,
              },
              {
                label: "Дедлайн",
                value: submission.due_at ? formatDateTime(submission.due_at) : "без срока",
                icon: CalendarDays,
              },
              {
                label: "Заданий",
                value: `${exerciseCount} · ${manualCount} на проверку`,
                icon: FileText,
              },
              {
                label: "Баллы",
                value:
                  submission.score !== null
                    ? `${submission.score} из ${submission.max_score}`
                    : `макс. ${submission.max_score}`,
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="bg-white px-4 py-3">
                  <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#a2abbd]">
                    <Icon size={11} /> {item.label}
                  </p>
                  <p className="mt-1 text-[11.5px] font-semibold text-[#3a455f]">{item.value}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#a2abbd]">
              Текущий статус
            </p>
            <div className="mt-2 flex items-center gap-2">
              <StatusBadge status={submission.status} />
              {submission.reviewed_at ? (
                <span className="text-[10.5px] text-[#9aa4b8]">
                  проверено {formatDateTime(submission.reviewed_at)}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-[11.5px] leading-5 text-[#818ba3]">
              {submission.status === "returned"
                ? "Работа возвращена ученику. После исправлений он сможет отправить её снова."
                : submission.status === "completed"
                  ? "Работа принята. Можно изменить оценку и комментарий."
                  : "Проверьте ответы, выставьте баллы и примите работу или верните на исправление."}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {submission.allow_retry ? (
              <span className="badge badge-green">
                <RotateCcw size={11} /> повтор разрешён
              </span>
            ) : null}
            {submission.allow_edit_after_review ? (
              <span className="badge badge-amber">исправление после проверки</span>
            ) : null}
            <span className="badge badge-gray">
              <Clock size={11} /> {plural(exerciseCount, "задание", "задания", "заданий")}
            </span>
          </div>
        </div>
      </div>

      <GradingForm
        submissionId={submission.id}
        card={card}
        answers={answers.map((answer) => ({
          id: answer.id,
          exercise_id: answer.exercise_id,
          answer_json: answer.answer_json,
          is_correct: answer.is_correct,
          points_awarded: answer.points_awarded,
          teacher_comment: answer.teacher_comment,
        }))}
        initialComment={submission.teacher_comment}
        initialAllowView={Boolean(submission.allow_answers_view)}
        currentScore={submission.score}
        maxScore={submission.max_score}
        status={submission.status}
      />
    </div>
  );
}
