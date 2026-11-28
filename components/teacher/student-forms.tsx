"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Mail,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import {
  addStudentByEmailAction,
  createStudentAction,
  inviteStudentAction,
  updateStudentAction,
  type ActionState,
} from "@/lib/actions/teacher";
import { Modal } from "@/components/ui/modal";
import { LEVELS } from "@/lib/types";
import { cn } from "@/lib/utils";

function ErrorBox({ message }: { message?: string }) {
  return message ? <div className="form-error">{message}</div> : null;
}

export function AddStudentPanel() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"create" | "invite" | "existing">("create");
  const [createState, createAction, createPending] = useActionState<ActionState, FormData>(
    createStudentAction,
    {},
  );
  const [inviteState, inviteAction, invitePending] = useActionState<ActionState, FormData>(
    inviteStudentAction,
    {},
  );
  const [existingState, existingAction, existingPending] = useActionState<ActionState, FormData>(
    addStudentByEmailAction,
    {},
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (createState.success || existingState.success) router.refresh();
  }, [createState.success, existingState.success, router]);

  async function copyInvite() {
    if (!inviteState.inviteLink) return;
    const url = `${window.location.origin}${inviteState.inviteLink}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <UserPlus size={15} /> Добавить ученика
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Добавить ученика"
        description="Создайте аккаунт, отправьте приглашение или добавьте уже зарегистрированного ученика."
        size="md"
      >
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-[#f4f7fc] p-1">
          {[
            { value: "create" as const, label: "Создать" },
            { value: "invite" as const, label: "Пригласить" },
            { value: "existing" as const, label: "По email" },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-[11.5px] font-semibold transition",
                tab === item.value ? "bg-white text-[#2f80ed] shadow-sm" : "text-[#7c879f]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "create" ? (
          <form action={createAction} className="space-y-3">
            <ErrorBox message={createState.error} />
            {createState.success ? <div className="form-success">{createState.success}</div> : null}
            <div>
              <label className="label">Имя и фамилия</label>
              <input name="name" required placeholder="Иван Петров" className="input" />
            </div>
            <div>
              <label className="label">Email</label>
              <input name="email" type="email" required placeholder="student@example.com" className="input" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Пароль</label>
                <input name="password" type="text" required minLength={8} defaultValue="Student123" className="input" />
                <p className="field-help">Передайте пароль ученику</p>
              </div>
              <div>
                <label className="label">Уровень</label>
                <select name="level" defaultValue="A1" className="select">
                  {LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>{level.value} — {level.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" disabled={createPending} className="btn btn-primary w-full">
              {createPending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              Создать ученика
            </button>
          </form>
        ) : tab === "invite" ? (
          <div className="space-y-3">
            <ErrorBox message={inviteState.error} />
            {inviteState.success ? <div className="form-success">{inviteState.success}</div> : null}
            {inviteState.inviteLink ? (
              <div className="rounded-xl border border-[#b8daff] bg-[#f0f7ff] p-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-[11.5px] font-bold text-[#1b4b8a]">Готовая ссылка-приглашение</p>
                  <span className="rounded-md bg-[#2f80ed]/10 px-2 py-0.5 text-[10px] font-bold text-[#2f80ed]">
                    7 дней
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    readOnly
                    value={`${typeof window !== "undefined" ? window.location.origin : ""}${inviteState.inviteLink}`}
                    className="input h-9 text-[11px] bg-white font-mono text-[#2f80ed]"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button type="button" onClick={() => copyInvite()} className="btn btn-primary btn-sm shrink-0">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Скопировано!" : "Копировать"}
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10.5px] text-[#6b7b99]">
                  <span>Отправьте эту ссылку ученику в Telegram, WhatsApp или почту</span>
                  <a
                    href={inviteState.inviteLink}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#2f80ed] hover:underline"
                  >
                    Проверить ссылку ↗
                  </a>
                </div>
              </div>
            ) : null}
            <form action={inviteAction} className="space-y-3">
              <div>
                <label className="label">Email ученика (необязательно)</label>
                <input name="email" type="email" placeholder="student@example.com" className="input" />
                <p className="field-help">Ссылка действует 7 дней. Ученик сможет зарегистрироваться по ней и автоматически привяжется к вам.</p>
              </div>
              <button type="submit" disabled={invitePending} className="btn btn-primary w-full">
                {invitePending ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
                Создать ссылку-приглашение
              </button>
            </form>
          </div>
        ) : (
          <form action={existingAction} className="space-y-3">
            <ErrorBox message={existingState.error} />
            {existingState.success ? <div className="form-success">{existingState.success}</div> : null}
            <div>
              <label className="label">Email зарегистрированного ученика</label>
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
                <input name="email" type="email" required placeholder="student@example.com" className="input h-[42px] pl-10" />
              </div>
              <p className="field-help">Если ученик уже зарегистрировался самостоятельно, добавьте его по email.</p>
            </div>
            <button type="submit" disabled={existingPending} className="btn btn-primary w-full">
              {existingPending ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
              Добавить в мои ученики
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}

export function StudentEditForm({
  student,
}: {
  student: { id: string; name: string; level: string };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateStudentAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="student_id" value={student.id} />
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
      <div>
        <label className="label">Имя и фамилия</label>
        <input name="name" defaultValue={student.name} required className="input" />
      </div>
      <div>
        <label className="label">Уровень</label>
        <select name="level" defaultValue={student.level} className="select">
          {LEVELS.map((level) => (
            <option key={level.value} value={level.value}>{level.value} — {level.label}</option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn btn-soft btn-sm">
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Сохранить
      </button>
    </form>
  );
}
