import { requireTeacher } from "@/lib/auth";
import { CardBuilder } from "@/components/card-builder";
import type { CardType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новая карточка" };

const allowed: CardType[] = ["lesson", "homework", "test", "material"];

export default async function NewCardPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  await requireTeacher();
  const params = await searchParams;
  const initialType = allowed.includes(params.type as CardType)
    ? (params.type as CardType)
    : "lesson";
  return <CardBuilder card={null} initialType={initialType} />;
}
