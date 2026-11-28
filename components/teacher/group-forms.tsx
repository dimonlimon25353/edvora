"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, UserPlus, UsersRound } from "lucide-react";
import {
  addGroupMemberAction,
  createGroupAction,
  updateGroupAction,
  type ActionState,
} from "@/lib/actions/teacher";
import { Modal } from "@/components/ui/modal";
import { LEVELS } from "@/lib/types";

function Feedback({ state }: { state: ActionState }) {
  return (
    <>
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
    </>
  );
}

export function CreateGroupButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(createGroupAction, {});
  useEffect(() => {
    if (state.success) {
      router.refresh();
      setOpen(false);
    }
  }, [state.success, router]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <Plus size={15} /> Создать группу
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Новая группа" description="Группы помогают назначать карточки сразу нескольким ученикам." size="sm">
        <form action={action} className="space-y-3">
          <Feedback state={state} />
          <div>
            <label className="label">Название</label>
            <input name="name" required placeholder="Например: B1 Intermediate" className="input" />
          </div>
          <div>
            <label className="label">Уровень</label>
            <select name="level" defaultValue="A1" className="select">
              {LEVELS.map((level) => (
                <option key={level.value} value={level.value}>{level.value} — {level.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Описание</label>
            <textarea name="description" className="textarea min-h-[70px]" placeholder="Необязательно" />
          </div>
          <button type="submit" disabled={pending} className="btn btn-primary w-full">
            {pending ? <Loader2 size={16} className="animate-spin" /> : <UsersRound size={16} />}
            Создать группу
          </button>
        </form>
      </Modal>
    </>
  );
}

export function GroupSettingsForm({
  group,
}: {
  group: { id: string; name: string; level: string; description: string };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateGroupAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="group_id" value={group.id} />
      <Feedback state={state} />
      <div>
        <label className="label">Название группы</label>
        <input name="name" defaultValue={group.name} required className="input" />
      </div>
      <div>
        <label className="label">Уровень</label>
        <select name="level" defaultValue={group.level} className="select">
          {LEVELS.map((level) => (
            <option key={level.value} value={level.value}>{level.value} — {level.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Описание</label>
        <textarea name="description" defaultValue={group.description} className="textarea min-h-[70px]" />
      </div>
      <button type="submit" disabled={pending} className="btn btn-soft btn-sm">
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Сохранить
      </button>
    </form>
  );
}

export function AddGroupMemberForm({
  groupId,
  students,
}: {
  groupId: string;
  students: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionState, FormData>(addGroupMemberAction, {});
  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  if (students.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#dce5f2] p-3 text-center text-[11px] text-[#a2abbd]">
        Все ученики уже в группе или у вас пока нет учеников.
      </div>
    );
  }

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="group_id" value={groupId} />
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
      <div className="flex gap-2">
        <select name="student_id" required className="select h-[38px] flex-1 text-[12px]">
          <option value="">Выберите ученика...</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.name} · {student.email}</option>
          ))}
        </select>
        <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
          {pending ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
          Добавить
        </button>
      </div>
    </form>
  );
}
