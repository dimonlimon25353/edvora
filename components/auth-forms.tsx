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
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]"
      />
      <input
        name={name}
        type={show ? "text" : "password"}
        required
        minLength={8}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="input h-[46px] !pl-10 !pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((value) => !value)}
        className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#8d867b] transition hover:bg-[#f2ede4] hover:text-[#1a1917]"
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
      <h1 className="font-serif text-[30px] font-semibold tracking-[-0.02em] text-[#1a1917]">
        Вход в кабинет
      </h1>
      <p className="mt-1.5 text-[13.5px] leading-6 text-[#6e685f]">
        Введите данные аккаунта, чтобы продолжить обучение или преподавание.
      </p>

      <form action={action} className="mt-6 space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {resetSuccess ? (
          <div className="form-success">Пароль изменён. Войдите с новым паролем.</div>
        ) : null}
        <ErrorBox message={state.error} />
        <div>
          <label className="label" htmlFor="login-email">Email</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]" />
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="input h-[46px] !pl-10"
            />
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0" htmlFor="login-password">Пароль</label>
            <Link href="/forgot-password" className="text-[12px] font-semibold text-[#1b4332] hover:underline">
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
        <div className="h-px flex-1 bg-[#e5dfd3]" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9b9488]">или</span>
        <div className="h-px flex-1 bg-[#e5dfd3]" />
      </div>

      <p className="text-center text-[13.5px] text-[#6e685f]">
        Нет аккаунта?{" "}
        <Link href="/register" className="font-bold text-[#1b4332] hover:underline">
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
      <h1 className="font-serif text-[30px] font-semibold tracking-[-0.02em] text-[#1a1917]">
        Создать аккаунт
      </h1>
      <p className="mt-1.5 text-[13.5px] leading-6 text-[#6e685f]">
        Выберите роль и начните работу в Edvora.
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
                "flex items-start gap-2.5 rounded-xl border p-3 text-left transition",
                role === "student"
                  ? "border-[#1b4332] bg-[#e9f2ed] ring-1 ring-[#1b4332]"
                  : "border-[#e5dfd3] bg-[#faf7f2]/50 hover:border-[#cfc6b5]",
              )}
            >
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", role === "student" ? "bg-[#1b4332] text-white" : "bg-[#f2ede4] text-[#6e685f]")}>
                <GraduationCap size={17} />
              </span>
              <span>
                <span className="block text-[13px] font-bold text-[#1a1917]">Ученик</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-[#6e685f]">Уроки и задания</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRole("teacher")}
              className={cn(
                "flex items-start gap-2.5 rounded-xl border p-3 text-left transition",
                role === "teacher"
                  ? "border-[#1b4332] bg-[#e9f2ed] ring-1 ring-[#1b4332]"
                  : "border-[#e5dfd3] bg-[#faf7f2]/50 hover:border-[#cfc6b5]",
              )}
            >
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", role === "teacher" ? "bg-[#1b4332] text-white" : "bg-[#f2ede4] text-[#6e685f]")}>
                <Users size={17} />
              </span>
              <span>
                <span className="block text-[13px] font-bold text-[#1a1917]">Учитель</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-[#6e685f]">Карточки и классы</span>
              </span>
            </button>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-name">Имя и фамилия</label>
          <div className="relative">
            <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]" />
            <input
              id="reg-name"
              name="name"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Анна Смирнова"
              className="input h-[46px] !pl-10"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-email">Email</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]" />
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="input h-[46px] !pl-10"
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
        <p className="text-[11.5px] leading-5 text-[#7a7369]">
          Пароль должен содержать не менее 8 символов, буквы и цифры.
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

      <p className="mt-5 flex items-center justify-center gap-1.5 text-[11.5px] text-[#7a7369]">
        <ShieldCheck size={13} className="text-[#1b6b46]" /> Безопасная авторизация и защита данных
      </p>
      <p className="mt-4 text-center text-[13.5px] text-[#6e685f]">
        Уже есть аккаунт?{" "}
        <Link href="/login" className="font-bold text-[#1b4332] hover:underline">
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
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-[#e9f2ed] text-[#1b4332]">
        <Mail size={21} />
      </div>
      <h1 className="font-serif text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917]">
        Восстановление пароля
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#6e685f]">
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
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]" />
            <input
              id="forgot-email"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="input h-[46px] !pl-10"
            />
          </div>
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? <Loader2 size={17} className="animate-spin" /> : "Отправить проверочный код"}
        </button>
      </form>
      <p className="mt-5 text-center text-[13.5px] text-[#6e685f]">
        <Link href="/login" className="font-bold text-[#1b4332] hover:underline">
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
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-[#e9f2ed] text-[#1b4332]">
        <LockKeyhole size={21} />
      </div>
      <h1 className="font-serif text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917]">
        Новый пароль
      </h1>
      <p className="mt-2 text-[13.5px] leading-6 text-[#6e685f]">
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
                <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d867b]" />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  defaultValue={initialEmail}
                  placeholder="you@example.com"
                  className="input h-[46px] !pl-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor="reset-code">6-значный код из письма</label>
                <span className="text-[11px] text-[#6e685f]">действует 15 мин</span>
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#6e685f]">
        <Link href="/forgot-password" className="hover:text-[#1b4332] hover:underline">
          Отправить код повторно
        </Link>
        <Link href="/login" className="font-bold text-[#1b4332] hover:underline">
          Вернуться ко входу
        </Link>
      </div>
    </div>
  );
}
