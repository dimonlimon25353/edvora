import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { getCardWithContent } from "@/lib/queries";
import { CardBuilder } from "@/components/card-builder";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактор карточки" };

export default async function EditCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; duplicated?: string }>;
}) {
  const user = await requireTeacher();
  const { id } = await params;
  const query = await searchParams;
  const card = getCardWithContent(id, user.id);
  if (!card) notFound();
  return (
    <CardBuilder
      card={card}
      saved={query.saved === "1" || query.duplicated === "1"}
    />
  );
}
