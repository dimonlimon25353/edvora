import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkStudentAccess, markStarted } from "@/lib/student-access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "student") {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }
  let body: { assignmentStudentId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }
  const access = checkStudentAccess(user.id, body.assignmentStudentId ?? "");
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: 403 });
  }
  markStarted(user.id, body.assignmentStudentId ?? "");
  return NextResponse.json({ ok: true });
}
