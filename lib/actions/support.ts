"use server";

import { revalidatePath } from "next/cache";
import { get, all, run, transaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isSupportEmail } from "@/lib/types";
import { notify } from "@/lib/queries";
import { nowIso, uid } from "@/lib/utils";
import { sendEmail } from "@/lib/mail";
import type { SupportTicket, SupportMessage } from "@/lib/types";

export interface SupportActionState {
  error?: string;
  success?: string;
  ticketId?: string;
}

/**
 * Получить активное обращение текущего пользователя вместе с историей сообщений
 */
export async function getMySupportChat(): Promise<{
  ticket: SupportTicket | null;
  messages: SupportMessage[];
}> {
  const user = await getCurrentUser();
  if (!user) return { ticket: null, messages: [] };

  const ticket = get<SupportTicket>(
    `SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`,
    [user.id]
  );

  if (!ticket) {
    return { ticket: null, messages: [] };
  }

  const messages = all<SupportMessage>(
    `SELECT m.*, u.name as sender_name, u.email as sender_email
       FROM support_messages m
       JOIN users u ON u.id = m.sender_id
      WHERE m.ticket_id = ?
      ORDER BY m.created_at ASC`,
    [ticket.id]
  );

  return { ticket, messages };
}

/**
 * Отправить сообщение в поддержку от имени ученика или учителя
 */
export async function sendUserSupportMessageAction(
  _prev: SupportActionState,
  formData: FormData
): Promise<SupportActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Необходимо войти в аккаунт" };

  const messageText = (formData.get("message") as string || "").trim();
  const subject = (formData.get("subject") as string || "").trim() || "Вопрос по платформе";

  if (!messageText) {
    return { error: "Сообщение не может быть пустым" };
  }

  let ticketId = (formData.get("ticket_id") as string || "").trim();
  const now = nowIso();

  transaction(() => {
    // Если тикет не указан или уже закрыт, ищем или создаём
    let ticket = ticketId
      ? get<SupportTicket>("SELECT * FROM support_tickets WHERE id = ? AND user_id = ?", [ticketId, user.id])
      : get<SupportTicket>("SELECT * FROM support_tickets WHERE user_id = ? AND status != 'closed' ORDER BY updated_at DESC LIMIT 1", [user.id]);

    if (!ticket) {
      ticketId = uid();
      run(
        `INSERT INTO support_tickets (id, user_id, subject, status, last_message_at, created_at, updated_at)
         VALUES (?, ?, ?, 'open', ?, ?, ?)`,
        [ticketId, user.id, subject, now, now, now]
      );
    } else {
      ticketId = ticket.id;
      run(
        `UPDATE support_tickets SET status = 'open', last_message_at = ?, updated_at = ? WHERE id = ?`,
        [now, now, ticketId]
      );
    }

    // Сохраняем сообщение
    run(
      `INSERT INTO support_messages (id, ticket_id, sender_id, is_support, message, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`,
      [uid(), ticketId, user.id, messageText, now]
    );

    // Уведомляем администратора поддержки
    const supportUser = get<{ id: string }>("SELECT id FROM users WHERE email = 'kabdualidimas@gmail.com'");
    if (supportUser && supportUser.id !== user.id) {
      notify({
        userId: supportUser.id,
        type: "support_new_ticket",
        title: `Новое обращение от ${user.name}`,
        body: messageText.length > 90 ? messageText.slice(0, 90) + "..." : messageText,
        link: `/teacher/support?ticketId=${ticketId}`,
      });
    }
  });

  revalidatePath("/teacher/support");
  return { success: "Сообщение отправлено агенту поддержки", ticketId };
}

/**
 * Получить все обращения (только для аккаунта поддержки kabdualidimas@gmail.com)
 */
export async function getAllSupportTicketsForAdmin(filter: "all" | "open" | "answered" | "closed" = "all"): Promise<SupportTicket[]> {
  const user = await getCurrentUser();
  if (!user || !isSupportEmail(user.email)) return [];

  let query = `
    SELECT t.*, u.name as user_name, u.email as user_email, u.role as user_role,
           (SELECT COUNT(*) FROM support_messages m WHERE m.ticket_id = t.id AND m.is_support = 0) as user_msg_count
      FROM support_tickets t
      JOIN users u ON u.id = t.user_id
  `;

  if (filter !== "all") {
    query += ` WHERE t.status = '${filter}'`;
  }

  query += ` ORDER BY t.last_message_at DESC`;

  return all<SupportTicket>(query);
}

/**
 * Получить подробности обращения с перепиской для админа
 */
