import { all, get, run } from "./db";
import { nowIso, parseJson, uid } from "./utils";
import type {
  AssignmentStatus,
  CardExercise,
  CardSection,
  CardWithContent,
  ExerciseType,
} from "./types";
import { isAutoGraded } from "./types";

export interface CardRow extends CardWithContent {}

export function getCardWithContent(
  cardId: string,
  teacherId?: string,
): CardWithContent | null {
  const card = get<{
    id: string;
    teacher_id: string;
    title: string;
    description: string;
    cover_url: string;
    level: string;
    type: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT * FROM cards WHERE id = ?${teacherId ? " AND teacher_id = ?" : ""}`,
    teacherId ? [cardId, teacherId] : [cardId],
  );
  if (!card) return null;

  const sections = all<{
    id: string;
    card_id: string;
    title: string;
    description: string;
    position: number;
  }>(
    "SELECT * FROM card_sections WHERE card_id = ? ORDER BY position ASC, title ASC",
    [cardId],
  );

  const exercises = all<{
    id: string;
    section_id: string;
    type: string;
    title: string;
    instructions: string;
    content_json: string;
    correct_answer_json: string;
    hint: string;
    points: number;
    position: number;
    created_at: string;
  }>(
    `SELECT e.* FROM exercises e
     JOIN card_sections s ON s.id = e.section_id
     WHERE s.card_id = ?
     ORDER BY e.position ASC, e.created_at ASC`,
    [cardId],
  );

  return {
    ...card,
    level: card.level as CardWithContent["level"],
    type: card.type as CardWithContent["type"],
    status: card.status as CardWithContent["status"],
    sections: sections.map<CardSection>((section) => ({
      ...section,
      exercises: exercises
        .filter((exercise) => exercise.section_id === section.id)
        .map<CardExercise>((exercise) => ({
          ...exercise,
          type: exercise.type as ExerciseType,
          content: parseJson<Record<string, unknown>>(exercise.content_json, {}),
          correct: parseJson<Record<string, unknown>>(
            exercise.correct_answer_json,
            {},
          ),
        })),
    })),
  };
}

export interface StudentAssignmentRow {
  assignment_student_id: string;
  assignment_id: string;
  card_id: string;
  title: string;
  description: string;
  cover_url: string;
  level: string;
  type: string;
  teacher_id: string;
  teacher_name: string;
  teacher_avatar: string;
  status: string;
  progress: number;
  score: number | null;
  due_at: string | null;
  available_from: string | null;
  access_open: number;
  allow_retry: number;
  mandatory: number;
  allow_submission: number;
  allow_edit_after_review: number;
  submitted_at: string | null;
  completed_at: string | null;
  created_at: string;
  submission_id: string | null;
  submission_status: string | null;
  submission_score: number | null;
  submission_max_score: number | null;
  submission_comment: string | null;
  allow_answers_view: number | null;
  exercise_count: number;
  section_count: number;
}

const assignmentSelect = `
  SELECT ast.id AS assignment_student_id, ast.assignment_id, ast.status,
         ast.progress, ast.score, ast.submitted_at, ast.completed_at,
         ast.created_at,
         a.available_from, a.due_at, a.access_open, a.allow_retry,
         a.mandatory, a.allow_submission, a.allow_edit_after_review,
         c.id AS card_id, c.title, c.description, c.cover_url, c.level, c.type,
         c.teacher_id,
         u.name AS teacher_name,
         COALESCE(p.avatar_url, '') AS teacher_avatar,
         sub.id AS submission_id, sub.status AS submission_status,
         sub.score AS submission_score, sub.max_score AS submission_max_score,
         sub.teacher_comment AS submission_comment,
         sub.allow_answers_view,
         (SELECT COUNT(*) FROM exercises e JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = c.id) AS exercise_count,
         (SELECT COUNT(*) FROM card_sections s WHERE s.card_id = c.id) AS section_count
    FROM assignment_students ast
    JOIN assignments a ON a.id = ast.assignment_id
    JOIN cards c ON c.id = a.card_id
    JOIN users u ON u.id = c.teacher_id
    LEFT JOIN profiles p ON p.user_id = u.id
    LEFT JOIN submissions sub ON sub.assignment_student_id = ast.id
`;

export function displayAssignmentStatus(row: {
  status: string;
  due_at: string | null;
  submission_status?: string | null;
}): AssignmentStatus {
  const finished = ["completed", "submitted", "checking", "returned"].includes(
    row.status,
  );
  if (
    !finished &&
    row.due_at &&
    new Date(row.due_at).getTime() < Date.now()
  ) {
    return "overdue";
  }
  if (row.status === "new") return "new";
  return (row.status as AssignmentStatus) || "not_started";
}

export function getStudentAssignments(
  studentId: string,
  options: { type?: string; status?: string; limit?: number } = {},
) {
  let sql = `${assignmentSelect} WHERE ast.student_id = ?`;
  const params: (string | number)[] = [studentId];
  if (options.type) {
    sql += " AND c.type = ?";
    params.push(options.type);
  }
  sql += " ORDER BY COALESCE(a.due_at, ast.created_at) ASC";
  if (options.limit) {
    sql += " LIMIT ?";
    params.push(options.limit);
  }
  const rows = all<StudentAssignmentRow>(sql, params);
  if (options.status) {
    return rows.filter(
      (row) => displayAssignmentStatus(row) === options.status,
    );
  }
  return rows;
}

export function getStudentAssignment(studentId: string, assignmentStudentId: string) {
  return get<StudentAssignmentRow>(
    `${assignmentSelect} WHERE ast.student_id = ? AND ast.id = ?`,
    [studentId, assignmentStudentId],
  );
}

export function getStudentAnswers(submissionId: string) {
  return all<{
    id: string;
    submission_id: string;
    exercise_id: string;
    answer_json: string;
    is_correct: number | null;
    points_awarded: number | null;
    teacher_comment: string;
    updated_at: string;
  }>("SELECT * FROM answers WHERE submission_id = ?", [submissionId]);
}

export function notify(input: {
  userId: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  dedupeKey?: string | null;
}) {
  run(
    `INSERT OR IGNORE INTO notifications
      (id, user_id, type, title, body, link, dedupe_key, read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      uid(),
      input.userId,
      input.type,
      input.title,
      input.body ?? "",
      input.link ?? "",
      input.dedupeKey ?? null,
      nowIso(),
    ],
  );
}

