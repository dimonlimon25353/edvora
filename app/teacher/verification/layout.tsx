import { requireTeacher } from "@/lib/auth";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { getUnreadNotificationCount } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherVerificationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireTeacher();
  const verification = getTeacherVerification(user.id);
  const unread = getUnreadNotificationCount(user.id);

  return (
    <AppShell
      user={user}
      unreadCount={unread}
      isTeacherLocked={verification.status !== "passed"}
    >
      {children}
    </AppShell>
  );
}
