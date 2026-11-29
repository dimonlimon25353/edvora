import { getCurrentUser } from "@/lib/auth";
import { isSupportEmail } from "@/lib/types";
import { redirect } from "next/navigation";
import {
  getAllSupportTicketsForAdmin,
  getSupportTicketDetails,
} from "@/lib/actions/support";
import { SupportDesk } from "@/components/support/support-desk";
import { Headphones, ShieldAlert, ArrowLeft } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Служба поддержки EDVORA" };

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ ticketId?: string }>;
}) {
  const user = await getCurrentUser();

  // Только аккаунт поддержки kabdualidimas@gmail.com имеет доступ к этой панели
  if (!user || !isSupportEmail(user.email)) {
    redirect("/login");
  }

  const { ticketId } = await searchParams;
  const tickets = await getAllSupportTicketsForAdmin("all");

  let activeTicket = null;
  let messages: any[] = [];

  const targetId = ticketId || tickets[0]?.id;
  if (targetId) {
    const details = await getSupportTicketDetails(targetId);
    activeTicket = details.ticket;
    messages = details.messages;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Верхняя навигационная панель администратора */}
      <header className="border-b border-[#e2e8f0] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={user.role === "teacher" ? "/teacher" : "/student"}
              className="flex items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-white transition"
            >
              <ArrowLeft size={14} /> В личный кабинет
            </Link>
            <div className="h-5 w-[1px] bg-[#e2e8f0]" />
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2f80ed] text-white shadow-md shadow-blue-500/20">
                <Headphones size={18} />
              </div>
              <div>
                <h1 className="text-sm font-black text-[#1e253a] leading-none">
                  Панель службы поддержки EDVORA
                </h1>
                <p className="mt-1 text-[11px] text-[#64748b] leading-none">
                  Администратор: <span className="font-semibold text-[#2f80ed]">{user.name}</span> ({user.email})
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Поддержка онлайн
            </span>
          </div>
        </div>
      </header>

      {/* Основная рабочая область стола поддержки */}
      <main className="mx-auto max-w-[1400px] p-6">
        <SupportDesk
          initialTickets={tickets}
          initialActiveTicket={activeTicket}
          initialMessages={messages}
        />
      </main>
    </div>
  );
}
