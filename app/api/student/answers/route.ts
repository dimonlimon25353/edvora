import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { recalculateProgress } from "@/lib/queries";
import {
  checkStudentAccess,
  ensureDraftSubmission,
  isSubmissionLocked,
  markStarted,
} from "@/lib/student-access";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  let body: {
    assignmentStudentId?: string;
    exerciseId?: string;
    answer?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }
  const assignmentStudentId = body.assignmentStudentId ?? "";
  const exerciseId = body.exerciseId ?? "";
  if (!assignmentStudentId || !exerciseId) {
    return NextResponse.json({ error: "Не указано задание" }, { status: 400 });
  }

  const access = checkStudentAccess(user.id, assignmentStudentId);
  if (!access.ok || !access.assignment) {
    return NextResponse.json({ error: access.error }, { status: 403 });
  }
  if (isSubmissionLocked(access.submission ?? null)) {
    return NextResponse.json(
      { error: "Работа отправлена и ждёт проверки. Редактирование недоступно." },
      { status: 423 },
    );
  }

  const exercise = get<{ id: string }>(
    `SELECT e.id FROM exercises e
     JOIN card_sections s ON s.id = e.section_id
     WHERE e.id = ? AND s.card_id = ?`,
    [exerciseId, access.assignment.card_id],
  );
  if (!exercise) {
    return NextResponse.json({ error: "Задание не найдено" }, { status: 404 });
  }

  const submission = ensureDraftSubmission(
    user.id,
    assignmentStudentId,
    access.assignment,
  );
  markStarted(user.id, assignmentStudentId);

  const json = JSON.stringify(body.answer ?? {});
  if (json.length > 120_000) {
    return NextResponse.json({ error: "Ответ слишком большой" }, { status: 400 });
  }

  run(
    `INSERT INTO answers (id, submission_id, exercise_id, student_id, answer_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(submission_id, exercise_id) DO UPDATE SET
       answer_json = excluded.answer_json,
       updated_at = excluded.updated_at`,
    [crypto.randomUUID(), submission.id, exerciseId, user.id, json, nowIso()],
  );

  const progress = recalculateProgress(
    user.id,
    assignmentStudentId,
    access.assignment.card_id,
  );

  return NextResponse.json({ ok: true, progress, savedAt: nowIso() });
}
