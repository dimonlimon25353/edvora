import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveCard, type IncomingCard } from "@/lib/card-save";

export const runtime = "nodejs";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "teacher") {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }
  const { id } = await params;
  let payload: IncomingCard;
  try {
    payload = (await request.json()) as IncomingCard;
  } catch {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }
  const result = saveCard(user.id, payload, id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ id: result.id });
}
