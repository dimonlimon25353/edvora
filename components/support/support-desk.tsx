"use client";

import { useState, useTransition } from "react";
import {
  Headphones,
  Search,
  Send,
  CheckCircle2,
  Clock,
  User,
  GraduationCap,
  Sparkles,
  Inbox,
  AlertCircle,
  Loader2,
  RefreshCw,
  PlusCircle,
} from "lucide-react";
import {
  replySupportMessageAction,
  updateTicketStatusAction,
  getSupportTicketDetails,
  createSampleTicketAction,
} from "@/lib/actions/support";
import type { SupportTicket, SupportMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SupportDeskProps {
  initialTickets: SupportTicket[];
  initialActiveTicket: SupportTicket | null;
  initialMessages: SupportMessage[];
}

export function SupportDesk({
  initialTickets,
  initialActiveTicket,
  initialMessages,
}: SupportDeskProps) {
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(initialActiveTicket);
  const [messages, setMessages] = useState<SupportMessage[]>(initialMessages);
  const [filter, setFilter] = useState<"all" | "open" | "answered" | "closed">("all");
  const [search, setSearch] = useState("");
  const [replyText, setReplyText] = useState("");
  const [isPending, startTransition] = useTransition();

  // Фильтрация обращений
  const filteredTickets = tickets.filter((t) => {
    if (filter !== "all" && t.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = t.user_name?.toLowerCase().includes(q);
      const matchEmail = t.user_email?.toLowerCase().includes(q);
      const matchSubj = t.subject?.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchSubj) return false;
    }
    return true;
  });

  const handleSelectTicket = (t: SupportTicket) => {
    setActiveTicket(t);
    startTransition(async () => {
      const details = await getSupportTicketDetails(t.id);
      if (details.ticket) {
        setActiveTicket(details.ticket);
        setMessages(details.messages);
      }
    });
    window.history.pushState(null, "", `/teacher/support?ticketId=${t.id}`);
  };

  const handleCreateSample = () => {
    startTransition(async () => {
      const res = await createSampleTicketAction();
      if (res.success && res.ticketId) {
        window.location.href = `/teacher/support?ticketId=${res.ticketId}`;
      }
    });
  };

  const handleSendReply = () => {
    if (!activeTicket || !replyText.trim() || isPending) return;

    const currentMsg = replyText.trim();
    const targetTicketId = activeTicket.id;
    setReplyText("");

    // Оптимистичное обновление UI сразу в чате
    setMessages((prev) => [
      ...prev,
      {
        id: "temp-" + Date.now(),
        ticket_id: targetTicketId,
        sender_id: "me",
        is_support: 1,
        message: currentMsg,
        created_at: new Date().toISOString(),
      },
    ]);

    setTickets((prev) =>
      prev.map((t) => (t.id === targetTicketId ? { ...t, status: "answered" } : t))
    );
    if (activeTicket.id === targetTicketId) {
      setActiveTicket((prev) => (prev ? { ...prev, status: "answered" } : null));
    }

    const fd = new FormData();
    fd.append("ticket_id", targetTicketId);
    fd.append("message", currentMsg);

    startTransition(async () => {
      await replySupportMessageAction({}, fd);
    });
  };

  const handleToggleStatus = (status: "open" | "answered" | "closed") => {
    if (!activeTicket || isPending) return;

    const fd = new FormData();
    fd.append("ticket_id", activeTicket.id);
    fd.append("status", status);

    startTransition(async () => {
      await updateTicketStatusAction({}, fd);
      window.location.reload();
    });
  };

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[580px] overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
      {/* Левая панель: Список обращений */}
      <div className="flex w-80 shrink-0 flex-col border-r border-[#edf2f7] bg-[#f8fafc]">
        {/* Шапка левой панели */}
        <div className="border-b border-[#edf2f7] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Headphones className="text-[#2f80ed]" size={20} />
              <h2 className="text-base font-bold text-[#1e253a]">Обращения</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCreateSample}
                disabled={isPending}
                className="flex items-center gap-1 rounded-lg bg-[#eaf3ff] px-2 py-1 text-[11px] font-bold text-[#2f80ed] hover:bg-[#d8e9ff] transition"
                title="Создать тестовое обращение ученика для проверки"
              >
                <PlusCircle size={13} />
                <span>+ Тест</span>
              </button>
              <span className="rounded-full bg-[#eaf3ff] px-2.5 py-0.5 text-xs font-bold text-[#2f80ed]">
                {tickets.filter((t) => t.status === "open").length} новых
              </span>
            </div>
          </div>

          {/* Поиск */}
          <div className="relative mt-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по имени или email..."
              className="w-full rounded-xl border border-[#e2e8f0] bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-[#2f80ed]"
            />
          </div>

          {/* Фильтры */}
          <div className="mt-3 flex gap-1 text-[11px] font-medium text-[#64748b]">
            <button
              onClick={() => setFilter("all")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition",
                filter === "all" ? "bg-[#1e253a] text-white" : "hover:bg-[#e2e8f0]"
              )}
            >
              Все ({tickets.length})
            </button>
            <button
              onClick={() => setFilter("open")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition",
                filter === "open" ? "bg-[#2f80ed] text-white" : "hover:bg-[#e2e8f0]"
              )}
            >
              Открытые
            </button>
            <button
              onClick={() => setFilter("answered")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition",
                filter === "answered" ? "bg-emerald-600 text-white" : "hover:bg-[#e2e8f0]"
              )}
            >
              Отвечены
            </button>
            <button
              onClick={() => setFilter("closed")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition",
                filter === "closed" ? "bg-[#94a3b8] text-white" : "hover:bg-[#e2e8f0]"
              )}
            >
              Закрытые
            </button>
          </div>
        </div>

        {/* Список тикетов */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#edf2f7]">
          {filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#94a3b8]">
              <Inbox size={32} className="mx-auto mb-2 opacity-50" />
              Обращений в этой категории нет
            </div>
          ) : (
            filteredTickets.map((t) => {
              const isSelected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => handleSelectTicket(t)}
                  className={cn(
                    "flex w-full flex-col p-3.5 text-left transition hover:bg-white",
                    isSelected ? "bg-white border-l-4 border-l-[#2f80ed] shadow-sm" : ""
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold text-xs text-[#1e253a] truncate">
                      {t.user_role === "teacher" ? (
                        <User size={13} className="text-[#2f80ed] shrink-0" />
                      ) : (
                        <GraduationCap size={13} className="text-emerald-500 shrink-0" />
                      )}
                      <span className="truncate">{t.user_name || "Пользователь"}</span>
                    </div>
                    <span className="text-[10px] text-[#94a3b8] shrink-0">
                      {new Date(t.last_message_at).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>

                  <p className="mt-1 text-[11.5px] font-medium text-[#475569] truncate">
                    {t.subject}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[10.5px]">
                    <span className="text-[#94a3b8] truncate max-w-[170px]">{t.user_email}</span>
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[9.5px] font-bold uppercase",
                        t.status === "open"
                          ? "bg-amber-100 text-amber-700"
                          : t.status === "answered"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {t.status === "open"
                        ? "Новый"
                        : t.status === "answered"
                        ? "Отвечен"
                        : "Закрыт"}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Правая панель: Чат с выбранным пользователем */}
      <div className="flex flex-1 flex-col bg-white">
        {activeTicket ? (
          <>
            {/* Шапка чата с пользователем */}
            <div className="flex items-center justify-between border-b border-[#edf2f7] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eaf3ff] text-[#2f80ed] font-bold">
                  {activeTicket.user_name?.[0] || "U"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#1e253a]">
                      {activeTicket.user_name}
                    </h3>
                    <span className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                      {activeTicket.user_role === "teacher" ? "Учитель" : "Ученик"}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748b]">{activeTicket.user_email}</p>
                </div>
              </div>

              {/* Управление статусом тикета */}
              <div className="flex items-center gap-2">
                {activeTicket.status === "closed" ? (
                  <button
                    onClick={() => handleToggleStatus("open")}
                    className="flex items-center gap-1.5 rounded-xl border border-[#cbd5e1] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc]"
                  >
                    <RefreshCw size={13} /> Открыть снова
                  </button>
                ) : (
                  <button
                    onClick={() => handleToggleStatus("closed")}
                    className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 size={13} /> Завершить диалог
                  </button>
                )}
              </div>
            </div>

            {/* Тело чата */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-[#f8fafc] p-6">
              {messages.map((m) => {
                const isSupport = Boolean(m.is_support);
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "flex items-start gap-3",
                      isSupport ? "justify-end" : "justify-start"
                    )}
                  >
                    {!isSupport && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                        {activeTicket.user_name?.[0] || "U"}
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[75%] rounded-2xl p-4 text-[13.5px] leading-6 shadow-sm",
                        isSupport
                          ? "rounded-tr-sm bg-[#2f80ed] text-white"
                          : "rounded-tl-sm bg-white text-[#1e253a] border border-[#e2e8f0]"
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[10.5px]">
                        <span className={cn("font-bold", isSupport ? "text-blue-100" : "text-[#2f80ed]")}>
                          {isSupport ? "Вы (Служба поддержки)" : activeTicket.user_name}
                        </span>
                        <span className={isSupport ? "text-blue-100" : "text-[#94a3b8]"}>
                          {new Date(m.created_at).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                    {isSupport && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2f80ed] text-xs font-bold text-white shadow-sm">
                        ED
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Быстрые шаблоны ответов */}
            <div className="border-t border-[#edf2f7] bg-white px-6 pt-3 pb-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#64748b]">
                <span className="font-semibold text-xs text-[#1e253a] mr-1">Быстрый ответ:</span>
                <button
                  type="button"
                  onClick={() => setReplyText("Здравствуйте! Чем я могу вам помочь?")}
                  className="rounded-lg bg-[#f1f5f9] px-2.5 py-1 hover:bg-[#e2e8f0] transition"
                >
                  «Здравствуйте! Чем могу помочь?»
                </button>
                <button
                  type="button"
                  onClick={() => setReplyText("Проблема исправлена. Пожалуйста, обновите страницу и проверьте.")}
                  className="rounded-lg bg-[#f1f5f9] px-2.5 py-1 hover:bg-[#e2e8f0] transition"
                >
                  «Проблема исправлена, проверьте»
                </button>
                <button
                  type="button"
                  onClick={() => setReplyText("Уточните, пожалуйста, с какого устройства и браузера вы заходите?")}
                  className="rounded-lg bg-[#f1f5f9] px-2.5 py-1 hover:bg-[#e2e8f0] transition"
                >
                  «С какого устройства заходите?»
                </button>
              </div>
            </div>

            {/* Поле ввода ответа агента */}
            <div className="bg-white p-6 pt-2">
              <div className="flex items-end gap-3">
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Ответить пользователю ${activeTicket.user_name}... (ответ продублируется на email и в личный кабинет)`}
                  className="flex-1 rounded-2xl border border-[#cbd5e1] p-3.5 text-sm text-[#1e253a] outline-none transition focus:border-[#2f80ed] resize-none"
                />
                <button
                  type="button"
                  onClick={handleSendReply}
                  disabled={!replyText.trim() || isPending}
                  className="flex h-12 items-center gap-2 rounded-2xl bg-[#2f80ed] px-5 font-semibold text-white transition hover:bg-[#1d61c7] disabled:opacity-40"
                >
                  {isPending ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <span>Отправить</span>
                      <Send size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-[#94a3b8]">
            <Headphones size={48} className="mb-3 opacity-30 text-[#2f80ed]" />
            <h3 className="text-base font-bold text-[#1e253a]">Выберите обращение из списка слева</h3>
            <p className="mt-1 max-w-sm text-xs">
              Здесь будут отображаться сообщения от учеников и учителей. Вы сможете отвечать на них в реальном времени.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
