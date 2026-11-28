import { all, get, run, transaction } from "@/lib/db";
import { nowIso, uid } from "@/lib/utils";
import type { StudentAssignmentRow } from "@/lib/queries";

export interface AccessCheck {
  ok: boolean;
  error?: string;
  assignment?: StudentAssignmentRow;
  submission?: {
    id: string;
    status: string;
    attempt: number;
    max_score: number;
  } | null;
}

export function checkStudentAccess(
  studentId: string,
  assignmentStudentId: string,
  options: { requireOpen?: boolean } = {},
): AccessCheck {
  const assignment = get<StudentAssignmentRow>(
    `SELECT ast.id AS assignment_student_id, ast.assignment_id, ast.status,
            ast.progress, ast.score, ast.submitted_at, ast.completed_at, ast.created_at,
            a.available_from, a.due_at, a.access_open, a.allow_retry, a.mandatory,
            a.allow_submission, a.allow_edit_after_review,
            c.id AS card_id, c.title, c.description, c.cover_url, c.level, c.type, c.teacher_id,
            u.name AS teacher_name, COALESCE(p.avatar_url, '') AS teacher_avatar,
            sub.id AS submission_id, sub.status AS submission_status,
            sub.score AS submission_score, sub.max_score AS submission_max_score,
            sub.teacher_comment AS submission_comment, sub.allow_answers_view,
            (SELECT COUNT(*) FROM exercises e JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = c.id) AS exercise_count,
            (SELECT COUNT(*) FROM card_sections s WHERE s.card_id = c.id) AS section_count
       FROM assignment_students ast
       JOIN assignments a ON a.id = ast.assignment_id
       JOIN cards c ON c.id = a.card_id
       JOIN users u ON u.id = c.teacher_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN submissions sub ON sub.assignment_student_id = ast.id
      WHERE ast.id = ? AND ast.student_id = ?`,
    [assignmentStudentId, studentId],
  );

  if (!assignment) return { ok: false, error: "Задание не найдено" };
  if (options.requireOpen !== false && !assignment.access_open) {
    return { ok: false, error: "Доступ к карточке закрыт учителем", assignment };
  }
  if (assignment.available_from && new Date(assignment.available_from).getTime() > Date.now()) {
    return { ok: false, error: "Задание ещё не открыто", assignment };
  }

  const submission = assignment.submission_id
    ? get<{ id: string; status: string; attempt: number; max_score: number }>(
        "SELECT id, status, attempt, max_score FROM submissions WHERE id = ?",
        [assignment.submission_id],
      ) ?? null
    : null;

  return { ok: true, assignment, submission };
}

export function isSubmissionLocked(submission: { status: string } | null) {
  if (!submission) return false;
  return ["submitted", "checking", "completed"].includes(submission.status);
}

export function ensureDraftSubmission(
  studentId: string,
  assignmentStudentId: string,
  assignment: StudentAssignmentRow,
) {
  let submission = get<{ id: string; status: string; attempt: number; max_score: number }>(
    "SELECT id, status, attempt, max_score FROM submissions WHERE assignment_student_id = ?",
    [assignmentStudentId],
  );
  if (submission) return submission;

  const maxScore =
    get<{ total: number | null }>(
      `SELECT SUM(e.points) AS total FROM exercises e
       JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = ?`,
      [assignment.card_id],
    )?.total ?? 0;

  const id = uid();
  run(
    `INSERT INTO submissions
      (id, assignment_student_id, assignment_id, student_id, status, score, max_score,
       teacher_comment, allow_answers_view, attempt, submitted_at, updated_at)
     VALUES (?, ?, ?, ?, 'draft', NULL, ?, '', 1, 1, ?, ?)`,
    [id, assignmentStudentId, assignment.assignment_id, studentId, maxScore, nowIso(), nowIso()],
  );
  return { id, status: "draft", attempt: 1, max_score: maxScore };
}

export function markStarted(studentId: string, assignmentStudentId: string) {
  const row = get<{ status: string }>(
    "SELECT status FROM assignment_students WHERE id = ? AND student_id = ?",
    [assignmentStudentId, studentId],
  );
  if (!row) return;
  if (row.status === "new" || row.status === "not_started") {
    run(
      "UPDATE assignment_students SET status = 'in_progress', started_at = ? WHERE id = ? AND student_id = ?",
      [nowIso(), assignmentStudentId, studentId],
    );
  }
}

export function ensureAnswerRows(
  submissionId: string,
  studentId: string,
  cardId: string,
) {
  const exercises = all<{ id: string }>(
    `SELECT e.id FROM exercises e JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = ?`,
    [cardId],
  );
  transaction(() => {
    for (const exercise of exercises) {
      run(
        `INSERT OR IGNORE INTO answers (id, submission_id, exercise_id, student_id, answer_json, updated_at)
         VALUES (?, ?, ?, ?, '{}', ?)`,
        [uid(), submissionId, exercise.id, studentId, nowIso()],
      );
    }
  });
  return exercises.length;
}
