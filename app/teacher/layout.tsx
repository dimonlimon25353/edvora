import { requireTeacher } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireTeacher();
  const unread = getUnreadNotificationCount(user.id);
  return (
    <AppShell user={user} unreadCount={unread}>
      {children}
    </AppShell>
  );
}
