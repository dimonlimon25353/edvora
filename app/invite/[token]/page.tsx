import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Layers3,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { getCurrentUser, hashToken } from "@/lib/auth";
import { get } from "@/lib/db";
import { logoutAction } from "@/lib/actions/auth";
import { formatDate } from "@/lib/utils";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { Avatar } from "@/components/ui/avatar";
import { InviteAcceptForm, InviteRegisterForm } from "@/components/invite-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Приглашение" };

interface InviteRow {
  id: string;
  teacher_id: string;
  email: string;
  expires_at: string;
  used: number;
  teacher_name: string;
  teacher_email: string;
  teacher_avatar: string;
  specialization: string;
}

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const cleanToken = decodeURIComponent(token).trim();
  const user = await getCurrentUser();
  const invite = get<InviteRow>(
    `SELECT i.id, i.teacher_id, i.email, i.expires_at, i.used,
            u.name AS teacher_name, u.email AS teacher_email,
            COALESCE(p.avatar_url, '') AS teacher_avatar,
            COALESCE(t.specialization, '') AS specialization
       FROM invites i
       JOIN users u ON u.id = i.teacher_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN teachers t ON t.user_id = i.teacher_id
      WHERE i.token_hash = ?`,
    [hashToken(cleanToken)],
  );

  const alreadyConnected =
    user && invite
      ? Boolean(
          get(
            "SELECT student_id FROM teacher_students WHERE teacher_id = ? AND student_id = ?",
            [invite.teacher_id, user.id],
          ),
        )
      : false;

  const valid =
    invite && (!invite.used || !invite.email || alreadyConnected) && new Date(invite.expires_at).getTime() > Date.now();

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader user={user} />
      <main className="relative overflow-hidden bg-gradient-to-b from-[#f3f9ff] via-[#fbfdff] to-white">
        <div className="pointer-events-none absolute left-1/2 top-[-220px] h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-[#dceeff] blur-[100px]" />
        <div className="pointer-events-none absolute -right-24 top-40 h-72 w-72 rounded-full bg-[#e9e4ff] blur-[90px]" />

        <div className="relative mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6 lg:py-20">
          {!valid ? (
            <div className="mx-auto max-w-[620px] overflow-hidden rounded-[28px] border border-[#e6edf8] bg-white shadow-[0_28px_80px_rgba(38,65,110,0.12)]">
              <div className="bg-gradient-to-br from-[#fff5f6] to-[#fffbfb] p-8 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-[#e04c5c] shadow-sm">
                  <XCircle size={28} />
                </span>
                <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
                  Приглашение недоступно
                </h1>
                <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-[#818ba3]">
                  Ссылка уже использована или истекла. Попросите учителя создать
                  новую ссылку-приглашение — это займёт пару секунд.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Link href="/" className="btn btn-secondary">
                    На главную
                  </Link>
                  <Link href="/login" className="btn btn-primary">
                    Войти в аккаунт <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid overflow-hidden rounded-[30px] border border-[#e4ecf8] bg-white shadow-[0_30px_90px_rgba(38,65,110,0.14)] lg:grid-cols-[0.9fr_1.1fr]">
              <aside className="relative overflow-hidden bg-gradient-to-br from-[#2f80ed] via-[#2d7be5] to-[#1e5fc4] p-7 text-white sm:p-9">
                <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#66c3ff]/20 blur-3xl" />
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] backdrop-blur">
                    <Sparkles size={12} /> Персональное приглашение
                  </span>
                  <h1 className="mt-5 text-[30px] font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-[36px]">
                    Вас приглашают
                    <span className="block text-[#b8e2ff]">учиться английскому</span>
                  </h1>
                  <p className="mt-3 text-[12.5px] leading-6 text-white/75">
                    Примите приглашение — и учитель автоматически появится в
                    вашем кабинете. Никаких кодов и ручной привязки.
                  </p>

                  <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={invite.teacher_name}
                        src={invite.teacher_avatar}
                        size={48}
                        className="ring-white/30"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold">
                          {invite.teacher_name}
                        </p>
                        <p className="truncate text-[10.5px] text-white/65">
                          {invite.specialization || "Преподаватель английского"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-white/15 pt-3 text-[10.5px] text-white/70">
                      <ShieldCheck size={13} />
                      Приглашение действует до {formatDate(invite.expires_at)}
                    </div>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    {[
                      { icon: Layers3, text: "Интерактивные уроки и карточки" },
                      { icon: CheckCircle2, text: "Домашние задания с автопроверкой" },
                      { icon: Users, text: "Группы, дедлайны и обратная связь" },
                      { icon: GraduationCap, text: "Прогресс от A1 до C2" },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.text}
                          className="flex items-center gap-2.5 text-[11.5px] font-medium text-white/85"
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/12">
                            <Icon size={13} />
                          </span>
                          {item.text}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </aside>

              <div className="p-7 sm:p-9">
                {user?.role === "teacher" ? (
                  <div>
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff5e6] text-[#d88a1c]">
                      <UserPlus size={23} />
                    </span>
                    <h2 className="mt-4 text-[24px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
                      Вы вошли как учитель
                    </h2>
                    <p className="mt-2 text-[13px] leading-6 text-[#818ba3]">
                      Приглашение предназначено для ученика. Чтобы принять его,
                      войдите в аккаунт ученика или создайте новый — либо
                      вернитесь в кабинет учителя.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link href="/teacher" className="btn btn-primary">
                        В кабинет учителя <ArrowRight size={15} />
                      </Link>
                      <form action={logoutAction}>
                        <button type="submit" className="btn btn-secondary">
                          <LogIn size={15} /> Сменить аккаунт
                        </button>
                      </form>
                    </div>
                  </div>
                ) : user ? (
                  alreadyConnected ? (
                    <div>
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f8f1] text-[#159b6c]">
                        <CheckCircle2 size={24} />
                      </span>
                      <h2 className="mt-4 text-[24px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
                        Вы уже учитесь у {invite.teacher_name}!
                      </h2>
                      <p className="mt-2 text-[13px] leading-6 text-[#818ba3]">
                        Вы вошли как <b className="text-[#3a455f]">{user.name}</b> ({user.email}). Вы уже добавлены в список учеников этого преподавателя.
                      </p>
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <Link href="/student" className="btn btn-primary btn-lg">
                          В кабинет ученика <ArrowRight size={16} />
                        </Link>
                        <Link href="/student/lessons" className="btn btn-secondary btn-lg">
                          Мои уроки
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
                        <CheckCircle2 size={24} />
                      </span>
                      <h2 className="mt-4 text-[24px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
                        Принять приглашение
                      </h2>
                      <p className="mt-2 text-[13px] leading-6 text-[#818ba3]">
                        Вы вошли как <b className="text-[#3a455f]">{user.name}</b>{" "}
                        ({user.email}). После принятия учитель{" "}
                        <b className="text-[#3a455f]">{invite.teacher_name}</b>{" "}
                        появится в вашем кабинете и сможет назначать задания.
                      </p>
                      {invite.email && invite.email !== user.email.toLowerCase() ? (
                        <div className="mt-4 rounded-xl border border-[#ffe0b8] bg-[#fffaf0] p-3 text-[11.5px] leading-5 text-[#946519]">
                          Это приглашение создано для{" "}
                          <b>{invite.email}</b>. Войдите в аккаунт с этим email или
                          попросите учителя создать приглашение без указания почты.
                        </div>
                      ) : null}
                      <div className="mt-5">
                        <InviteAcceptForm token={cleanToken} />
                      </div>
                      <form action={logoutAction} className="mt-3 text-center">
                        <button
                          type="submit"
                          className="text-[11.5px] font-semibold text-[#8b96ac] hover:text-[#2f80ed]"
                        >
                          Войти под другим аккаунтом
                        </button>
                      </form>
                    </div>
                  )
                ) : (
                  <div>
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
                      <UserPlus size={23} />
                    </span>
                    <h2 className="mt-4 text-[24px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
                      Создайте аккаунт ученика
                    </h2>
                    <p className="mt-2 text-[13px] leading-6 text-[#818ba3]">
                      Заполните данные — аккаунт сразу привяжется к учителю{" "}
                      <b className="text-[#3a455f]">{invite.teacher_name}</b>.
                    </p>
                    <div className="mt-5">
                      <InviteRegisterForm token={token} email={invite.email} />
                    </div>
                    <div className="my-5 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#edf1f8]" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#aeb6c6]">
                        или
                      </span>
                      <div className="h-px flex-1 bg-[#edf1f8]" />
                    </div>
                    <Link
                      href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
                      className="btn btn-secondary w-full"
                    >
                      <LogIn size={16} /> У меня уже есть аккаунт
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