export function getUnreadNotificationCount(userId: string) {
  return (
    get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read = 0",
      [userId],
    )?.count ?? 0
  );
}

export function ensureDeadlineNotifications(studentId: string) {
  const rows = all<{
    id: string;
    title: string;
    due_at: string;
    status: string;
  }>(
    `SELECT ast.id, c.title, a.due_at, ast.status
       FROM assignment_students ast
       JOIN assignments a ON a.id = ast.assignment_id
       JOIN cards c ON c.id = a.card_id
      WHERE ast.student_id = ?
        AND a.due_at IS NOT NULL
        AND ast.status NOT IN ('completed', 'submitted', 'checking')
        AND a.due_at > ? AND a.due_at < ?`,
    [
      studentId,
      nowIso(),
      new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    ],
  );
  for (const row of rows) {
    notify({
      userId: studentId,
      type: "deadline",
      title: "Приближается дедлайн",
      body: `«${row.title}» — срок сдачи ${new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(row.due_at))}`,
      link: `/student/card/${row.id}`,
      dedupeKey: `deadline:${row.id}:${row.due_at}`,
    });
  }
}

export function getTeacherStudents(teacherId: string) {
  return all<{
    id: string;
    name: string;
    email: string;
    level: string;
    avatar_url: string;
    created_at: string;
    group_count: number;
    assigned_count: number;
    completed_count: number;
    avg_score: number | null;
  }>(
    `SELECT u.id, u.name, u.email, COALESCE(st.level, 'A1') AS level,
            COALESCE(p.avatar_url, '') AS avatar_url, u.created_at,
            (SELECT COUNT(*) FROM group_members gm JOIN groups g ON g.id = gm.group_id
              WHERE gm.student_id = u.id AND g.teacher_id = ?) AS group_count,
            (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
              WHERE ast.student_id = u.id AND a.teacher_id = ?) AS assigned_count,
            (SELECT COUNT(*) FROM assignment_students ast JOIN assignments a ON a.id = ast.assignment_id
              WHERE ast.student_id = u.id AND a.teacher_id = ? AND ast.status = 'completed') AS completed_count,
            (SELECT AVG(sub.score * 100.0 / NULLIF(sub.max_score, 0))
               FROM submissions sub JOIN assignments a ON a.id = sub.assignment_id
              WHERE sub.student_id = u.id AND a.teacher_id = ? AND sub.score IS NOT NULL) AS avg_score
       FROM teacher_students ts
       JOIN users u ON u.id = ts.student_id
       JOIN students st ON st.user_id = u.id
       LEFT JOIN profiles p ON p.user_id = u.id
      WHERE ts.teacher_id = ?
      ORDER BY u.name COLLATE NOCASE ASC`,
    [teacherId, teacherId, teacherId, teacherId, teacherId],
  );
}

export function getTeacherGroups(teacherId: string) {
  return all<{
    id: string;
    name: string;
    description: string;
    level: string;
    created_at: string;
    member_count: number;
    avg_progress: number | null;
  }>(
    `SELECT g.*,
            (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
            (SELECT AVG(ast.progress) FROM group_members gm
               JOIN assignment_students ast ON ast.student_id = gm.student_id
               JOIN assignments a ON a.id = ast.assignment_id
              WHERE gm.group_id = g.id AND a.teacher_id = g.teacher_id) AS avg_progress
       FROM groups g
      WHERE g.teacher_id = ?
      ORDER BY g.created_at DESC`,
    [teacherId],
  );
}

export function canStudentAccessAssignment(
  studentId: string,
  assignmentStudentId: string,
) {
  return Boolean(
    get(
      "SELECT id FROM assignment_students WHERE id = ? AND student_id = ?",
      [assignmentStudentId, studentId],
    ),
  );
}

