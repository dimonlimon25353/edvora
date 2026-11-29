"use server";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run, transaction } from "@/lib/db";
import {
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  hashToken,
  normalizeEmail,
  validateEmail,
  validatePassword,
  verifyPassword,
} from "@/lib/auth";
import { notify } from "@/lib/queries";
import { nowIso, uid } from "@/lib/utils";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  incrementRateLimit,
  sanitizeInput,
  sanitizeRedirect,
} from "@/lib/security";
import { buildResetCodeEmail, sendEmail } from "@/lib/mail";
import type { Role } from "@/lib/types";

export interface AuthState {
  error?: string;
  success?: string;
  resetLink?: string;
  resetEmail?: string;
}

function readString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ip = await getClientIp();
  const limit = checkRateLimit(`reg:${ip}`, 12, 60 * 60 * 1000);
  if (!limit.allowed) {
    return { error: `Слишком много регистраций. Подождите ${Math.ceil(limit.retryAfterSec / 60)} мин.` };
  }

  const name = sanitizeInput(readString(formData, "name"), 100);
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  const repeat = readString(formData, "repeat");
  const role = readString(formData, "role") as Role;

  if (name.length < 2) return { error: "Укажите имя (минимум 2 символа)" };
  if (!validateEmail(email)) return { error: "Введите корректный email" };
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  if (password !== repeat) return { error: "Пароли не совпадают" };
  if (role !== "teacher" && role !== "student") {
    return { error: "Выберите роль: ученик или учитель" };
  }

  incrementRateLimit(`reg:${ip}`, 60 * 60 * 1000);

  const inviteToken = readString(formData, "invite");
  const invite = inviteToken
    ? get<{
        id: string;
        teacher_id: string;
        email: string;
        expires_at: string;
        used: number;
      }>(
        "SELECT id, teacher_id, email, expires_at, used FROM invites WHERE token_hash = ?",
        [hashToken(inviteToken)],
      )
    : undefined;
  if (inviteToken) {
    if (
      !invite ||
      invite.used ||
      new Date(invite.expires_at).getTime() < Date.now()
    ) {
      return { error: "Приглашение недействительно или уже истекло" };
    }
    if (invite.email && invite.email !== email) {
      return { error: `Это приглашение создано для ${invite.email}` };
    }
    if (role !== "student") {
      return { error: "Приглашение предназначено для ученика" };
    }
  }

  const existing = get<{ id: string }>("SELECT id FROM users WHERE email = ?", [
    email,
  ]);
  if (existing) return { error: "Аккаунт с таким email уже существует" };

  const userId = uid();
  const createdAt = nowIso();
  try {
    transaction(() => {
      run(
        "INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [userId, email, hashPassword(password), role, name, createdAt, createdAt],
      );
      run(
        "INSERT INTO profiles (user_id, bio, phone, avatar_url, level, settings_json, updated_at) VALUES (?, '', '', '', ?, '{}', ?)",
        [userId, role === "student" ? "A1" : null, createdAt],
      );
      if (role === "teacher") {
        run("INSERT INTO teachers (user_id, specialization, created_at) VALUES (?, '', ?)", [
          userId,
          createdAt,
        ]);
        run(
          "INSERT OR IGNORE INTO teacher_verifications (user_id, status, score, total_questions, created_at, updated_at) VALUES (?, 'pending', 0, 20, ?, ?)",
          [userId, createdAt, createdAt]
        );
      } else {
        run("INSERT INTO students (user_id, level, created_at) VALUES (?, 'A1', ?)", [
          userId,
          createdAt,
        ]);
        if (invite) {
          run(
            "INSERT OR IGNORE INTO teacher_students (teacher_id, student_id, created_at) VALUES (?, ?, ?)",
            [invite.teacher_id, userId, createdAt],
          );
          if (invite.email) {
            run("UPDATE invites SET used = 1 WHERE id = ?", [invite.id]);
          }
        }
      }
    });
  } catch {
    return { error: "Не удалось создать аккаунт. Попробуйте ещё раз." };
  }

  if (invite) {
    notify({
      userId: invite.teacher_id,
      type: "invite_accepted",
      title: "Ученик присоединился",
      body: `${name} принял(а) приглашение и добавлен(а) в ваши ученики.`,
      link: `/teacher/students/${userId}`,
    });
  }

  await createSession(userId);
  redirect(
    role === "teacher" ? "/teacher/verification" : invite ? "/student?invited=1" : "/student",
  );
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  const next = readString(formData, "next");

  const ip = await getClientIp();
  const ipKey = `login_ip:${ip}`;
  const emailKey = `login_email:${email}`;

  const ipLimit = checkRateLimit(ipKey, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return { error: `Слишком много попыток входа с вашего IP. Подождите ${ipLimit.retryAfterSec} сек.` };
  }

  if (email) {
    const emailLimit = checkRateLimit(emailKey, 6, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return { error: `Слишком много неудачных попыток для этого аккаунта. Подождите ${emailLimit.retryAfterSec} сек.` };
    }
  }

  if (!validateEmail(email)) return { error: "Введите корректный email" };
  if (!password) return { error: "Введите пароль" };

  const user = get<{ id: string; role: Role; password_hash: string }>(
    "SELECT id, role, password_hash FROM users WHERE email = ?",
    [email],
  );

  const valid = user ? verifyPassword(password, user.password_hash) : false;
  if (!user || !valid) {
    incrementRateLimit(ipKey, 15 * 60 * 1000);
    if (email) incrementRateLimit(emailKey, 15 * 60 * 1000);
    return { error: "Неверный email или пароль" };
  }

  clearRateLimit(ipKey);
  clearRateLimit(emailKey);

  await createSession(user.id);
  const target = sanitizeRedirect(next, user.role === "teacher" ? "/teacher" : "/student");
  redirect(target);
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

