import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";

const MAX_SIZE = 20 * 1024 * 1024;
const allowed = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
  "video/mp4",
  "video/webm",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/zip",
];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не выбран" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Файл пустой" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: "Файл слишком большой. Максимум 20 МБ." },
      { status: 400 },
    );
  }

  const mime = file.type || "application/octet-stream";
  if (!allowed.includes(mime)) {
    return NextResponse.json(
      { error: "Этот тип файла не поддерживается" },
      { status: 400 },
    );
  }

  const original = file.name || "file";
  const ext = path.extname(original).slice(0, 10).replace(/[^.\w]/g, "");
  const id = uid();
  const storageName = `${id}${ext}`;
  const uploadDir = path.join(process.cwd(), "storage", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const storagePath = path.join(uploadDir, storageName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(storagePath, buffer);

  run(
    "INSERT INTO files (id, owner_id, original_name, mime, size, storage_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, user.id, original.slice(0, 200), mime, file.size, storageName, nowIso()],
  );

  return NextResponse.json({
    id,
    url: `/api/files/${id}`,
    name: original,
    mime,
    size: file.size,
  });
}
