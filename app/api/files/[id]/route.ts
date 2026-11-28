import fs from "node:fs/promises";
import path from "node:path";
import { get } from "@/lib/db";
import { getWritableUploadDir } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const file = get<{
    storage_path: string;
    original_name: string;
    mime: string;
  }>("SELECT storage_path, original_name, mime FROM files WHERE id = ?", [id]);
  if (!file) return new Response("Файл не найден", { status: 404 });

  try {
    // Prevent directory traversal attacks by strictly extracting the file basename
    const safeName = path.basename(file.storage_path);
    const uploadDir = path.resolve(getWritableUploadDir());
    const targetPath = path.resolve(uploadDir, safeName);

    // Verify target path stays strictly inside uploadDir
    if (!targetPath.startsWith(uploadDir)) {
      return new Response("Доступ запрещён", { status: 403 });
    }

    const buffer = await fs.readFile(targetPath);
    const headers: Record<string, string> = {
      "Content-Type": file.mime,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(
        file.original_name,
      )}`,
    };

    // If file is SVG, block inline script execution to prevent SVG-based XSS
    if (file.mime === "image/svg+xml") {
      headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'";
    }

    return new Response(new Uint8Array(buffer), { headers });
  } catch {
    return new Response("Файл не найден", { status: 404 });
  }
}
