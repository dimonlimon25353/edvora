import { requireTeacher } from "@/lib/auth";
import { isSupportEmail } from "@/lib/types";
import { redirect } from "next/navigation";
import {
  getAllSupportTicketsForAdmin,
  getSupportTicketDetails,
} from "@/lib/actions/support";
import { SupportDesk } from "@/components/support/support-desk";
import { Headphones, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Служба поддержки EDVORA" };

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ ticketId?: string }>;
}) {
  const teacher = await requireTeacher();
  const isSupport = isSupportEmail(teacher.email);

  if (!isSupport) {
    redirect("/teacher");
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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-[#1e253a] flex items-center gap-2">
          <Headphones className="text-[#2f80ed]" size={26} />
          Панель службы поддержки EDVORA
        </h1>
        <p className="text-xs text-[#64748b] mt-1">
          Вы вошли как агент службы поддержки ({teacher.email}). Отвечайте на вопросы пользователей платформы.
        </p>
      </div>

      <SupportDesk
        initialTickets={tickets}
        initialActiveTicket={activeTicket}
        initialMessages={messages}
      />
    </div>
  );
}
