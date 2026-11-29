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

    // Уведомляем администратора поддержки на платформе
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

  // Отправляем письмо-уведомление на почту поддержки kabdualidimas@gmail.com
  sendEmail({
    to: "kabdualidimas@gmail.com",
    subject: `[EDVORA Поддержка] Новое обращение от ${user.name}: «${subject}»`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2f80ed; margin-top: 0;">Новое обращение в службу поддержки EDVORA</h2>
        <p><b>Отправитель:</b> ${user.name} (${user.email}, роль: ${user.role === 'teacher' ? 'Учитель' : 'Ученик'})</p>
        <p><b>Тема:</b> ${subject}</p>
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; font-size: 15px; line-height: 1.5; margin: 16px 0;">
          ${messageText.replace(/\n/g, "<br/>")}
        </div>
        <p><a href="https://edvora-edvora5.vercel.app/teacher/support?ticketId=${ticketId}" style="background-color: #2f80ed; color: white; padding: 10px 18px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Открыть диалог в Панели поддержки →</a></p>
      </div>
    `,
    text: `Новое обращение в поддержку от ${user.name} (${user.email}):\n\n${messageText}\n\nОтветить в панели поддержки: https://edvora-edvora5.vercel.app/teacher/support?ticketId=${ticketId}`,
  }).catch((err) => console.error("[Support] Admin email send error:", err));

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

/**
 * Создать тестовое обращение (для проверки работы агентом)
 */
export async function createSampleTicketAction(): Promise<SupportActionState> {
  const user = await getCurrentUser();
  if (!user || !isSupportEmail(user.email)) {
    return { error: "Доступ запрещён" };
  }

  let student = get<{ id: string; name: string }>("SELECT id, name FROM users WHERE role = 'student' LIMIT 1");
  if (!student) {
    const sId = uid();
    run(`
      INSERT OR IGNORE INTO users (id, email, password_hash, role, name, created_at, updated_at)
      VALUES (?, 'anna.student@edvora.ru', 'scrypt$123$456', 'student', 'Анна Смирнова', datetime('now'), datetime('now'))
    `, [sId]);
    run(`
      INSERT OR IGNORE INTO students (user_id, level, created_at)
      VALUES (?, 'A2', datetime('now'))
    `, [sId]);
    student = { id: sId, name: "Анна Смирнова" };
  }

  const sampleSubjects = [
    "Вопрос по проверке домашней работы",
    "Не получается запустить интерактивный тест",
    "Как изменить уровень английского в профиле?",
    "Подскажите по грамматическому правилу Past Simple",
  ];
  const sampleMessages = [
    "Здравствуйте! Я отправил домашнее задание вчера, подскажите, когда учитель его проверит?",
    "Добрый день! Нажимаю кнопку «Начать тест», но страница загружается долго. Что делать?",
    "Здравствуйте! Я закончил уровень A1, как мне перейти на A2?",
    "Подскажите, почему в упражнении глагол не принимает окончание -ed?",
  ];

  const randIdx = Math.floor(Math.random() * sampleSubjects.length);
  const ticketId = uid();
  const now = nowIso();

  transaction(() => {
    run(
      `INSERT INTO support_tickets (id, user_id, subject, status, last_message_at, created_at, updated_at)
       VALUES (?, ?, ?, 'open', ?, ?, ?)`,
      [ticketId, student.id, sampleSubjects[randIdx], now, now, now]
    );
    run(
      `INSERT INTO support_messages (id, ticket_id, sender_id, is_support, message, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`,
      [uid(), ticketId, student.id, sampleMessages[randIdx], now]
    );
  });

  revalidatePath("/teacher/support");
  return { success: "Создано тестовое обращение", ticketId };
}
