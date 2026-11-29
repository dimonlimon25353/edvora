import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { getUnreadNotificationCount } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireTeacher();
  const verification = getTeacherVerification(user.id);

  // Если тест не сдан — вход в разделы учителя строго закрыт
  if (verification.status !== "passed") {
    redirect("/teacher/verification");
  }

  const unread = getUnreadNotificationCount(user.id);
  return (
    <AppShell user={user} unreadCount={unread} isTeacherLocked={false}>
      {children}
    </AppShell>
  );
}
