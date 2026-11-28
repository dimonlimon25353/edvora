"use client";

import { useActionState, useState } from "react";
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Phone,
  Sparkles,
  UserRound,
} from "lucide-react";
import type { AppUser } from "@/lib/types";
import { LEVELS } from "@/lib/types";
import {
  changePasswordAction,
  updateProfileAction,
  type AuthState,
} from "@/lib/actions/auth";
import { UploadField } from "@/components/ui/upload-field";

function StateBox({ state }: { state: AuthState }) {
  return (
    <>
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
    </>
  );
}

export function ProfileForm({
  user,
  specialization = "",
}: {
  user: AppUser;
  specialization?: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    updateProfileAction,
    {},
  );
  const [avatar, setAvatar] = useState(user.avatar_url);

  return (
    <form action={action} className="space-y-4">
      <StateBox state={state} />
      <input type="hidden" name="avatar_url" value={avatar} />

      <div>
        <span className="label">Фотография профиля</span>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt={user.name}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white"
              />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#eaf3ff] to-[#f7fbff] text-[#2f80ed]">
                <UserRound size={26} />
              </span>
            )}
            <div className="text-[11.5px] leading-5 text-[#929cb0]">
              <p className="font-semibold text-[#5d6982]">Ваше фото</p>
              <p>PNG, JPG или WEBP до 20 МБ</p>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <UploadField
              value={avatar}
              onChange={setAvatar}
              label="Загрузить фотографию"
              help="Квадратное изображение выглядит лучше всего"
              kind="image"
              compact
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="profile-name">
            Имя и фамилия
          </label>
          <input
            id="profile-name"
            name="name"
            required
            minLength={2}
            defaultValue={user.name}
            className="input"
            placeholder="Анна Смирнова"
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-phone">
            Телефон
          </label>
          <div className="relative">
            <Phone
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
            />
            <input
              id="profile-phone"
              name="phone"
              defaultValue={user.phone}
              className="input pl-10"
              placeholder="+7 999 000-00-00"
            />
          </div>
        </div>
      </div>

      {user.role === "student" ? (
        <div>
          <label className="label" htmlFor="profile-level">
            Текущий уровень английского
          </label>
          <div className="relative">
            <BookOpen
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
            />
            <select
              id="profile-level"
              name="level"
              defaultValue={user.level ?? "A1"}
              className="select pl-10"
            >
              {LEVELS.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.value} — {level.label}
                </option>
              ))}
            </select>
          </div>
          <p className="field-help">
            Уровень помогает учителю подбирать подходящие материалы.
          </p>
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="profile-specialization">
            Специализация
          </label>
          <input
            id="profile-specialization"
            name="specialization"
            defaultValue={specialization}
            className="input"
            placeholder="Например: General English, IELTS, Business English"
          />
        </div>
      )}

      <div>
        <label className="label" htmlFor="profile-bio">
          О себе
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          defaultValue={user.bio}
          rows={4}
          className="textarea"
          placeholder={
            user.role === "teacher"
              ? "Расскажите ученикам о своём опыте и подходе к занятиям."
              : "Расскажите о своих целях в изучении английского."
          }
        />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Check size={16} />
        )}
        {pending ? "Сохраняем..." : "Сохранить изменения"}
      </button>
    </form>
  );
}

function SecretInput({
  name,
  placeholder,
  autoComplete,
}: {
  name: string;
  placeholder: string;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <LockKeyhole
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]"
      />
      <input
        name={name}
        type={show ? "text" : "password"}
        required
        minLength={8}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="input pl-10 pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((value) => !value)}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#9aa4b8] transition hover:bg-[#f2f6fc] hover:text-[#5d6982]"
        aria-label={show ? "Скрыть пароль" : "Показать пароль"}
      >
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    changePasswordAction,
    {},
  );
  return (
    <form action={action} className="space-y-4">
      <StateBox state={state} />
      <div>
        <label className="label">Текущий пароль</label>
        <SecretInput
          name="current"
          placeholder="Введите текущий пароль"
          autoComplete="current-password"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Новый пароль</label>
          <SecretInput
            name="password"
            placeholder="Минимум 8 символов"
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="label">Повторите пароль</label>
          <SecretInput
            name="repeat"
            placeholder="Повторите новый пароль"
            autoComplete="new-password"
          />
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-[11px] leading-5 text-[#9aa4b8]">
        <Sparkles size={12} className="mt-0.5 shrink-0" />
        Пароль должен содержать не менее 8 символов, буквы и цифры. После смены
        пароля текущая сессия останется активной.
      </p>
      <button type="submit" disabled={pending} className="btn btn-secondary">
        {pending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <LockKeyhole size={16} />
        )}
        {pending ? "Обновляем..." : "Изменить пароль"}
      </button>
    </form>
  );
}
