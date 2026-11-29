"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireTeacher } from "@/lib/auth";
import { get, run, transaction } from "@/lib/db";
import { nowIso } from "@/lib/utils";
import {
  COOLDOWN_DAYS,
  getClientQuestions,
  getTeacherVerification,
  NATIVE_QUESTIONS,
  PASSING_SCORE,
  TEST_DURATION_SECONDS,
  type ClientQuestion,
  type TeacherVerificationRecord,
} from "@/lib/teacher-verification";

export interface StartTestResult {
  ok: boolean;
  error?: string;
  questions?: ClientQuestion[];
  durationSeconds?: number;
  startedAt?: string;
}

export interface SubmitTestResult {
  ok: boolean;
  error?: string;
  score?: number;
  total?: number;
  passed?: boolean;
  cooldownUntil?: string | null;
  cooldownFormatted?: string;
  results?: Array<{
    id: number;
    question: string;
    userAnswer: number;
    correctAnswer: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

/**
 * Начать тест верификации преподавателя
 */
export async function startTeacherTestAction(): Promise<StartTestResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "teacher") {
    return { ok: false, error: "Доступ только для преподавателей" };
  }

  const current = getTeacherVerification(user.id);
  if (current.status === "passed") {
    return { ok: false, error: "Вы уже успешно подтвердили свою квалификацию!" };
  }

  if (current.isOnCooldown) {
    return {
      ok: false,
      error: `Тест временно заблокирован. Повторная попытка будет доступна через ${current.cooldownRemainingFormatted}.`,
    };
  }

  const now = nowIso();

  transaction(() => {
    const existing = get<TeacherVerificationRecord>(
      "SELECT user_id FROM teacher_verifications WHERE user_id = ?",
      [user.id]
    );

    if (existing) {
      run(
        "UPDATE teacher_verifications SET test_started_at = ?, updated_at = ? WHERE user_id = ?",
        [now, now, user.id]
      );
    } else {
      run(
        `INSERT INTO teacher_verifications (user_id, status, score, total_questions, test_started_at, created_at, updated_at)
         VALUES (?, 'pending', 0, 20, ?, ?, ?)`,
        [user.id, now, now, now]
      );
    }
  });

  return {
    ok: true,
    questions: getClientQuestions(),
    durationSeconds: TEST_DURATION_SECONDS,
    startedAt: now,
  };
}

/**
 * Завершить и проверить тест верификации
 */
export async function submitTeacherTestAction(
  answers: Record<number, number>
): Promise<SubmitTestResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "teacher") {
    return { ok: false, error: "Доступ только для преподавателей" };
  }

  const record = get<TeacherVerificationRecord>(
    "SELECT * FROM teacher_verifications WHERE user_id = ?",
    [user.id]
  );

  const now = Date.now();
  const nowIsoString = nowIso();

  // Проверка кулдауна
  if (record?.cooldown_until) {
    const cooldownTime = new Date(record.cooldown_until).getTime();
    if (cooldownTime > now) {
      return {
        ok: false,
        error: "Действует ограничение по времени между попытками (7 дней).",
      };
    }
  }

  // Подсчёт результатов
  let score = 0;
  const detailedResults = NATIVE_QUESTIONS.map((q) => {
    const userAns = typeof answers[q.id] === "number" ? answers[q.id] : -1;
    const isCorrect = userAns === q.correctIndex;
    if (isCorrect) score += 1;

    return {
      id: q.id,
      question: q.question,
      userAnswer: userAns,
      correctAnswer: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const passed = score >= PASSING_SCORE;

  let cooldownUntil: string | null = null;
  let cooldownFormatted = "";

  if (!passed) {
    // Не сдал -> 7 дней кулдаун
    const cooldownDate = new Date(now + COOLDOWN_DAYS * 24 * 3600 * 1000);
    cooldownUntil = cooldownDate.toISOString();
    cooldownFormatted = "7 дней";
  }

  transaction(() => {
    if (record) {
      run(
        `UPDATE teacher_verifications
            SET status = ?,
                score = ?,
                total_questions = 20,
                passed_at = ?,
                last_attempt_at = ?,
                cooldown_until = ?,
                updated_at = ?
          WHERE user_id = ?`,
        [
          passed ? "passed" : "failed",
          score,
          passed ? nowIsoString : record.passed_at,
          nowIsoString,
          passed ? null : cooldownUntil,
          nowIsoString,
          user.id,
        ]
      );
    } else {
      run(
        `INSERT INTO teacher_verifications
         (user_id, status, score, total_questions, passed_at, last_attempt_at, cooldown_until, created_at, updated_at)
         VALUES (?, ?, ?, 20, ?, ?, ?, ?, ?)`,
        [
          user.id,
          passed ? "passed" : "failed",
          score,
          passed ? nowIsoString : null,
          nowIsoString,
          passed ? null : cooldownUntil,
          nowIsoString,
          nowIsoString,
        ]
      );
    }
  });

  revalidatePath("/teacher");
  revalidatePath("/teacher/settings");
  revalidatePath("/teacher/verification");

  return {
    ok: true,
    score,
    total: 20,
    passed,
    cooldownUntil,
    cooldownFormatted,
    results: detailedResults,
  };
}
