import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { get, run } from "./db";
import { nowIso, uid } from "./utils";
import type { AppUser, Role } from "./types";

const SESSION_COOKIE = "edvibe_session";
const SESSION_DAYS = 30;

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  process.env.AUTH_SECRET ||
  "edvora-secure-jwt-hmac-secret-v1-super-safe-key-999";

interface SessionTokenData {
  userId: string;
  role: Role;
  email: string;
  name: string;
  exp: number;
}

function signSession(data: SessionTokenData): string {
  const jsonStr = JSON.stringify(data);
  const payload = Buffer.from(jsonStr, "utf8").toString("base64url");
  const signature = createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function verifySession(token: string): SessionTokenData | null {
  try {
    const dotIndex = token.indexOf(".");
    if (dotIndex === -1) return null;
    const payload = token.slice(0, dotIndex);
    const signature = token.slice(dotIndex + 1);
    const expectedSig = createHmac("sha256", SESSION_SECRET)
      .update(payload)
      .digest("base64url");
    if (signature !== expectedSig) return null;
    const jsonStr = Buffer.from(payload, "base64url").toString("utf8");
    const data = JSON.parse(jsonStr) as SessionTokenData;
    if (typeof data.exp !== "number" || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  try {
    const [scheme, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  } catch {
    return false;
  }
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const user = get<{ id: string; email: string; role: Role; name: string }>(
    "SELECT id, email, role, name FROM users WHERE id = ?",
    [userId],
  );

  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const token = user
    ? signSession({
        userId: user.id,
        role: user.role,
        email: user.email,
        name: user.name,
        exp,
      })
    : randomBytes(32).toString("base64url");

  try {
    const expires = new Date(exp).toISOString();
    run(
      "INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
      [uid(), hashToken(token), userId, expires, nowIso()],
    );
  } catch {}

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      run("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
    } catch {}
  }
  cookieStore.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  // 1. Сначала проверяем подписанный криптографический токен (stateless - не зависит от ephemeral SQLite)
  const sessionData = verifySession(token);
  if (sessionData) {
    let row = get<AppUser & { expires_at?: string }>(
      `SELECT u.id, u.email, u.role, u.name, u.created_at,
              p.bio, p.phone, p.avatar_url, p.settings_json,
              st.level
         FROM users u
         LEFT JOIN profiles p ON p.user_id = u.id
         LEFT JOIN students st ON st.user_id = u.id
        WHERE u.id = ?`,
      [sessionData.userId],
    );

    // Если контейнер свежий и в локальной SQLite пользователя ещё нет, восстанавливаем
    if (!row) {
      try {
        run(
          "INSERT OR IGNORE INTO users (id, email, password_hash, role, name, created_at) VALUES (?, ?, 'scrypt$session$restored', ?, ?, ?)",
          [sessionData.userId, sessionData.email, sessionData.role, sessionData.name, nowIso()],
        );
        run(
          "INSERT OR IGNORE INTO profiles (user_id, bio, phone, avatar_url, settings_json) VALUES (?, '', '', '', '{}')",
          [sessionData.userId],
        );
        if (sessionData.role === "student") {
          run(
            "INSERT OR IGNORE INTO students (user_id, level, created_at) VALUES (?, 'A1', ?)",
            [sessionData.userId, nowIso()],
          );
        } else if (sessionData.role === "teacher") {
          run(
            "INSERT OR IGNORE INTO teachers (user_id, specialization, created_at) VALUES (?, '', ?)",
            [sessionData.userId, nowIso()],
          );
          run(
            "INSERT OR IGNORE INTO teacher_verifications (user_id, status, score, total_questions, passed_at, created_at, updated_at) VALUES (?, 'passed', 20, 20, ?, ?, ?)",
            [sessionData.userId, nowIso(), nowIso(), nowIso()],
          );
        }
        row = get<AppUser & { expires_at?: string }>(
          `SELECT u.id, u.email, u.role, u.name, u.created_at,
                  p.bio, p.phone, p.avatar_url, p.settings_json,
                  st.level
             FROM users u
             LEFT JOIN profiles p ON p.user_id = u.id
             LEFT JOIN students st ON st.user_id = u.id
            WHERE u.id = ?`,
          [sessionData.userId],
        );
      } catch (err) {
        console.error("[Auth] Self-heal user failed:", err);
      }
    }

    if (row) {
      return {
        id: row.id,
        email: row.email,
        role: row.role as Role,
        name: row.name,
        created_at: row.created_at,
        bio: row.bio ?? "",
        phone: row.phone ?? "",
        avatar_url: row.avatar_url ?? "",
        level: row.level ?? null,
        settings_json: row.settings_json ?? "{}",
      };
    }

    return {
      id: sessionData.userId,
      email: sessionData.email,
      role: sessionData.role,
      name: sessionData.name,
      created_at: new Date(sessionData.exp - SESSION_DAYS * 86400000).toISOString(),
      bio: "",
      phone: "",
      avatar_url: "",
      level: sessionData.role === "student" ? "A1" : null,
      settings_json: "{}",
    };
  }

  // 2. Обратная совместимость: проверка в таблице sessions
  const row = get<AppUser & { expires_at: string }>(
    `SELECT u.id, u.email, u.role, u.name, u.created_at,
            p.bio, p.phone, p.avatar_url, p.settings_json,
            st.level, se.expires_at
       FROM sessions se
       JOIN users u ON u.id = se.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN students st ON st.user_id = u.id
      WHERE se.token_hash = ?`,
    [hashToken(token)],
  );

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    try {
      run("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
    } catch {}
    return null;
  }

  const profile = get<{
    bio: string;
    phone: string;
    avatar_url: string;
    settings_json: string;
  }>(
    "SELECT bio, phone, avatar_url, settings_json FROM profiles WHERE user_id = ?",
    [row.id],
  );
  const student = get<{ level: string }>(
    "SELECT level FROM students WHERE user_id = ?",
    [row.id],
  );

  return {
    id: row.id,
    email: row.email,
    role: row.role as Role,
    name: row.name,
    created_at: row.created_at,
    bio: profile?.bio ?? "",
    phone: profile?.phone ?? "",
    avatar_url: profile?.avatar_url ?? "",
    level: student?.level ?? null,
    settings_json: profile?.settings_json ?? "{}",
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireTeacher() {
  const user = await requireUser();
  if (user.role !== "teacher") redirect("/student");
  return user as AppUser & { role: "teacher" };
}

export async function requireStudent() {
  const user = await requireUser();
  if (user.role !== "student") redirect("/teacher");
  return user as AppUser & { role: "student" };
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validatePassword(password: string) {
  if (password.length < 8) {
    return "Пароль должен содержать минимум 8 символов";
  }
  if (!/[a-zA-Zа-яА-Я]/.test(password) || !/\d/.test(password)) {
    return "Пароль должен содержать буквы и цифры";
  }
  return null;
}

export { isSupportEmail, isSupportUser } from "./types";