export function recalculateProgress(
  studentId: string,
  assignmentStudentId: string,
  cardId: string,
) {
  const row = get<{
    submission_id: string | null;
    ast_status: string;
    sub_status: string | null;
    interactive_count: number;
    total_count: number;
  }>(
    `SELECT sub.id AS submission_id,
            ast.status AS ast_status,
            sub.status AS sub_status,
            (SELECT COUNT(*) FROM exercises e JOIN card_sections s ON s.id = e.section_id
              WHERE s.card_id = ? AND e.type NOT IN ('text', 'image', 'video', 'audio', 'link')) AS interactive_count,
            (SELECT COUNT(*) FROM exercises e JOIN card_sections s ON s.id = e.section_id
              WHERE s.card_id = ?) AS total_count
       FROM assignment_students ast
       LEFT JOIN submissions sub ON sub.assignment_student_id = ast.id
      WHERE ast.id = ? AND ast.student_id = ?`,
    [cardId, cardId, assignmentStudentId, studentId],
  );
  if (!row) return 0;

  let value = 0;
  if (row.ast_status === "completed" || row.sub_status === "completed") {
    value = 100;
  } else if (row.interactive_count > 0 && row.submission_id) {
    const answered =
      get<{ count: number }>(
        `SELECT COUNT(*) AS count FROM answers a
         JOIN exercises e ON e.id = a.exercise_id
         JOIN card_sections s ON s.id = e.section_id
         WHERE a.submission_id = ? AND s.card_id = ?
           AND e.type NOT IN ('text', 'image', 'video', 'audio', 'link')
           AND a.answer_json NOT IN ('{}', 'null', '""', '[]')`,
        [row.submission_id, cardId],
      )?.count ?? 0;
    value = Math.min(100, Math.round((answered / row.interactive_count) * 100));
  } else if (row.total_count > 0 && (row.ast_status === "submitted" || row.ast_status === "in_progress")) {
    value = row.ast_status === "submitted" ? 100 : 50;
  }

  run(
    `UPDATE assignment_students SET progress = ? WHERE id = ? AND student_id = ?`,
    [value, assignmentStudentId, studentId],
  );
  run(
    `INSERT INTO progress (id, student_id, card_id, assignment_student_id, progress_percent, sections_completed_json, last_activity_at)
     VALUES (?, ?, ?, ?, ?, '[]', ?)
     ON CONFLICT(student_id, assignment_student_id) DO UPDATE SET
       progress_percent = excluded.progress_percent,
       last_activity_at = excluded.last_activity_at`,
    [uid(), studentId, cardId, assignmentStudentId, value, nowIso()],
  );
  return value;
}

export function getTeacherCardStats(teacherId: string) {
  return {
    students:
      get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM teacher_students WHERE teacher_id = ?",
        [teacherId],
      )?.count ?? 0,
    groups:
      get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM groups WHERE teacher_id = ?",
        [teacherId],
      )?.count ?? 0,
    cards:
      get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM cards WHERE teacher_id = ?",
        [teacherId],
      )?.count ?? 0,
    published:
      get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM cards WHERE teacher_id = ? AND status = 'published'",
        [teacherId],
      )?.count ?? 0,
    assignments:
      get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM assignments WHERE teacher_id = ?",
        [teacherId],
      )?.count ?? 0,
    pending:
      get<{ count: number }>(
        `SELECT COUNT(*) AS count FROM submissions sub
         JOIN assignments a ON a.id = sub.assignment_id
         WHERE a.teacher_id = ? AND sub.status IN ('submitted', 'checking')`,
        [teacherId],
      )?.count ?? 0,
    overdue:
      get<{ count: number }>(
        `SELECT COUNT(*) AS count FROM assignment_students ast
         JOIN assignments a ON a.id = ast.assignment_id
         WHERE a.teacher_id = ? AND a.due_at IS NOT NULL AND a.due_at < ?
           AND ast.status NOT IN ('completed', 'submitted', 'checking')`,
        [teacherId, nowIso()],
      )?.count ?? 0,
    avgScore:
      get<{ value: number | null }>(
        `SELECT AVG(sub.score * 100.0 / NULLIF(sub.max_score, 0)) AS value
         FROM submissions sub JOIN assignments a ON a.id = sub.assignment_id
         WHERE a.teacher_id = ? AND sub.score IS NOT NULL AND sub.max_score > 0`,
        [teacherId],
      )?.value ?? null,
  };
}

export function ensureExerciseAnswers(submissionId: string, studentId: string, cardId: string) {
  const exercises = all<{ id: string; points: number; type: string }>(
    `SELECT e.id, e.points, e.type FROM exercises e
     JOIN card_sections s ON s.id = e.section_id
     WHERE s.card_id = ?`,
    [cardId],
  );
  for (const exercise of exercises) {
    run(
      `INSERT OR IGNORE INTO answers
        (id, submission_id, exercise_id, student_id, answer_json, updated_at)
       VALUES (?, ?, ?, ?, '{}', ?)`,
      [uid(), submissionId, exercise.id, studentId, nowIso()],
    );
  }
}

export function exerciseAutoGradable(type: string) {
  return isAutoGraded(type);
}
