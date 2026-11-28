import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { nowIso } from "@/lib/utils";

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
  if (!assignmentStudentId) {
    return NextResponse.json({ error: "Не указано задание" }, { status: 400 });
  }
  const row = get<{
    id: string;
    status: string;
    allow_retry: number;
    allow_edit_after_review: number;
  }>(
    `SELECT sub.id, sub.status, a.allow_retry, a.allow_edit_after_review
       FROM submissions sub
       JOIN assignment_students ast ON ast.id = sub.assignment_student_id
       JOIN assignments a ON a.id = ast.assignment_id
      WHERE sub.assignment_student_id = ? AND sub.student_id = ?`,
    [assignmentStudentId, user.id],
  );
  if (!row) return NextResponse.json({ error: "Работа не найдена" }, { status: 404 });
  if (row.status === "returned") {
    return NextResponse.json({ ok: true });
  }
  if (row.status !== "completed") {
    return NextResponse.json({ error: "Работа пока недоступна для повторного прохождения" }, { status: 403 });
  }
  if (!row.allow_retry && !row.allow_edit_after_review) {
    return NextResponse.json(
      { error: "Учитель не разрешил повторное прохождение" },
      { status: 403 },
    );
  }
  run(
    "UPDATE submissions SET status = 'draft', attempt = attempt + 1, reviewed_at = NULL, updated_at = ? WHERE id = ?",
    [nowIso(), row.id],
  );
  run(
    "UPDATE assignment_students SET status = 'in_progress', completed_at = NULL WHERE id = ? AND student_id = ?",
    [assignmentStudentId, user.id],
  );
  return NextResponse.json({ ok: true });
}
