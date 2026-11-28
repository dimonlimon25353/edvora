import { FileQuestion } from "lucide-react";
import { StudentAssignmentsScreen } from "@/components/student/assignments-screen";

export const dynamic = "force-dynamic";
export const metadata = { title: "Тесты" };

export default async function StudentTestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  return (
    <StudentAssignmentsScreen
      type="test"
      eyebrow="Обучение"
      title="Тесты"
      description="Проверочные работы с автоматической проверкой. Результат появится сразу после отправки."
      icon={FileQuestion}
      emptyTitle="Тестов пока нет"
      emptyDescription="Когда учитель назначит тест, он появится здесь. Автопроверка покажет результат сразу."
      searchParams={query}
    />
  );
}
