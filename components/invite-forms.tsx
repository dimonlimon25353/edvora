"use client";

import { useActionState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import {
  acceptInviteAction,
  registerAction,
  type AuthState,
} from "@/lib/actions/auth";

function StateBox({ state }: { state: AuthState }) {
  return (
    <>
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
    </>
  );
}

export function InviteRegisterForm({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    registerAction,
    {},
  );
  return (
    <form action={action} className="space-y-3.5">
      <input type="hidden" name="invite" value={token} />
      <input type="hidden" name="role" value="student" />
      <StateBox state={state} />
      <div>
        <label className="label" htmlFor="invite-name">
          Имя и фамилия
        </label>
        <div className="relative">
          <UserRound
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
          />
          <input
            id="invite-name"
            name="name"
            required
            minLength={2}
            autoComplete="name"
            placeholder="Анна Смирнова"
            className="input pl-10"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="invite-email">
          Email
        </label>
        <div className="relative">
          <Mail
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
          />
          <input
            id="invite-email"
            name="email"
            type="email"
            required
            defaultValue={email}
            autoComplete="email"
            placeholder="you@example.com"
            className="input pl-10"
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="invite-password">
            Пароль
          </label>
          <div className="relative">
            <LockKeyhole
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
            />
            <input
              id="invite-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Минимум 8 символов"
              className="input pl-10"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="invite-repeat">
            Повторите пароль
          </label>
          <div className="relative">
            <LockKeyhole
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
            />
            <input
              id="invite-repeat"
              name="repeat"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Повторите пароль"
              className="input pl-10"
            />
          </div>
        </div>
      </div>
      <p className="text-[10.5px] leading-5 text-[#9aa4b8]">
        Пароль должен содержать буквы и цифры. Аккаунт создаётся один раз и
        автоматически привязывается к учителю.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary btn-lg w-full"
      >
        {pending ? (
          <>
            <Loader2 size={17} className="animate-spin" /> Создаём аккаунт...
          </>
        ) : (
          <>
            Принять приглашение <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}

export function InviteAcceptForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    acceptInviteAction,
    {},
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <StateBox state={state} />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary btn-lg w-full"
      >
        {pending ? (
          <>
            <Loader2 size={17} className="animate-spin" /> Принимаем...
          </>
        ) : (
          <>
            <CheckCircle2 size={17} /> Принять приглашение
          </>
        )}
      </button>
    </form>
  );
}
