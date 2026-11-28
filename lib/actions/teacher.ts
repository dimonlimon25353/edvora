"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  hashPassword,
  hashToken,
  normalizeEmail,
  requireTeacher,
  validateEmail,
  validatePassword,
} from "@/lib/auth";
import { all, get, run, transaction } from "@/lib/db";
import { notify } from "@/lib/queries";
import { fromDateInput, nowIso, parseJson, uid } from "@/lib/utils";
import { gradeToPercent, scoreToGrade } from "@/lib/grading";

export interface ActionState {
  error?: string;
  success?: string;
  inviteLink?: string;
}

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function checked(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "1" || value === "true";
}

function int(formData: FormData, key: string, fallback = 0) {
  const value = Number(text(formData, key));
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

function ensureTeacherId() {
  return requireTeacher();
}

function ownsCard(teacherId: string, cardId: string) {
  return Boolean(get("SELECT id FROM cards WHERE id = ? AND teacher_id = ?", [cardId, teacherId]));
}

function ownsGroup(teacherId: string, groupId: string) {
  return Boolean(get("SELECT id FROM groups WHERE id = ? AND teacher_id = ?", [groupId, teacherId]));
}

function teacherHasStudent(teacherId: string, studentId: string) {
  return Boolean(
    get("SELECT student_id FROM teacher_students WHERE teacher_id = ? AND student_id = ?", [
      teacherId,
      studentId,
    ]),
  );
}

export async function createStudentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const name = text(formData, "name");
  const email = normalizeEmail(text(formData, "email"));
  const password = text(formData, "password");
  const level = text(formData, "level") || "A1";

  if (name.length < 2) return { error: "Укажите имя ученика" };
  if (!validateEmail(email)) return { error: "Введите корректный email" };
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };

  const existing = get<{ id: string; role: string }>(
    "SELECT id, role FROM users WHERE email = ?",
    [email],
  );
  if (existing) {
    if (existing.role !== "student") {
      return { error: "Этот email принадлежит аккаунту учителя" };
    }
    if (teacherHasStudent(teacher.id, existing.id)) {
      return { error: "Этот ученик уже добавлен" };
    }
    run("INSERT INTO teacher_students (teacher_id, student_id, created_at) VALUES (?, ?, ?)", [
      teacher.id,
      existing.id,
      nowIso(),
    ]);
    revalidatePath("/teacher/students");
    return { success: "Ученик добавлен в ваш список" };
  }

  const id = uid();
  const createdAt = nowIso();
  transaction(() => {
    run(
      "INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at) VALUES (?, ?, ?, 'student', ?, ?, ?)",
      [id, email, hashPassword(password), name, createdAt, createdAt],
    );
    run(
      "INSERT INTO profiles (user_id, bio, phone, avatar_url, level, settings_json, updated_at) VALUES (?, '', '', '', ?, '{}', ?)",
      [id, level, createdAt],
    );
    run("INSERT INTO students (user_id, level, created_at) VALUES (?, ?, ?)", [id, level, createdAt]);
    run("INSERT INTO teacher_students (teacher_id, student_id, created_at) VALUES (?, ?, ?)", [
      teacher.id,
      id,
      createdAt,
    ]);
  });
  revalidatePath("/teacher/students");
  revalidatePath("/teacher");
  return { success: `Ученик ${name} создан. Пароль: ${password}` };
}

export async function addStudentByEmailAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const email = normalizeEmail(text(formData, "email"));
  if (!validateEmail(email)) return { error: "Введите корректный email" };
  const student = get<{ id: string; role: string; name: string }>(
    "SELECT id, role, name FROM users WHERE email = ?",
    [email],
  );
  if (!student) return { error: "Пользователь с таким email не найден. Создайте ученика или отправьте приглашение." };
  if (student.role !== "student") return { error: "Этот пользователь не является учеником" };
  if (teacherHasStudent(teacher.id, student.id)) return { error: "Ученик уже добавлен" };
  run("INSERT INTO teacher_students (teacher_id, student_id, created_at) VALUES (?, ?, ?)", [
    teacher.id,
    student.id,
    nowIso(),
  ]);
  revalidatePath("/teacher/students");
  return { success: `Ученик ${student.name} добавлен` };
}