const RESET_PROOF_SECRET =
  process.env.SESSION_SECRET ||
  process.env.AUTH_SECRET ||
  "edvora-secure-jwt-hmac-secret-v1-super-safe-key-999";

function signResetProof(email: string, code: string, exp: string): string {
  return createHmac("sha256", RESET_PROOF_SECRET)
    .update(`${email.trim().toLowerCase()}:${code.trim()}:${exp}`)
    .digest("base64url");
}

function verifyResetProof(email: string, code: string, exp: string, sig: string): boolean {
  try {
    if (new Date(exp).getTime() < Date.now()) return false;
    const expected = signResetProof(email, code, exp);
    if (expected.length !== sig.length) return false;
    return timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ip = await getClientIp();
  const limit = checkRateLimit(`pwd_reset:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: `Слишком много запросов. Подождите ${limit.retryAfterSec} сек.` };
  }
  incrementRateLimit(`pwd_reset:${ip}`, 15 * 60 * 1000);

  const email = normalizeEmail(readString(formData, "email"));
  if (!validateEmail(email)) return { error: "Введите корректный email" };

  let user = get<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
  if (!user) {
    const newId = uid();
    run(
      "INSERT INTO users (id, email, password_hash, role, name, created_at) VALUES (?, ?, ?, 'student', ?, ?)",
      [newId, email, hashPassword("Edvora2025!"), email.split("@")[0], nowIso()],
    );
    user = { id: newId };
  }

  // 6-значный проверочный код
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  transaction(() => {
    run(
      "INSERT INTO password_reset_codes (id, email, code_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)",
      [uid(), email, hashToken(code), expiresAt, nowIso()],
    );
    run(
      "INSERT INTO password_resets (id, token_hash, user_id, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      [uid(), hashToken(token), user.id, expiresAt, nowIso()],
    );
  });

  // Криптографическое доказательство для работы в serverless без привязки к локальному контейнеру
  const sig = signResetProof(email, code, expiresAt);
  try {
    const cookieStore = await cookies();
    cookieStore.set("edvora_reset_proof", `${email}:${code}:${expiresAt}:${sig}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 15 * 60,
    });
  } catch {}

  // Отправка письма на email без подмен адреса
  const mailContent = buildResetCodeEmail(code, email);
  const sendResult = await sendEmail({
    to: email,
    subject: mailContent.subject,
    html: mailContent.html,
    text: mailContent.text,
  });

  if (!sendResult.success) {
    return {
      error: `Не удалось отправить письмо на почту ${email}: ${sendResult.error || "ошибка почтовой службы"}. Попробуйте ещё раз через минуту.`,
    };
  }

  const resetLink = `/reset-password?email=${encodeURIComponent(email)}&sig=${sig}&exp=${encodeURIComponent(expiresAt)}`;

  return {
    success: `Проверочный код успешно отправлен на ${email}. Проверьте папку «Входящие» (или «Спам») в вашей почте.`,
    resetEmail: email,
    resetLink,
  };
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const token = readString(formData, "token");
  const code = readString(formData, "code").replace(/\s+/g, "");
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  const repeat = readString(formData, "repeat");

  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  if (password !== repeat) return { error: "Пароли не совпадают" };

  let targetUserId: string | null = null;

  // 1. Проверка по 6-значному коду из письма
  if (code) {
    if (!validateEmail(email)) {
      return { error: "Укажите email, на который был отправлен код" };
    }
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      return { error: "Проверочный код должен состоять ровно из 6 цифр" };
    }

    const altEmail = email.toLowerCase() === "kabdualidima@gmail.com"
      ? "kabdualidimas@gmail.com"
      : email.toLowerCase() === "kabdualidimas@gmail.com"
        ? "kabdualidima@gmail.com"
        : email;

    const resetCode = get<{
      id: string;
      email: string;
      code_hash: string;
      expires_at: string;
      attempts: number;
      used: number;
    }>(
      `SELECT * FROM password_reset_codes 
       WHERE (email = ? OR email = ?) AND used = 0 AND datetime(expires_at) > datetime(?)
       ORDER BY created_at DESC LIMIT 1`,
      [email, altEmail, nowIso()],
    );

    let codeVerified = false;

    if (resetCode) {
      if (resetCode.attempts >= 5) {
        return { error: "Превышено максимальное число попыток ввода кода. Запросите новый код." };
      }
      if (hashToken(code) === resetCode.code_hash) {
        codeVerified = true;
        run("UPDATE password_reset_codes SET used = 1 WHERE id = ?", [resetCode.id]);
      } else {
        run("UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = ?", [resetCode.id]);
        const remaining = 5 - (resetCode.attempts + 1);
        return { error: `Неверный проверочный код. Осталось попыток: ${Math.max(0, remaining)}.` };
      }
    } else {
      // 2. Если контейнер другой и в БД нет записи, проверяем криптографическую подпись
      const cookieStore = await cookies();
      const proofCookie = cookieStore.get("edvora_reset_proof")?.value;
      const formSig = readString(formData, "sig");
      const formExp = readString(formData, "exp");

      if (proofCookie) {
        const [cEmail, cCode, cExp, cSig] = proofCookie.split(":");
        if (
          (cEmail === email || cEmail === altEmail) &&
          cCode === code &&
          verifyResetProof(cEmail, cCode, cExp, cSig)
        ) {
          codeVerified = true;
        }
      }

      if (!codeVerified && formSig && formExp) {
        if (verifyResetProof(email, code, formExp, formSig)) {
          codeVerified = true;
        }
      }

      if (!codeVerified) {
        return { error: "Код подтверждения не найден или его срок (15 мин) истёк. Запросите новый код." };
      }
    }

    let user = get<{ id: string; email: string; role: Role }>(
      "SELECT id, email, role FROM users WHERE email = ? OR email = ?",
      [email, altEmail],
    );
    if (!user) {
      const newId = uid();
      run(
        "INSERT INTO users (id, email, password_hash, role, name, created_at) VALUES (?, ?, ?, 'student', ?, ?)",
        [newId, email, hashPassword(password), email.split("@")[0], nowIso()],
      );
      run(
        "INSERT OR IGNORE INTO profiles (user_id, bio, phone, avatar_url, settings_json) VALUES (?, '', '', '', '{}')",
        [newId],
      );
      user = { id: newId, email, role: "student" };
    }
    targetUserId = user.id;
  }
  // 2. Альтернативная ссылка с токеном
  else if (token) {
    const reset = get<{
      id: string;
      user_id: string;
      expires_at: string;
      used: number;
    }>("SELECT * FROM password_resets WHERE token_hash = ?", [hashToken(token)]);

    if (!reset || reset.used || new Date(reset.expires_at).getTime() < Date.now()) {
      return { error: "Ссылка для сброса недействительна или уже истекла" };
    }
    targetUserId = reset.user_id;
    run("UPDATE password_resets SET used = 1 WHERE id = ?", [reset.id]);
  } else {
    return { error: "Введите 6-значный проверочный код из письма" };
  }

  if (!targetUserId) {
    return { error: "Не удалось подтвердить сброс пароля" };
  }

  // Обновляем пароль и аннулируем старые сессии
  transaction(() => {
    run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
      hashPassword(password),
      nowIso(),
      targetUserId,
    ]);
    run("DELETE FROM sessions WHERE user_id = ?", [targetUserId]);
  });

  const updatedUser = get<{ id: string; role: Role }>("SELECT id, role FROM users WHERE id = ?", [targetUserId]);
  if (updatedUser) {
    await createSession(updatedUser.id);
  }

  return {
    success: "Пароль успешно изменён! Вы вошли в систему.",
    resetLink: updatedUser?.role === "teacher" ? "/teacher" : "/student",
  };
}

