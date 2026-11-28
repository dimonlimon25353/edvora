import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCardWithContent, notify, recalculateProgress } from "@/lib/queries";
import { all, get, run, transaction } from "@/lib/db";
import {
  checkStudentAccess,
  ensureAnswerRows,
  ensureDraftSubmission,
  isSubmissionLocked,
  markStarted,
} from "@/lib/student-access";
import { autoGradeSubmission } from "@/lib/grading";
import { nowIso, parseJson } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }
  let body: { assignmentStudentId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }
  const assignmentStudentId = body.assignmentStudentId ?? "";
  const access = checkStudentAccess(user.id, assignmentStudentId);
  if (!access.ok || !access.assignment) {
    return NextResponse.json({ error: access.error }, { status: 403 });
  }
  if (!access.assignment.allow_submission) {
    return NextResponse.json(
      { error: "Отправка ответа для этой карточки отключена учителем" },
      { status: 403 },
    );
  }
  if (isSubmissionLocked(access.submission ?? null)) {
    return NextResponse.json({ error: "Работа уже отправлена" }, { status: 423 });
  }

  const card = getCardWithContent(access.assignment.card_id);
  if (!card) {
    return NextResponse.json({ error: "Карточка не найдена" }, { status: 404 });
  }

  const submission = ensureDraftSubmission(user.id, assignmentStudentId, access.assignment);
  ensureAnswerRows(submission.id, user.id, card.id);
  markStarted(user.id, assignmentStudentId);

  const exercises = card.sections.flatMap((section) => section.exercises);
  const answerRows = all<{ exercise_id: string; answer_json: string }>(
    "SELECT exercise_id, answer_json FROM answers WHERE submission_id = ?",
    [submission.id],
  );
  const answerMap = new Map(
    answerRows.map((row) => [row.exercise_id, parseJson<unknown>(row.answer_json, {})]),
  );

  const auto = autoGradeSubmission(exercises, answerMap);
  const submittedAt = nowIso();
  const maxScore = exercises.reduce((sum, exercise) => sum + exercise.points, 0);
  const isMaterial = card.type === "material";
  const submissionStatus = isMaterial ? "completed" : "submitted";
  const assignmentStatus = isMaterial ? "completed" : "submitted";

  transaction(() => {
    for (const exercise of exercises) {
      const result = auto.results.get(exercise.id);
      if (result) {
        run(
          `UPDATE answers SET is_correct = ?, points_awarded = ?, updated_at = ?
           WHERE submission_id = ? AND exercise_id = ?`,
          [
            result.isCorrect === null ? null : result.isCorrect ? 1 : 0,
            result.points,
            submittedAt,
            submission.id,
            exercise.id,
          ],
        );
      }
    }
    run(
      `UPDATE submissions SET status = ?, score = ?, max_score = ?, submitted_at = ?,
         reviewed_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        submissionStatus,
        isMaterial ? null : auto.score,
        maxScore,
        submittedAt,
        isMaterial ? submittedAt : null,
        submittedAt,
        submission.id,
      ],
    );
    run(
      `UPDATE assignment_students SET status = ?, submitted_at = ?, completed_at = ?, score = ?
       WHERE id = ? AND student_id = ?`,
      [
        assignmentStatus,
        submittedAt,
        isMaterial ? submittedAt : null,
        isMaterial ? null : auto.score,
        assignmentStudentId,
        user.id,
      ],
    );
    recalculateProgress(user.id, assignmentStudentId, card.id);

    if (!isMaterial) {
      notify({
        userId: card.teacher_id,
        type: "submission",
        title: "Новая работа на проверку",
        body: `${user.name} отправил(а) «${card.title}»`,
        link: `/teacher/review/${submission.id}`,
      });
    }
  });

  return NextResponse.json({
    ok: true,
    submissionId: submission.id,
    autoScore: isMaterial ? null : auto.score,
    maxScore,
  });
}
