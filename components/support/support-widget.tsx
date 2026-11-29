"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import {
  Headphones,
  X,
  Send,
  CheckCircle2,
  Loader2,
  Mail,
  User,
} from "lucide-react";
import { getMySupportChat, sendUserSupportMessageAction } from "@/lib/actions/support";
import type { SupportTicket, SupportMessage, AppUser } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SupportWidget({ user }: { user?: AppUser | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();
  const [hasNewReply, setHasNewReply] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Не показываем виджет на самой странице панели поддержки
  const [isSupportPage, setIsSupportPage] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined" && (window.location.pathname.startsWith("/admin/support") || window.location.pathname.startsWith("/teacher/support"))) {
      setIsSupportPage(true);
    }
  }, []);

  const loadChat = async () => {
    try {
      const data = await getMySupportChat();
      setTicket(data.ticket);
      setMessages(data.messages);

      if (data.messages.length > 0) {
        const last = data.messages[data.messages.length - 1];
        if (last.is_support) {
          setHasNewReply(true);
        }
      }
    } catch (e) {
      console.error("Failed to load support chat:", e);
    }
  };

  useEffect(() => {
    loadChat();
    const interval = setInterval(loadChat, 15000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (isOpen) {
      setHasNewReply(false);
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [isOpen, messages]);

  if (isSupportPage) return null;

  const handleSend = () => {
    if (!messageText.trim() || isPending) return;
    setErrorMsg("");

    const fd = new FormData();
    fd.append("message", messageText.trim());
    if (ticket) fd.append("ticket_id", ticket.id);

    if (!user) {
      if (!guestEmail.trim() || !guestEmail.includes("@")) {
        setErrorMsg("Пожалуйста, укажите ваш email для получения ответа");
        return;
      }
      fd.append("email", guestEmail.trim());
      fd.append("name", guestName.trim() || "Посетитель");
    }

    startTransition(async () => {
      const res = await sendUserSupportMessageAction({}, fd);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setMessageText("");
        setSentSuccess(true);
        await loadChat();
        setTimeout(() => setSentSuccess(false), 4000);
      }
    });
  };

  return (
    <>
      {/* Кнопка в правом нижнем углу */}
      <div className="fixed bottom-5 right-5 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "relative flex items-center gap-2.5 rounded-full px-4 py-3 text-sm font-semibold shadow-xl transition-all duration-300 hover:scale-105 active:scale-95",
            isOpen
              ? "bg-[#1e253a] text-white"
              : "bg-gradient-to-r from-[#2f80ed] to-[#1d61c7] text-white shadow-blue-500/25"
          )}
        >
          {isOpen ? (
            <>
              <X size={19} />
              <span>Закрыть</span>
            </>
          ) : (
            <>
              <Headphones size={19} />
              <span>Поддержка</span>
              {hasNewReply && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow">
                  1
                </span>
              )}
            </>
          )}
        </button>
      </div>

      {/* Окно чата */}
      {isOpen && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[540px] w-[380px] max-w-[calc(100vw-30px)] flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Шапка чата */}
          <div className="flex items-center justify-between border-b border-[#edf2f7] bg-gradient-to-r from-[#2f80ed] to-[#1d61c7] p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white font-bold text-base shadow-inner">
                ED
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight">Служба поддержки EDVORA</h3>
                <p className="flex items-center gap-1.5 text-[11px] text-blue-100">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  На связи онлайн
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          {/* Сообщения */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#f8fafc] p-4 text-sm"
          >
            {/* Приветствие */}
            <div className="flex items-start gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2f80ed] text-[11px] font-bold text-white">
                ED
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 text-[13px] leading-5 text-[#2d3748] shadow-sm border border-[#e2e8f0]">
                <p className="font-semibold text-[#2f80ed] text-[11px] mb-1">Служба поддержки EDVORA</p>
                Здравствуйте{user?.name ? `, ${user.name}` : ""}! Напишите ваш вопрос или проблему. Мы ответим вам в чате и продублируем ответ на вашу почту.
              </div>
            </div>

            {messages.map((m) => {
              const isSupport = Boolean(m.is_support);
              return (
                <div
                  key={m.id}
                  className={cn(
                    "flex items-start gap-2.5",
                    isSupport ? "justify-start" : "justify-end"
                  )}
                >
                  {isSupport && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2f80ed] text-[11px] font-bold text-white">
                      ED
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl p-3 text-[13px] leading-5 shadow-sm",
                      isSupport
                        ? "rounded-tl-sm bg-white text-[#2d3748] border border-[#e2e8f0]"
                        : "rounded-tr-sm bg-[#2f80ed] text-white"
                    )}
                  >
                    {isSupport && (
                      <p className="font-semibold text-[#2f80ed] text-[11px] mb-1">
                        Поддержка EDVORA
                      </p>
                    )}
                    <p className="whitespace-pre-wrap">{m.message}</p>
                    <p
                      className={cn(
                        "mt-1 text-[10px]",
                        isSupport ? "text-[#a0aec0]" : "text-blue-100"
                      )}
                    >
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}

            {sentSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-[12px] font-semibold text-emerald-800 border border-emerald-200">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>Сообщение передано в службу поддержки! Ожидайте ответа.</span>
              </div>
            )}
          </div>

          {/* Форма отправки */}
          <div className="border-t border-[#e2e8f0] bg-white p-3.5 space-y-2">
            {errorMsg && (
              <p className="text-[11.5px] font-semibold text-rose-600">{errorMsg}</p>
            )}

            {/* Если пользователь не авторизован — запрашиваем имя и email */}
            {!user && messages.length === 0 && (
              <div className="space-y-2 mb-2">
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ваше имя"
                    className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2f80ed] focus:bg-white"
                  />
                </div>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="Ваш Email (куда прислать ответ)"
                    required
                    className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2f80ed] focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Напишите ваш вопрос..."
                className="flex-1 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3.5 py-2.5 text-[13px] text-[#1e253a] outline-none transition focus:border-[#2f80ed] focus:bg-white"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!messageText.trim() || isPending}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2f80ed] text-white transition hover:bg-[#1d61c7] disabled:opacity-40"
              >
                {isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
            <p className="text-center text-[10.5px] text-[#94a3b8]">
              Ответ поступит в чат и на вашу электронную почту
            </p>
          </div>
        </div>
      )}
    </>
  );
}
