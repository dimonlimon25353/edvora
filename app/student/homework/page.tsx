import { FileText } from "lucide-react";
import { StudentAssignmentsScreen } from "@/components/student/assignments-screen";

export const dynamic = "force-dynamic";
export const metadata = { title: "Домашние задания" };

export default async function StudentHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  return (
    <StudentAssignmentsScreen
      type="homework"
      eyebrow="Обучение"
      title="Домашние задания"
      description="Домашняя работа с дедлайнами. Ответы сохраняются автоматически — можно вернуться в любой момент."
      icon={FileText}
      emptyTitle="Домашних заданий пока нет"
      emptyDescription="Учитель ещё не выдал домашнюю работу. Она появится здесь сразу после назначения."
      searchParams={query}
    />
  );
}