export async function inviteStudentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const email = normalizeEmail(text(formData, "email"));
  if (email && !validateEmail(email)) return { error: "Введите корректный email или оставьте поле пустым" };
  const token = randomBytes(24).toString("base64url");
  run(
    "INSERT INTO invites (id, token_hash, teacher_id, email, used, expires_at, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
    [
      uid(),
      hashToken(token),
      teacher.id,
      email,
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      nowIso(),
    ],
  );
  return {
    success: "Ссылка-приглашение создана. Отправьте её ученику.",
    inviteLink: `/invite/${token}`,
  };
}

export async function removeStudentAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const studentId = text(formData, "student_id");
  if (!teacherHasStudent(teacher.id, studentId)) return;

  transaction(() => {
    const assignments = all<{ id: string }>(
      "SELECT id FROM assignments WHERE teacher_id = ?",
      [teacher.id],
    );
    for (const assignment of assignments) {
      run("DELETE FROM assignment_students WHERE assignment_id = ? AND student_id = ?", [
        assignment.id,
        studentId,
      ]);
    }
    const groups = all<{ id: string }>("SELECT id FROM groups WHERE teacher_id = ?", [
      teacher.id,
    ]);
    for (const group of groups) {
      run("DELETE FROM group_members WHERE group_id = ? AND student_id = ?", [
        group.id,
        studentId,
      ]);
    }
    run("DELETE FROM teacher_students WHERE teacher_id = ? AND student_id = ?", [
      teacher.id,
      studentId,
    ]);
  });
  revalidatePath("/teacher/students");
  revalidatePath("/teacher/groups");
  redirect("/teacher/students?removed=1");
}

export async function updateStudentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const studentId = text(formData, "student_id");
  const name = text(formData, "name");
  const level = text(formData, "level") || "A1";
  if (!teacherHasStudent(teacher.id, studentId)) return { error: "Ученик не найден" };
  if (name.length < 2) return { error: "Укажите имя" };
  run("UPDATE users SET name = ?, updated_at = ? WHERE id = ?", [name, nowIso(), studentId]);
  run("UPDATE students SET level = ? WHERE user_id = ?", [level, studentId]);
  revalidatePath(`/teacher/students/${studentId}`);
  revalidatePath("/teacher/students");
  return { success: "Данные ученика обновлены" };
}

export async function createGroupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const name = text(formData, "name");
  const description = text(formData, "description");
  const level = text(formData, "level") || "A1";
  if (name.length < 2) return { error: "Введите название группы" };
  run(
    "INSERT INTO groups (id, teacher_id, name, description, level, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uid(), teacher.id, name, description, level, nowIso(), nowIso()],
  );
  revalidatePath("/teacher/groups");
  return { success: "Группа создана" };
}

export async function updateGroupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const id = text(formData, "group_id");
  const name = text(formData, "name");
  const description = text(formData, "description");
  const level = text(formData, "level") || "A1";
  if (!ownsGroup(teacher.id, id)) return { error: "Группа не найдена" };
  if (name.length < 2) return { error: "Введите название группы" };
  run("UPDATE groups SET name = ?, description = ?, level = ?, updated_at = ? WHERE id = ?", [
    name,
    description,
    level,
    nowIso(),
    id,
  ]);
  revalidatePath(`/teacher/groups/${id}`);
  revalidatePath("/teacher/groups");
  return { success: "Группа обновлена" };
}

export async function deleteGroupAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "group_id");
  if (!ownsGroup(teacher.id, id)) return;
  run("DELETE FROM groups WHERE id = ? AND teacher_id = ?", [id, teacher.id]);
  revalidatePath("/teacher/groups");
  redirect("/teacher/groups?deleted=1");
}

export async function addGroupMemberAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const groupId = text(formData, "group_id");
  const studentId = text(formData, "student_id");
  if (!ownsGroup(teacher.id, groupId)) return { error: "Группа не найдена" };
  if (!teacherHasStudent(teacher.id, studentId)) return { error: "Ученик не найден" };
  run("INSERT OR IGNORE INTO group_members (group_id, student_id, added_at) VALUES (?, ?, ?)", [
    groupId,
    studentId,
    nowIso(),
  ]);
  revalidatePath(`/teacher/groups/${groupId}`);
  revalidatePath("/teacher/groups");
  return { success: "Ученик добавлен в группу" };
}

