import Link from "next/link";
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Sparkles,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { all, run } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";
export const metadata = { title: "Уведомления" };

export default async function StudentNotificationsPage() {
  const user = await requireStudent();

  const notifications = all<{
    id: string;
    type: string;
    title: string;
    body: string;
    link: string;
    read: number;
    created_at: string;
  }>(
    `SELECT id, type, title, body, link, read, created_at
       FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC`,
    [user.id],
  );

  async function markAllRead() {
    "use server";
    const student = await requireStudent();
    run("UPDATE notifications SET read = 1 WHERE user_id = ?", [student.id]);
    revalidatePath("/student/notifications");
    revalidatePath("/student");
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Аккаунт"
        title="Уведомления"
        subtitle="Все новости об оценках, новых домашних заданиях и проверках."
        action={
          unreadCount > 0 ? (
            <form action={markAllRead}>
              <button type="submit" className="btn btn-secondary btn-sm">
                <Check size={14} /> Прочитать все
              </button>
            </form>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Уведомлений пока нет"
          description="Здесь будут появляться отметки учителя, напоминания о дедлайнах и комментарии."
        />
      ) : (
        <div className="card divide-y divide-[#edf1f8] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-3.5 p-4 transition ${
                !n.read ? "bg-[#f5f9ff]" : "hover:bg-[#fbfdff]"
              }`}
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  !n.read ? "bg-[#2f80ed] text-white" : "bg-[#f0f4fa] text-[#718099]"
                }`}
              >
                <Bell size={18} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13.5px] font-bold text-[#232c44]">{n.title}</p>
                  {!n.read ? (
                    <span className="h-2 w-2 rounded-full bg-[#2f80ed]" />
                  ) : null}
                </div>
                {n.body ? (
                  <p className="mt-1 text-[12px] leading-5 text-[#63708a]">{n.body}</p>
                ) : null}
                <div className="mt-2 flex items-center gap-3 text-[11px] text-[#939fb2]">
                  <span>{formatDateTime(n.created_at)}</span>
                  {n.link ? (
                    <Link
                      href={n.link}
                      className="inline-flex items-center gap-1 font-semibold text-[#2f80ed] hover:underline"
                    >
                      Перейти <ExternalLink size={12} />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