export async function getSupportTicketDetails(ticketId: string): Promise<{
  ticket: SupportTicket | null;
  messages: SupportMessage[];
}> {
  const user = await getCurrentUser();
  if (!user) return { ticket: null, messages: [] };

  const isSupport = isSupportEmail(user.email);

  const ticket = get<SupportTicket>(
    `SELECT t.*, u.name as user_name, u.email as user_email, u.role as user_role
       FROM support_tickets t
       JOIN users u ON u.id = t.user_id
      WHERE t.id = ? ${isSupport ? "" : "AND t.user_id = ?"}`.trim(),
    isSupport ? [ticketId] : [ticketId, user.id]
  );

  if (!ticket) return { ticket: null, messages: [] };

  const messages = all<SupportMessage>(
    `SELECT m.*, u.name as sender_name, u.email as sender_email
       FROM support_messages m
       JOIN users u ON u.id = m.sender_id
      WHERE m.ticket_id = ?
      ORDER BY m.created_at ASC`,
    [ticket.id]
  );

  return { ticket, messages };
}

/**
 * Ответ агента поддержки пользователю
 */
export async function replySupportMessageAction(
  _prev: SupportActionState,
  formData: FormData
): Promise<SupportActionState> {
  const user = await getCurrentUser();
  if (!user || !isSupportEmail(user.email)) {
    return { error: "Доступ запрещён: требуется аккаунт службы поддержки" };
  }

  const ticketId = (formData.get("ticket_id") as string || "").trim();
  const replyText = (formData.get("message") as string || "").trim();

  if (!ticketId || !replyText) {
    return { error: "Введите текст ответа" };
  }

  const ticket = get<SupportTicket & { user_email: string; user_name: string }>(
    `SELECT t.*, u.email as user_email, u.name as user_name
       FROM support_tickets t
       JOIN users u ON u.id = t.user_id
      WHERE t.id = ?`,
    [ticketId]
  );

  if (!ticket) {
    return { error: "Обращение не найдено" };
  }

  const now = nowIso();

  transaction(() => {
    run(
      `INSERT INTO support_messages (id, ticket_id, sender_id, is_support, message, created_at)
       VALUES (?, ?, ?, 1, ?, ?)`,
      [uid(), ticketId, user.id, replyText, now]
    );

    run(
      `UPDATE support_tickets SET status = 'answered', last_message_at = ?, updated_at = ? WHERE id = ?`,
      [now, now, ticketId]
    );

    // Уведомление пользователю внутри платформы
    notify({
      userId: ticket.user_id,
      type: "support_reply",
      title: "Ответ от службы поддержки EDVORA",
      body: replyText.length > 90 ? replyText.slice(0, 90) + "..." : replyText,
      link: ticket.user_role === "student" ? "/student" : "/teacher",
    });
  });

  // Отправляем уведомление пользователю на email (асинхронно, не блокируя ответ)
  if (ticket.user_email) {
    sendEmail({
      to: ticket.user_email,
      subject: `Ответ службы поддержки EDVORA: «${ticket.subject}»`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; rounded: 12px;">
          <h2 style="color: #2f80ed; margin-top: 0;">Служба поддержки EDVORA</h2>
          <p>Здравствуйте, <b>${ticket.user_name || "пользователь"}</b>!</p>
          <p>Агент поддержки <b>Димас</b> ответил на ваше обращение:</p>
          <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; font-size: 15px; line-height: 1.5; margin: 16px 0;">
            ${replyText.replace(/\n/g, "<br/>")}
          </div>
          <p style="color: #6b7280; font-size: 13px;">Вы также можете продолжить диалог прямо в личном кабинете на платформе EDVORA.</p>
        </div>
      `,
      text: `Здравствуйте! Агент поддержки Димас ответил на ваше обращение:\n\n${replyText}\n\nКоманда EDVORA`,
    }).catch((err) => console.error("[Support] Email notify error:", err));
  }

  revalidatePath("/teacher/support");
  return { success: "Ответ успешно отправлен", ticketId };
}

/**
 * Сменить статус тикета (закрыть / открыть снова)
 */
export async function updateTicketStatusAction(
  _prev: SupportActionState,
  formData: FormData
): Promise<SupportActionState> {
  const user = await getCurrentUser();
  if (!user || !isSupportEmail(user.email)) {
    return { error: "Доступ запрещён" };
  }

  const ticketId = (formData.get("ticket_id") as string || "").trim();
  const status = (formData.get("status") as string || "").trim();

  if (!ticketId || !["open", "answered", "closed"].includes(status)) {
    return { error: "Некорректные данные" };
  }

  run(
    `UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?`,
    [status, nowIso(), ticketId]
  );

  revalidatePath("/teacher/support");
  return { success: `Статус изменён на: ${status}`, ticketId };
}
