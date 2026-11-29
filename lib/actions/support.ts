"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { get, all, run, transaction, type SqlValue } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isSupportEmail } from "@/lib/types";
import { notify } from "@/lib/queries";
import { nowIso, uid } from "@/lib/utils";
import { sendEmail } from "@/lib/mail";
import type { SupportTicket, SupportMessage, Role } from "@/lib/types";

export interface SupportActionState {
  error?: string;
  success?: string;
  ticketId?: string;
}

/**
 * Получить активное обращение текущего пользователя или гостя вместе с историей сообщений
 */
export async function getMySupportChat(): Promise<{
  ticket: SupportTicket | null;
  messages: SupportMessage[];
}> {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestEmail = cookieStore.get("edvora_support_email")?.value;

  let ticket: SupportTicket | undefined;

  if (user) {
    ticket = get<SupportTicket>(
      `SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`,
      [user.id]
    );
  } else if (guestEmail) {
    const guestUser = get<{ id: string }>("SELECT id FROM users WHERE email = ?", [guestEmail.toLowerCase()]);
    if (guestUser) {
      ticket = get<SupportTicket>(
        `SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`,
        [guestUser.id]
      );
    }
  }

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
 * Отправить реальное сообщение в поддержку (от ученика, учителя или посетителя)
 */
export async function sendUserSupportMessageAction(
  _prev: SupportActionState,
  formData: FormData
): Promise<SupportActionState> {
  const user = await getCurrentUser();
  const messageText = (formData.get("message") as string || "").trim();
  const rawEmail = (formData.get("email") as string || user?.email || "").trim().toLowerCase();
  const rawName = (formData.get("name") as string || user?.name || "Посетитель сайта").trim();
  const subject = (formData.get("subject") as string || "").trim() || "Вопрос в службу поддержки";

  if (!messageText) {
    return { error: "Пожалуйста, введите текст сообщения" };
  }
  if (!rawEmail || !rawEmail.includes("@")) {
    return { error: "Пожалуйста, укажите корректный email для ответа" };
  }

  let senderUserId = user?.id;
  let senderName = user?.name || rawName;
  const senderRole = user?.role === "teacher" ? "Учитель" : user?.role === "student" ? "Ученик" : "Посетитель сайта";

  if (!senderUserId) {
    let existingUser = get<{ id: string; name: string; role: Role }>("SELECT id, name, role FROM users WHERE email = ?", [rawEmail]);
    if (!existingUser) {
      const guestId = uid();
      run(
        `INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at)
         VALUES (?, ?, 'guest_account', 'student', ?, datetime('now'), datetime('now'))`,
        [guestId, rawEmail, rawName]
      );
      run(
        `INSERT OR IGNORE INTO profiles (user_id, bio, phone, avatar_url, settings_json, updated_at)
         VALUES (?, '', '', '', '{}', datetime('now'))`,
        [guestId]
      );
      existingUser = { id: guestId, name: rawName, role: "student" };
    }
    senderUserId = existingUser.id;
    senderName = existingUser.name || rawName;
  }

  try {
    const cookieStore = await cookies();
    cookieStore.set("edvora_support_email", rawEmail, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  } catch {}

  let ticketId = (formData.get("ticket_id") as string || "").trim();
  const now = nowIso();

  transaction(() => {
    let ticket = ticketId
      ? get<SupportTicket>("SELECT * FROM support_tickets WHERE id = ? AND user_id = ?", [ticketId, senderUserId])
      : get<SupportTicket>("SELECT * FROM support_tickets WHERE user_id = ? AND status != 'closed' ORDER BY updated_at DESC LIMIT 1", [senderUserId]);

    if (!ticket) {
      ticketId = uid();
      run(
        `INSERT INTO support_tickets (id, user_id, subject, status, last_message_at, created_at, updated_at)
         VALUES (?, ?, ?, 'open', ?, ?, ?)`,
        [ticketId, senderUserId, subject, now, now, now]
      );
    } else {
      ticketId = ticket.id;
      run(
        `UPDATE support_tickets SET status = 'open', last_message_at = ?, updated_at = ? WHERE id = ?`,
        [now, now, ticketId]
      );
    }

    run(
      `INSERT INTO support_messages (id, ticket_id, sender_id, is_support, message, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`,
      [uid(), ticketId, senderUserId, messageText, now]
    );

    const supportUser = get<{ id: string }>("SELECT id FROM users WHERE email = 'kabdualidimas@gmail.com'");
    if (supportUser && supportUser.id !== senderUserId) {
      notify({
        userId: supportUser.id,
        type: "support_new_ticket",
        title: `Новое обращение от ${senderName}`,
        body: messageText.length > 90 ? messageText.slice(0, 90) + "..." : messageText,
        link: `/admin/support?ticketId=${ticketId}`,
      });
    }
  });

  // Отправляем РЕАЛЬНОЕ письмо на почту поддержки kabdualidimas@gmail.com
  sendEmail({
    to: "kabdualidimas@gmail.com",
    subject: `[EDVORA Поддержка] Новое обращение от ${senderName} (${rawEmail})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
        <h2 style="color: #2f80ed; margin: 0 0 16px 0; font-size: 20px;">Новое обращение в службу поддержки EDVORA</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; width: 100px;">От кого:</td>
            <td style="padding: 6px 0; color: #1e293b; font-weight: bold;">${senderName} (${senderRole})</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Email:</td>
            <td style="padding: 6px 0; color: #2f80ed;">${rawEmail}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Тема:</td>
            <td style="padding: 6px 0; color: #1e293b; font-weight: 600;">${subject}</td>
          </tr>
        </table>
        <div style="background-color: #f8fafc; border-left: 4px solid #2f80ed; padding: 16px; border-radius: 8px; font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 24px;">
          ${messageText.replace(/\n/g, "<br/>")}
        </div>
        <a href="https://edvora-two-iota.vercel.app/admin/support?ticketId=${ticketId}" style="display: inline-block; background-color: #2f80ed; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 14px;">
          Открыть обращение в панели поддержки →
        </a>
      </div>
    `,
    text: `Новое обращение в поддержку EDVORA:\nОт: ${senderName} (${rawEmail})\nТема: ${subject}\n\nСообщение:\n${messageText}\n\nОтветить: https://edvora-two-iota.vercel.app/admin/support?ticketId=${ticketId}`,
  }).catch((err) => console.error("[Support] Admin email send error:", err));

  revalidatePath("/admin/support");
  return { success: "Ваше сообщение отправлено в службу поддержки", ticketId };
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
  const params: SqlValue[] = [];

  if (filter !== "all") {
    query += ` WHERE t.status = ?`;
    params.push(filter);
  }

  query += ` ORDER BY t.last_message_at DESC`;

  return all<SupportTicket>(query, params);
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
          <p>Агент службы поддержки ответил на ваше обращение:</p>
          <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; font-size: 15px; line-height: 1.5; margin: 16px 0;">
            ${replyText.replace(/\n/g, "<br/>")}
          </div>
          <p style="color: #6b7280; font-size: 13px;">Вы также можете продолжить диалог прямо в личном кабинете на платформе EDVORA.</p>
        </div>
      `,
      text: `Здравствуйте! Служба поддержки EDVORA ответила на ваше обращение:\n\n${replyText}\n\nКоманда EDVORA`,
    }).catch((err) => console.error("[Support] Email notify error:", err));
  }

  revalidatePath("/admin/support");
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

  revalidatePath("/admin/support");
  return { success: `Статус изменён на: ${status}`, ticketId };
}
