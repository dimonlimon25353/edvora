import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { getUnreadNotificationCount } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireTeacher();
  const headerList = await headers();
  const currentPath = headerList.get("x-current-path") || "";
  const verification = getTeacherVerification(user.id);
  const isLocked = verification.status !== "passed";

  // Блокировка: если учитель не сдал тест — доступ открыт только на страницу верификации
  if (isLocked && currentPath !== "/teacher/verification") {
    redirect("/teacher/verification");
  }

  const unread = getUnreadNotificationCount(user.id);
  return (
    <AppShell user={user} unreadCount={unread} isTeacherLocked={isLocked}>
      {children}
    </AppShell>
  );
}
