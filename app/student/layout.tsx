import { requireStudent } from "@/lib/auth";
import {
  ensureDeadlineNotifications,
  getUnreadNotificationCount,
} from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStudent();
  ensureDeadlineNotifications(user.id);
  const unread = getUnreadNotificationCount(user.id);
  return (
    <AppShell user={user} unreadCount={unread}>
      {children}
    </AppShell>
  );
}
