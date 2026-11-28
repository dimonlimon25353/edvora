import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export function getWritableUploadDir(): string {
  if (process.env.UPLOAD_DIR) {
    try {
      if (!fs.existsSync(process.env.UPLOAD_DIR)) {
        fs.mkdirSync(process.env.UPLOAD_DIR, { recursive: true });
      }
      return process.env.UPLOAD_DIR;
    } catch {}
  }

  const isServerless = Boolean(
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    (typeof process.cwd === "function" && process.cwd().startsWith("/var/task"))
  );

  if (isServerless) {
    const tmp = path.join(os.tmpdir(), "edvora-storage", "uploads");
    try {
      if (!fs.existsSync(tmp)) fs.mkdirSync(tmp, { recursive: true });
    } catch {}
    return tmp;
  }

  const local = path.join(process.cwd(), "storage", "uploads");
  try {
    if (!fs.existsSync(local)) fs.mkdirSync(local, { recursive: true });
    return local;
  } catch {
    const tmp = path.join(os.tmpdir(), "edvora-storage", "uploads");
    try {
      if (!fs.existsSync(tmp)) fs.mkdirSync(tmp, { recursive: true });
    } catch {}
    return tmp;
  }
}
