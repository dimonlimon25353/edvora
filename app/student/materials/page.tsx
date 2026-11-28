import { FolderOpen } from "lucide-react";
import { StudentAssignmentsScreen } from "@/components/student/assignments-screen";

export const dynamic = "force-dynamic";
export const metadata = { title: "Материалы" };

export default async function StudentMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  return (
    <StudentAssignmentsScreen
      type="material"
      eyebrow="Обучение"
      title="Материалы"
      description="Файлы, ссылки и полезные материалы, которые подготовил ваш учитель."
      icon={FolderOpen}
      emptyTitle="Материалов пока нет"
      emptyDescription="Здесь появятся файлы, ссылки и заметки от учителя."
      searchParams={query}
    />
  );
}