export async function removeGroupMemberAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const groupId = text(formData, "group_id");
  const studentId = text(formData, "student_id");
  if (!ownsGroup(teacher.id, groupId)) return;
  run("DELETE FROM group_members WHERE group_id = ? AND student_id = ?", [groupId, studentId]);
  revalidatePath(`/teacher/groups/${groupId}`);
  revalidatePath("/teacher/groups");
}

export async function deleteCardAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "card_id");
  if (!ownsCard(teacher.id, id)) return;
  run("DELETE FROM cards WHERE id = ? AND teacher_id = ?", [id, teacher.id]);
  revalidatePath("/teacher/cards");
  revalidatePath("/teacher");
  redirect("/teacher/cards?deleted=1");
}

export async function duplicateCardAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "card_id");
  const card = get<{
    title: string;
    description: string;
    cover_url: string;
    level: string;
    type: string;
  }>("SELECT title, description, cover_url, level, type FROM cards WHERE id = ? AND teacher_id = ?", [
    id,
    teacher.id,
  ]);
  if (!card) return;
  const newId = uid();
  const createdAt = nowIso();
  transaction(() => {
    run(
      "INSERT INTO cards (id, teacher_id, title, description, cover_url, level, type, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)",
      [
        newId,
        teacher.id,
        `${card.title} — копия`,
        card.description,
        card.cover_url,
        card.level,
        card.type,
        createdAt,
        createdAt,
      ],
    );
    const sections = all<{
      id: string;
      title: string;
      description: string;
      position: number;
    }>("SELECT id, title, description, position FROM card_sections WHERE card_id = ? ORDER BY position", [id]);
    for (const section of sections) {
      const newSectionId = uid();
      run(
        "INSERT INTO card_sections (id, card_id, title, description, position) VALUES (?, ?, ?, ?, ?)",
        [newSectionId, newId, section.title, section.description, section.position],
      );
      const exercises = all<{
        type: string;
        title: string;
        instructions: string;
        content_json: string;
        correct_answer_json: string;
        hint: string;
        points: number;
        position: number;
      }>("SELECT * FROM exercises WHERE section_id = ? ORDER BY position", [section.id]);
      for (const exercise of exercises) {
        run(
          `INSERT INTO exercises (id, section_id, type, title, instructions, content_json, correct_answer_json, hint, points, position, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uid(),
            newSectionId,
            exercise.type,
            exercise.title,
            exercise.instructions,
            exercise.content_json,
            exercise.correct_answer_json,
            exercise.hint,
            exercise.points,
            exercise.position,
            createdAt,
          ],
        );
      }
    }
  });
  revalidatePath("/teacher/cards");
  redirect(`/teacher/cards/${newId}/edit?duplicated=1`);
}

export async function toggleCardStatusAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "card_id");
  const card = get<{ status: string }>("SELECT status FROM cards WHERE id = ? AND teacher_id = ?", [
    id,
    teacher.id,
  ]);
  if (!card) return;
  const next = card.status === "published" ? "draft" : "published";
  run("UPDATE cards SET status = ?, updated_at = ? WHERE id = ?", [next, nowIso(), id]);
  revalidatePath(`/teacher/cards/${id}`);
  revalidatePath("/teacher/cards");
}

export async function assignCardAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const cardId = text(formData, "card_id");
  const groupId = text(formData, "group_id");
  const card = get<{ id: string; title: string; type: string; status: string }>(
    "SELECT id, title, type, status FROM cards WHERE id = ? AND teacher_id = ?",
    [cardId, teacher.id],
  );
  if (!card) return { error: "Карточка не найдена" };
  if (card.status !== "published") {
    return { error: "Сначала опубликуйте карточку — черновики нельзя назначать" };
  }
  if (groupId && !ownsGroup(teacher.id, groupId)) return { error: "Группа не найдена" };

  const selected = new Set<string>();
  for (const id of formData.getAll("student_ids")) {
    if (typeof id === "string" && id) selected.add(id);
  }
  if (groupId) {
    const members = all<{ student_id: string }>(
      "SELECT student_id FROM group_members WHERE group_id = ?",
      [groupId],
    );
    for (const member of members) selected.add(member.student_id);
  }
  if (!selected.size) return { error: "Выберите хотя бы одного ученика или группу" };

  for (const studentId of selected) {
    if (!teacherHasStudent(teacher.id, studentId)) {
      return { error: "Один из выбранных учеников не привязан к вашему аккаунту" };
    }
  }

  const availableFrom = fromDateInput(formData.get("available_from"));
  const dueAt = fromDateInput(formData.get("due_at"));
  if (availableFrom && dueAt && new Date(dueAt) < new Date(availableFrom)) {
    return { error: "Дедлайн не может быть раньше даты выдачи" };
  }

  const assignmentId = uid();
  const createdAt = nowIso();
  transaction(() => {
    run(
      `INSERT INTO assignments
        (id, card_id, teacher_id, group_id, available_from, due_at, access_open, allow_retry, mandatory, allow_submission, allow_edit_after_review, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        assignmentId,
        cardId,
        teacher.id,
        groupId || null,
        availableFrom,
        dueAt,
        checked(formData, "access_open") ? 1 : 0,
        checked(formData, "allow_retry") ? 1 : 0,
        checked(formData, "mandatory") ? 1 : 0,
        checked(formData, "allow_submission") ? 1 : 0,
        checked(formData, "allow_edit_after_review") ? 1 : 0,
        createdAt,
        createdAt,
      ],
    );
    for (const studentId of selected) {
      const astId = uid();
      run(
        "INSERT INTO assignment_students (id, assignment_id, student_id, status, progress, created_at) VALUES (?, ?, ?, 'new', 0, ?)",
        [astId, assignmentId, studentId, createdAt],
      );
      notify({
        userId: studentId,
        type: card.type === "material" ? "material" : "assignment",
        title:
          card.type === "material"
            ? `Новый материал: ${card.title}`
            : `Новая карточка: ${card.title}`,
        body: dueAt
          ? `Дедлайн: ${new Intl.DateTimeFormat("ru-RU", {
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(dueAt))}`
          : "Без дедлайна",
        link: `/student/card/${astId}`,
      });
    }
  });

  revalidatePath(`/teacher/cards/${cardId}`);
  revalidatePath("/teacher");
  revalidatePath("/teacher/students");
  redirect(`/teacher/cards/${cardId}?assigned=1`);
}

export async function updateAssignmentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const id = text(formData, "assignment_id");
  const assignment = get<{ id: string; card_id: string }>(
    "SELECT id, card_id FROM assignments WHERE id = ? AND teacher_id = ?",
    [id, teacher.id],
  );
  if (!assignment) return { error: "Выдача не найдена" };
  run(
    `UPDATE assignments SET available_from = ?, due_at = ?, access_open = ?, allow_retry = ?,
       mandatory = ?, allow_submission = ?, allow_edit_after_review = ?, updated_at = ?
     WHERE id = ?`,
    [
      fromDateInput(formData.get("available_from")),
      fromDateInput(formData.get("due_at")),
      checked(formData, "access_open") ? 1 : 0,
      checked(formData, "allow_retry") ? 1 : 0,
      checked(formData, "mandatory") ? 1 : 0,
      checked(formData, "allow_submission") ? 1 : 0,
      checked(formData, "allow_edit_after_review") ? 1 : 0,
      nowIso(),
      id,
    ],
  );
  revalidatePath(`/teacher/cards/${assignment.card_id}`);
  return { success: "Настройки доступа обновлены" };
}

