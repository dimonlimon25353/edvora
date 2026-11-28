import { BookOpen } from "lucide-react";
import { StudentAssignmentsScreen } from "@/components/student/assignments-screen";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои уроки" };

export default async function StudentLessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  return (
    <StudentAssignmentsScreen
      type="lesson"
      eyebrow="Обучение"
      title="Мои уроки"
      description="Интерактивные уроки от вашего учителя. Продолжайте с того места, где остановились."
      icon={BookOpen}
      emptyTitle="Уроков пока нет"
      emptyDescription="Когда учитель назначит вам урок, он появится здесь. Загляните позже или напишите учителю."
      searchParams={query}
    />
  );
}