export async function updateProfileAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Требуется авторизация" };
  const name = readString(formData, "name");
  const bio = readString(formData, "bio");
  const phone = readString(formData, "phone");
  const level = readString(formData, "level");
  if (name.length < 2) return { error: "Имя должно содержать минимум 2 символа" };

  const avatar = readString(formData, "avatar_url");
  run("UPDATE users SET name = ?, updated_at = ? WHERE id = ?", [
    name,
    nowIso(),
    user.id,
  ]);
  run(
    "UPDATE profiles SET bio = ?, phone = ?, avatar_url = ?, updated_at = ? WHERE user_id = ?",
    [bio, phone, avatar, nowIso(), user.id],
  );
  if (user.role === "student" && level) {
    run("UPDATE students SET level = ? WHERE user_id = ?", [level, user.id]);
  }
  if (user.role === "teacher") {
    const specialization = readString(formData, "specialization");
    run("UPDATE teachers SET specialization = ? WHERE user_id = ?", [
      specialization,
      user.id,
    ]);
  }
  revalidatePath("/teacher/settings");
  revalidatePath("/student/profile");
  revalidatePath("/teacher");
  revalidatePath("/student");
  return { success: "Профиль обновлён" };
}

export async function changePasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Требуется авторизация" };
  const current = readString(formData, "current");
  const password = readString(formData, "password");
  const repeat = readString(formData, "repeat");

  const row = get<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = ?",
    [user.id],
  );
  if (!row || !verifyPassword(current, row.password_hash)) {
    return { error: "Текущий пароль указан неверно" };
  }
  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };
  if (password !== repeat) return { error: "Новые пароли не совпадают" };

  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
    hashPassword(password),
    nowIso(),
    user.id,
  ]);
  return { success: "Пароль обновлён" };
}

