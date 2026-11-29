import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { DatabaseSync } from "node:sqlite";

function getWritableDataDir(): string {
  if (process.env.DATA_DIR) {
    try {
      if (!fs.existsSync(process.env.DATA_DIR)) {
        fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
      }
      return process.env.DATA_DIR;
    } catch {}
  }

  // Detect serverless environments (Vercel, AWS Lambda, etc.) where /var/task is read-only
  const isServerless = Boolean(
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    (typeof process.cwd === "function" && process.cwd().startsWith("/var/task"))
  );

  if (isServerless) {
    const tmpDir = path.join(os.tmpdir(), "edvora-data");
    try {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    } catch {}
    return tmpDir;
  }

  const localDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "edvora-data");
    try {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    } catch {}
    return tmpDir;
  }
}

const dataDir = getWritableDataDir();
const dbPath = process.env.DATABASE_PATH || path.join(dataDir, "edvibe.db");

// If running in serverless / tmp and dbPath doesn't exist, copy from bundled template.db if present
try {
  if (!fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
    const templatePath = path.join(process.cwd(), "template.db");
    if (fs.existsSync(/*turbopackIgnore: true*/ templatePath)) {
      fs.copyFileSync(templatePath, dbPath);
    }
  }
} catch {}

const schema = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bio TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  level TEXT,
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS teachers (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  specialization TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'A1',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS teacher_students (
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (teacher_id, student_id)
);

CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'A1',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  added_at TEXT NOT NULL,
  PRIMARY KEY (group_id, student_id)
);

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'A1',
  type TEXT NOT NULL CHECK (type IN ('lesson', 'homework', 'test', 'material')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_sections (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL REFERENCES card_sections(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL DEFAULT '{}',
  correct_answer_json TEXT NOT NULL DEFAULT '{}',
  hint TEXT NOT NULL DEFAULT '',
  points INTEGER NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
  available_from TEXT,
  due_at TEXT,
  access_open INTEGER NOT NULL DEFAULT 1,
  allow_retry INTEGER NOT NULL DEFAULT 0,
  mandatory INTEGER NOT NULL DEFAULT 1,
  allow_submission INTEGER NOT NULL DEFAULT 1,
  allow_edit_after_review INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignment_students (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started',
  started_at TEXT,
  submitted_at TEXT,
  completed_at TEXT,
  score INTEGER,
  progress INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  assignment_student_id TEXT NOT NULL UNIQUE REFERENCES assignment_students(id) ON DELETE CASCADE,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'submitted',
  score INTEGER,
  max_score INTEGER NOT NULL DEFAULT 0,
  teacher_comment TEXT NOT NULL DEFAULT '',
  allow_answers_view INTEGER NOT NULL DEFAULT 1,
  attempt INTEGER NOT NULL DEFAULT 1,
  submitted_at TEXT NOT NULL,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS answers (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  answer_json TEXT NOT NULL DEFAULT '{}',
  is_correct INTEGER,
  points_awarded REAL,
  teacher_comment TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  UNIQUE (submission_id, exercise_id)
);

CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  grade INTEGER,
  comment TEXT NOT NULL DEFAULT '',
  graded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  exercise_id TEXT REFERENCES exercises(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  card_id TEXT REFERENCES cards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'file',
  url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  dedupe_key TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, dedupe_key)
);

CREATE TABLE IF NOT EXISTS progress (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  assignment_student_id TEXT NOT NULL REFERENCES assignment_students(id) ON DELETE CASCADE,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  sections_completed_json TEXT NOT NULL DEFAULT '[]',
  last_activity_at TEXT NOT NULL,
  UNIQUE (student_id, assignment_student_id)
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  used INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schedule_events (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES teachers(user_id) ON DELETE CASCADE,
  group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
  student_id TEXT REFERENCES students(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT 'Обращение в поддержку',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  last_message_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_support INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS teacher_verifications (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'failed')),
  score INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 20,
  test_started_at TEXT,
  passed_at TEXT,
  last_attempt_at TEXT,
  cooldown_until TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_teacher_verifications_status ON teacher_verifications(status);

CREATE INDEX IF NOT EXISTS idx_teacher_students_teacher ON teacher_students(teacher_id);
CREATE INDEX IF NOT EXISTS idx_group_members_student ON group_members(student_id);
CREATE INDEX IF NOT EXISTS idx_cards_teacher ON cards(teacher_id, type);
CREATE INDEX IF NOT EXISTS idx_sections_card ON card_sections(card_id, position);
CREATE INDEX IF NOT EXISTS idx_exercises_section ON exercises(section_id, position);
CREATE INDEX IF NOT EXISTS idx_assignments_card ON assignments(card_id);
CREATE INDEX IF NOT EXISTS idx_assignment_students_student ON assignment_students(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id, status);
CREATE INDEX IF NOT EXISTS idx_answers_submission ON answers(submission_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_events_teacher ON schedule_events(teacher_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_reset_codes_email ON password_reset_codes(email);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id, status);
CREATE INDEX IF NOT EXISTS idx_support_messages_ticket ON support_messages(ticket_id, created_at);
`;

declare global {
  // eslint-disable-next-line no-var
  var __edvibeDb: DatabaseSync | undefined;
}

export const db: DatabaseSync =
  globalThis.__edvibeDb ?? new DatabaseSync(dbPath);

try {
  db.exec("PRAGMA busy_timeout = 10000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA synchronous = NORMAL;");
} catch {}

if (!globalThis.__edvibeDb) {
  try {
    db.exec(schema);
  } catch (err) {
    console.error("[DB schema exec error]:", err);
  }

  // Автоматическая инициализация/актуализация аккаунта службы поддержки
  try {
    const salt = "d1m4s5upp0rt5alt";
    const { scryptSync } = require("node:crypto");
    const hash = scryptSync("@dm1n1234", salt, 64).toString("hex");
    const passHash = `scrypt$${salt}$${hash}`;

    const existingSupport = db.prepare("SELECT id, name FROM users WHERE email = ?").get("kabdualidimas@gmail.com") as { id: string; name: string } | undefined;
    if (existingSupport) {
      db.prepare("UPDATE users SET password_hash = ? WHERE email = 'kabdualidimas@gmail.com'").run(passHash);
    } else {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at)
        VALUES ('teacher-dimas', 'kabdualidimas@gmail.com', ?, 'teacher', 'Димаш Кабдуали', datetime('now'), datetime('now'))
      `).run(passHash);
      db.prepare(`
        INSERT OR IGNORE INTO teachers (user_id, specialization, created_at)
        VALUES ('teacher-dimas', 'Преподаватель', datetime('now'))
      `).run();
      db.prepare(`
        INSERT OR IGNORE INTO profiles (user_id, bio, phone, avatar_url, settings_json, updated_at)
        VALUES ('teacher-dimas', '', '', '', '{}', datetime('now'))
      `).run();
    }

    // Автоматическая верификация для Димаша и существующих учителей платформы
    const adminTeachers = db.prepare("SELECT id FROM users WHERE email IN ('kabdualidimas@gmail.com', 'kabdualidima@gmail.com')").all() as { id: string }[];
    for (const t of adminTeachers) {
      db.prepare(`
        INSERT INTO teacher_verifications (user_id, status, score, total_questions, passed_at, created_at, updated_at)
        VALUES (?, 'passed', 20, 20, datetime('now'), datetime('now'), datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET status = 'passed', score = 20, passed_at = COALESCE(passed_at, datetime('now'))
      `).run(t.id);
    }
  } catch (err) {
    console.error("[DB] Failed to ensure support user:", err);
  }

  globalThis.__edvibeDb = db;
}

export type SqlValue = string | number | null;

export function all<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): T[] {
  try {
    const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
    return rows.map((row) => ({ ...row })) as T[];
  } catch (err) {
    console.error("[DB all error]", sql, err);
    return [];
  }
}

export function get<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): T | undefined {
  try {
    const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
    return row ? ({ ...row } as T) : undefined;
  } catch (err) {
    console.error("[DB get error]", sql, err);
    return undefined;
  }
}

export function run(sql: string, params: SqlValue[] = []) {
  try {
    return db.prepare(sql).run(...params);
  } catch (err) {
    console.error("[DB run error]", sql, err);
    return { changes: 0, lastInsertRowid: 0 };
  }
}

export function transaction<T>(fn: () => T): T {
  try {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } catch {
    // Если транзакция не удалась из-за блокировки, выполняем без транзакции
    return fn();
  }
}
