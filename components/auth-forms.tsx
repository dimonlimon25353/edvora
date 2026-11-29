"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resetPasswordAction,
  type AuthState,
} from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

function PasswordInput({
  name,
  placeholder = "Введите пароль",
  autoComplete,
}: {
  name: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <LockKeyhole
        size={17}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
      />
      <input
        name={name}
        type={show ? "text" : "password"}
        required
        minLength={8}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="input h-[46px] pl-10 pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((value) => !value)}
        className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#9aa4b8] transition hover:bg-[#f2f6fc] hover:text-[#5d6982]"
        aria-label={show ? "Скрыть пароль" : "Показать пароль"}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return <div className="form-error">{message}</div>;
}

function SuccessBox({ message }: { message?: string }) {
  if (!message) return null;
  return <div className="form-success">{message}</div>;
}

export function LoginForm({
  resetSuccess,
  next,
}: {
  resetSuccess?: boolean;
  next?: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, {});
  return (
    <div>
      <h1 className="text-[30px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
        С возвращением!
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#818ba3]">
        Войдите в аккаунт, чтобы продолжить обучение.
      </p>

      <form action={action} className="mt-7 space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {resetSuccess ? (
          <div className="form-success">Пароль изменён. Войдите с новым паролем.</div>
        ) : null}
        <ErrorBox message={state.error} />
        <div>
          <label className="label" htmlFor="login-email">Email</label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="input h-[46px] pl-10"
            />
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0" htmlFor="login-password">Пароль</label>
            <Link href="/forgot-password" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Забыли пароль?
            </Link>
          </div>
          <PasswordInput name="password" autoComplete="current-password" />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? (
            <>
              <Loader2 size={17} className="animate-spin" /> Входим...
            </>
          ) : (
            <>
              Войти <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#edf1f8]" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#aeb6c6]">или</span>
        <div className="h-px flex-1 bg-[#edf1f8]" />
      </div>

      <p className="text-center text-[13px] text-[#818ba3]">
        Нет аккаунта?{" "}
        <Link href="/register" className="font-bold text-[#2f80ed] hover:underline">
          Зарегистрироваться
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({ initialRole = "student" }: { initialRole?: "teacher" | "student" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, {});
  const [role, setRole] = useState<"teacher" | "student">(initialRole);

  return (
    <div>
      <h1 className="text-[30px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
        Создать аккаунт
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#818ba3]">
        Выберите роль и начните работу в EDVORA.
      </p>

      <form action={action} className="mt-6 space-y-4">
        <ErrorBox message={state.error} />
        <input type="hidden" name="role" value={role} />
        <div>
          <span className="label">Я регистрируюсь как</span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={cn(
                "flex items-start gap-2.5 rounded-[14px] border p-3 text-left transition",
                role === "student"
                  ? "border-[#9bc9ff] bg-[#f2f8ff] shadow-[0_0_0_3px_rgba(47,128,237,0.07)]"
                  : "border-[#e8edf6] bg-white hover:border-[#cfdcf0]",
              )}
            >
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", role === "student" ? "bg-[#2f80ed] text-white" : "bg-[#f0f4fb] text-[#7c879f]")}>
                <GraduationCap size={17} />
              </span>
              <span>
                <span className="block text-[12.5px] font-bold text-[#29324a]">Ученик</span>
                <span className="mt-0.5 block text-[10.5px] leading-4 text-[#929cb0]">Уроки и задания</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRole("teacher")}
              className={cn(
                "flex items-start gap-2.5 rounded-[14px] border p-3 text-left transition",
                role === "teacher"
                  ? "border-[#9bc9ff] bg-[#f2f8ff] shadow-[0_0_0_3px_rgba(47,128,237,0.07)]"
                  : "border-[#e8edf6] bg-white hover:border-[#cfdcf0]",
              )}
            >
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", role === "teacher" ? "bg-[#2f80ed] text-white" : "bg-[#f0f4fb] text-[#7c879f]")}>
                <Users size={17} />
              </span>
              <span>
                <span className="block text-[12.5px] font-bold text-[#29324a]">Учитель</span>
                <span className="mt-0.5 block text-[10.5px] leading-4 text-[#929cb0]">Карточки и ученики</span>
              </span>
            </button>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-name">Имя и фамилия</label>
          <div className="relative">
            <User size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input
              id="reg-name"
              name="name"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Анна Смирнова"
              className="input h-[46px] pl-10"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-email">Email</label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="input h-[46px] pl-10"
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="reg-password">Пароль</label>
            <PasswordInput name="password" placeholder="Минимум 8 символов" autoComplete="new-password" />
          </div>
          <div>
            <label className="label" htmlFor="reg-repeat">Повтор пароля</label>
            <PasswordInput name="repeat" placeholder="Повторите пароль" autoComplete="new-password" />
          </div>
        </div>
        <p className="text-[11px] leading-5 text-[#9aa4b8]">
          Пароль должен содержать не менее 8 символов, буквы и цифры. Пароли хранятся
          в виде безопасного хеша.
        </p>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? (
            <>
              <Loader2 size={17} className="animate-spin" /> Создаём аккаунт...
            </>
          ) : (
            <>
              Создать аккаунт <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#9aa4b8]">
        <ShieldCheck size={13} /> Безопасная авторизация и защита данных
      </p>
      <p className="mt-5 text-center text-[13px] text-[#818ba3]">
        Уже есть аккаунт?{" "}
        <Link href="/login" className="font-bold text-[#2f80ed] hover:underline">
          Войти
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    requestPasswordResetAction,
    {},
  );
  return (
    <div>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
        <Mail size={23} />
      </div>
      <h1 className="text-[28px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
        Восстановление пароля
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#818ba3]">
        Укажите ваш email — мы отправим 6-значный проверочный код для смены пароля.
      </p>
      <form action={action} className="mt-6 space-y-4">
        <ErrorBox message={state.error} />
        <SuccessBox message={state.success} />
        {state.resetLink ? (
          <Link href={state.resetLink} className="btn btn-primary w-full">
            Ввести код подтверждения <ArrowRight size={16} />
          </Link>
        ) : null}
        <div>
          <label className="label" htmlFor="forgot-email">Email аккаунта</label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input
              id="forgot-email"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="input h-[46px] pl-10"
            />
          </div>
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? <Loader2 size={17} className="animate-spin" /> : "Отправить проверочный код"}
        </button>
      </form>
      <p className="mt-5 text-center text-[13px] text-[#818ba3]">
        <Link href="/login" className="font-bold text-[#2f80ed] hover:underline">
          Вернуться ко входу
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm({
  token = "",
  initialEmail = "",
  initialCode = "",
  sig = "",
  exp = "",
}: {
  token?: string;
  initialEmail?: string;
  initialCode?: string;
  sig?: string;
  exp?: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    resetPasswordAction,
    {},
  );
  return (
    <div>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
        <LockKeyhole size={23} />
      </div>
      <h1 className="text-[28px] font-extrabold tracking-[-0.04em] text-[#1e253a]">
        Новый пароль
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#818ba3]">
        Введите код подтверждения из письма и задайте новый пароль.
      </p>
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="sig" value={sig} />
        <input type="hidden" name="exp" value={exp} />
        <ErrorBox message={state.error} />
        <SuccessBox message={state.success} />
        {state.success ? (
          <Link href={state.resetLink || "/login?reset=1"} className="btn btn-primary w-full">
            {state.resetLink ? "Перейти в личный кабинет" : "Войти с новым паролем"} <ArrowRight size={16} />
          </Link>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="reset-email">Ваш Email</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  defaultValue={initialEmail}
                  placeholder="you@example.com"
                  className="input h-[46px] pl-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor="reset-code">6-значный код из письма</label>
                <span className="text-[11px] text-[#818ba3]">действует 15 мин</span>
              </div>
              <input
                id="reset-code"
                name="code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                defaultValue={initialCode}
                placeholder="839201"
                className="input h-[48px] text-center font-mono text-[20px] font-bold tracking-[6px]"
                required={!token}
              />
            </div>

            <div>
              <label className="label">Новый пароль</label>
              <PasswordInput name="password" placeholder="Минимум 8 символов" autoComplete="new-password" />
            </div>
            <div>
              <label className="label">Повторите новый пароль</label>
              <PasswordInput name="repeat" placeholder="Повторите пароль" autoComplete="new-password" />
            </div>
            <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
              {pending ? <Loader2 size={17} className="animate-spin" /> : "Сменить пароль"}
            </button>
          </>
        )}
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#818ba3]">
        <Link href="/forgot-password" className="hover:text-[#2f80ed] hover:underline">
          Отправить код повторно
        </Link>
        <Link href="/login" className="font-bold text-[#2f80ed] hover:underline">
          Вернуться ко входу
        </Link>
      </div>
    </div>
  );
}