export async function cancelAssignmentAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "assignment_id");
  const assignment = get<{ card_id: string; title: string }>(
    `SELECT a.card_id, c.title FROM assignments a JOIN cards c ON c.id = a.card_id
     WHERE a.id = ? AND a.teacher_id = ?`,
    [id, teacher.id],
  );
  if (!assignment) return;
  const students = all<{ student_id: string; ast_id: string }>(
    "SELECT student_id, id AS ast_id FROM assignment_students WHERE assignment_id = ?",
    [id],
  );
  transaction(() => {
    for (const student of students) {
      notify({
        userId: student.student_id,
        type: "access_closed",
        title: "Доступ к карточке закрыт",
        body: `«${assignment.title}» больше не доступна`,
        link: "/student",
      });
    }
    run("DELETE FROM assignments WHERE id = ? AND teacher_id = ?", [id, teacher.id]);
  });
  revalidatePath(`/teacher/cards/${assignment.card_id}`);
  redirect(`/teacher/cards/${assignment.card_id}?cancelled=1`);
}

export async function reviewSubmissionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const submissionId = text(formData, "submission_id");
  const decision = text(formData, "decision") || "save";
  const submission = get<{
    id: string;
    assignment_student_id: string;
    assignment_id: string;
    student_id: string;
    status: string;
    max_score: number;
    score: number | null;
    card_id: string;
    card_title: string;
  }>(
    `SELECT sub.id, sub.assignment_student_id, sub.assignment_id, sub.student_id,
            sub.status, sub.max_score, sub.score, c.id AS card_id, c.title AS card_title
       FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       JOIN cards c ON c.id = a.card_id
      WHERE sub.id = ? AND a.teacher_id = ?`,
    [submissionId, teacher.id],
  );
  if (!submission) return { error: "Работа не найдена" };

  const answers = all<{
    id: string;
    exercise_id: string;
    points_awarded: number | null;
    teacher_comment: string;
    is_correct: number | null;
  }>("SELECT id, exercise_id, points_awarded, teacher_comment, is_correct FROM answers WHERE submission_id = ?", [
    submissionId,
  ]);

  let total = 0;
  for (const answer of answers) {
    const pointsRaw = formData.get(`points_${answer.id}`);
    const correctRaw = formData.get(`correct_${answer.id}`);
    const comment = text(formData, `comment_${answer.id}`);
    const points =
      pointsRaw !== null && String(pointsRaw).trim() !== ""
        ? Number(pointsRaw)
        : answer.points_awarded;
    const isCorrect =
      correctRaw === "1" ? 1 : correctRaw === "0" ? 0 : answer.is_correct;
    if (points !== null && Number.isFinite(points)) total += points;
    run(
      "UPDATE answers SET points_awarded = ?, is_correct = ?, teacher_comment = ?, updated_at = ? WHERE id = ?",
      [
        points !== null && Number.isFinite(points) ? points : null,
        isCorrect,
        comment,
        nowIso(),
        answer.id,
      ],
    );
  }

  const finalRaw = text(formData, "final_score");
  const finalScore = finalRaw !== "" ? Math.max(0, Math.round(Number(finalRaw))) : Math.round(total);
  const maxScore = submission.max_score || 0;
  const percent = gradeToPercent(finalScore, maxScore);
  const grade = scoreToGrade(percent);
  const overallComment = text(formData, "teacher_comment");
  const allowView = checked(formData, "allow_answers_view") ? 1 : 0;
  const status = decision === "accept" ? "completed" : decision === "return" ? "returned" : "checking";
  const reviewedAt = nowIso();

  transaction(() => {
    run(
      `UPDATE submissions SET status = ?, score = ?, teacher_comment = ?, allow_answers_view = ?, reviewed_at = ?, updated_at = ?
       WHERE id = ?`,
      [status, finalScore, overallComment, allowView, reviewedAt, reviewedAt, submissionId],
    );
    if (decision === "accept") {
      run(
        "UPDATE assignment_students SET status = 'completed', score = ?, progress = 100, completed_at = ? WHERE id = ?",
        [finalScore, reviewedAt, submission.assignment_student_id],
      );
      run(
        `INSERT INTO progress (id, student_id, card_id, assignment_student_id, progress_percent, sections_completed_json, last_activity_at)
         VALUES (?, ?, (SELECT card_id FROM assignments WHERE id = ?), ?, 100, '[]', ?)
         ON CONFLICT(student_id, assignment_student_id) DO UPDATE SET
           progress_percent = 100,
           last_activity_at = excluded.last_activity_at`,
        [uid(), submission.student_id, submission.assignment_id, submission.assignment_student_id, reviewedAt],
      );
      const existingGrade = get<{ id: string }>("SELECT id FROM grades WHERE submission_id = ?", [
        submissionId,
      ]);
      if (existingGrade) {
        run(
          "UPDATE grades SET score = ?, max_score = ?, grade = ?, comment = ?, graded_by = ?, created_at = ? WHERE id = ?",
          [finalScore, maxScore, grade, overallComment, teacher.id, reviewedAt, existingGrade.id],
        );
      } else {
        run(
          `INSERT INTO grades (id, submission_id, student_id, assignment_id, score, max_score, grade, comment, graded_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uid(),
            submissionId,
            submission.student_id,
            submission.assignment_id,
            finalScore,
            maxScore,
            grade,
            overallComment,
            teacher.id,
            reviewedAt,
          ],
        );
      }
      notify({
        userId: submission.student_id,
        type: "graded",
        title: "Работа проверена",
        body: `«${submission.card_title}» — ${finalScore} из ${maxScore}${
          grade ? `, оценка ${grade}` : ""
        }`,
        link: `/student/card/${submission.assignment_student_id}?checked=1`,
      });
    } else if (decision === "return") {
      run(
        "UPDATE assignment_students SET status = 'returned' WHERE id = ?",
        [submission.assignment_student_id],
      );
      notify({
        userId: submission.student_id,
        type: "returned",
        title: "Работа возвращена на исправление",
        body: `«${submission.card_title}»${overallComment ? `: ${overallComment}` : ""}`,
        link: `/student/card/${submission.assignment_student_id}?returned=1`,
      });
    } else {
      run("UPDATE assignment_students SET status = 'checking' WHERE id = ?", [
        submission.assignment_student_id,
      ]);
      if (overallComment) {
        notify({
          userId: submission.student_id,
          type: "comment",
          title: "Учитель оставил комментарий",
          body: `«${submission.card_title}»: ${overallComment.slice(0, 140)}`,
          link: `/student/card/${submission.assignment_student_id}`,
        });
      }
    }
    if (overallComment) {
      run(
        "INSERT INTO comments (id, submission_id, exercise_id, author_id, body, created_at) VALUES (?, ?, NULL, ?, ?, ?)",
        [uid(), submissionId, teacher.id, overallComment, reviewedAt],
      );
    }
  });

  revalidatePath(`/teacher/review/${submissionId}`);
  revalidatePath("/teacher/review");
  revalidatePath("/teacher");
  revalidatePath("/student/results");
  return {
    success:
      decision === "accept"
        ? "Работа принята и оценена"
        : decision === "return"
          ? "Работа возвращена ученику"
          : "Проверка сохранена",
  };
}

export async function createScheduleEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacher = await ensureTeacherId();
  const title = text(formData, "title");
  const description = text(formData, "description");
  const startsAt = fromDateInput(formData.get("starts_at"));
  const endsAt = fromDateInput(formData.get("ends_at"));
  const groupId = text(formData, "group_id");
  if (title.length < 2) return { error: "Введите название события" };
  if (!startsAt) return { error: "Укажите дату и время" };
  if (groupId && !ownsGroup(teacher.id, groupId)) return { error: "Группа не найдена" };
  if (endsAt && new Date(endsAt) < new Date(startsAt)) {
    return { error: "Время окончания раньше начала" };
  }
  run(
    `INSERT INTO schedule_events (id, teacher_id, group_id, student_id, title, description, starts_at, ends_at, created_at)
     VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
    [uid(), teacher.id, groupId || null, title, description, startsAt, endsAt, nowIso()],
  );
  revalidatePath("/teacher/schedule");
  return { success: "Событие добавлено в расписание" };
}

export async function deleteScheduleEventAction(formData: FormData) {
  const teacher = await ensureTeacherId();
  const id = text(formData, "event_id");
  run("DELETE FROM schedule_events WHERE id = ? AND teacher_id = ?", [id, teacher.id]);
  revalidatePath("/teacher/schedule");
}

export async function markNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) return;
  run("UPDATE notifications SET read = 1 WHERE user_id = ?", [user.id]);
  revalidatePath("/student/notifications");
  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function markOneNotificationReadAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = text(formData, "notification_id");
  run("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?", [id, user.id]);
  revalidatePath("/student/notifications");
}
