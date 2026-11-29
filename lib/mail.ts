import nodemailer from "nodemailer";

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendMailOptions): Promise<{ success: boolean; error?: string; devCode?: string }> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || (user ? `EDVORA <${user}>` : "EDVORA <no-reply@edvora.ru>");
  const resendKey = process.env.RESEND_API_KEY;

  console.log(`[Mail] Attempting send to ${to}. Config: SMTP_HOST=${Boolean(host)}, SMTP_USER=${Boolean(user)}, SMTP_PASS=${Boolean(pass)}, RESEND=${Boolean(resendKey)}`);

  let smtpErrorMsg: string | undefined;

  // 1. Try SMTP if configured (Gmail, etc. - sends to ANY recipient without domain restriction)
  if ((host || user?.endsWith("@gmail.com")) && user && pass) {
    try {
      const isGmail = host?.includes("gmail") || user.endsWith("@gmail.com");
      const transporter = nodemailer.createTransport(
        isGmail
          ? {
              service: "gmail",
              auth: { user, pass },
              connectionTimeout: 6000,
              greetingTimeout: 6000,
              socketTimeout: 10000,
            }
          : {
              host,
              port,
              secure: port === 465 || process.env.SMTP_SECURE === "true",
              auth: { user, pass },
              connectionTimeout: 6000,
              greetingTimeout: 6000,
              socketTimeout: 10000,
            }
      );

      const info = await transporter.sendMail({
        from,
        to,
        subject,
        text: text || html.replace(/<[^>]+>/g, " "),
        html,
      });

      console.log(`[Mail] SMTP email sent successfully to ${to}. ID: ${info.messageId}`);
      return { success: true };
    } catch (smtpError) {
      console.error("[Mail] SMTP send failed, trying fallback:", smtpError);
      smtpErrorMsg = smtpError instanceof Error ? smtpError.message : "SMTP failure";
    }
  }

  // 2. Try Resend if configured
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "EDVORA <onboarding@resend.dev>",
          to: [to],
          subject,
          html,
          text,
        }),
      });
      if (response.ok) {
        console.log(`[Mail] Resend email sent successfully to ${to}`);
        return { success: true };
      }
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      console.error("[Mail] Resend error:", data);
      return { success: false, error: data.message || smtpErrorMsg || "Ошибка отправки через Resend" };
    } catch (err) {
      console.error("[Mail] Resend fetch failed:", err);
      return { success: false, error: err instanceof Error ? err.message : (smtpErrorMsg || "Сбой сети при отправке письма") };
    }
  }

  return { success: false, error: smtpErrorMsg || "Почтовый шлюз не настроен" };
}

export function buildResetCodeEmail(code: string, recipientEmail: string): { subject: string; html: string; text: string } {
  const subject = `Код подтверждения для сброса пароля: ${code} · EDVORA`;
  const text = `Здравствуйте!\n\nВы запросили сброс пароля на образовательной платформе EDVORA.\nВаш проверочный код: ${code}\n\nКод действителен в течение 15 минут.\nЕсли вы не запрашивали сброс пароля, просто проигнорируйте это письмо.\n\nКоманда EDVORA`;

  const html = `
    <!DOCTYPE html>
    <html lang="ru">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f7fc; margin: 0; padding: 24px; color: #29324a; }
        .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e5ecf6; box-shadow: 0 10px 30px rgba(35, 60, 115, 0.05); }
        .header { background: linear-gradient(135deg, #1e283f 0%, #0f1523 100%); padding: 32px 28px; text-align: center; }
        .logo { font-size: 24px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff; text-decoration: none; }
        .logo span { color: #55b7ff; }
        .content { padding: 36px 32px; }
        h1 { font-size: 20px; font-weight: 800; color: #1e253a; margin-top: 0; margin-bottom: 12px; }
        p { font-size: 14.5px; line-height: 1.6; color: #616e85; margin: 0 0 16px; }
        .code-box { background: #f0f7ff; border: 2px dashed #9bc9ff; border-radius: 14px; padding: 20px; text-align: center; margin: 28px 0; }
        .code { font-size: 36px; font-weight: 900; letter-spacing: 6px; color: #2f80ed; font-family: monospace; }
        .meta { font-size: 12px; color: #818ba3; margin-top: 8px; }
        .warning { font-size: 13px; color: #8c97ac; border-top: 1px solid #edf1f8; padding-top: 18px; margin-top: 24px; }
        .footer { background: #fbfcff; padding: 20px; text-align: center; font-size: 12px; color: #a1abc0; border-top: 1px solid #edf1f8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">EDVORA<span>.</span></div>
          <p style="color: #9bb2d9; font-size: 12px; margin: 6px 0 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 700;">Образовательная платформа</p>
        </div>
        <div class="content">
          <h1>Сброс пароля</h1>
          <p>Мы получили запрос на сброс пароля для аккаунта <strong>${recipientEmail}</strong>.</p>
          <p>Введите этот 6-значный код на странице восстановления:</p>
          
          <div class="code-box">
            <div class="code">${code}</div>
            <div class="meta">Действителен в течение 15 минут</div>
          </div>

          <div class="warning">
            Если вы не отправляли этот запрос, ваш аккаунт в безопасности — просто удалите это письмо, пароль останется прежним.
          </div>
        </div>
        <div class="footer">
          © ${new Date().getFullYear()} EDVORA · Защищённая система обучения
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, html, text };
}