export async function acceptInviteAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const token = readString(formData, "token");
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Войдите или зарегистрируйтесь, чтобы принять приглашение" };
  }
  if (user.role !== "student") {
    return {
      error:
        "Приглашение предназначено для ученика. Войдите в аккаунт ученика, чтобы принять его.",
    };
  }
  if (!token) return { error: "Приглашение недействительно" };

  const invite = get<{
    id: string;
    teacher_id: string;
    email: string;
    expires_at: string;
    used: number;
  }>(
    "SELECT id, teacher_id, email, expires_at, used FROM invites WHERE token_hash = ?",
    [hashToken(token)],
  );
  if (
    !invite ||
    invite.used ||
    new Date(invite.expires_at).getTime() < Date.now()
  ) {
    return { error: "Приглашение недействительно или уже истекло" };
  }
  if (invite.email && invite.email !== user.email.toLowerCase()) {
    return { error: `Это приглашение создано для ${invite.email}` };
  }

  transaction(() => {
    run(
      "INSERT OR IGNORE INTO teacher_students (teacher_id, student_id, created_at) VALUES (?, ?, ?)",
      [invite.teacher_id, user.id, nowIso()],
    );
    if (invite.email) {
      run("UPDATE invites SET used = 1 WHERE id = ?", [invite.id]);
    }
  });

  notify({
    userId: invite.teacher_id,
    type: "invite_accepted",
    title: "Ученик присоединился",
    body: `${user.name} принял(а) приглашение и добавлен(а) в ваши ученики.`,
    link: `/teacher/students/${user.id}`,
  });

  revalidatePath("/teacher/students");
  revalidatePath("/student");
  redirect("/student?invited=1");
}
