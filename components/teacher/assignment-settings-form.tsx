"use client";

import { useActionState, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { updateAssignmentAction, type ActionState } from "@/lib/actions/teacher";
import { cn, toDateInput } from "@/lib/utils";

function Toggle({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  const [value, setValue] = useState(defaultChecked);
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#edf1f8] bg-white px-3 py-2">
      <span className="text-[11px] font-semibold text-[#5d6982]">{label}</span>
      <input
        type="checkbox"
        name={name}
        checked={value}
        onChange={(event) => setValue(event.target.checked)}
        className="sr-only"
      />
      <span className={cn("relative h-[18px] w-[32px] shrink-0 rounded-full transition", value ? "bg-[#2f80ed]" : "bg-[#dce4f0]")}>
        <span className={cn("absolute top-[2px] h-3.5 w-3.5 rounded-full bg-white transition", value ? "left-[16px]" : "left-[2px]")} />
      </span>
    </label>
  );
}

export function AssignmentSettingsForm({
  assignment,
}: {
  assignment: {
    id: string;
    available_from: string | null;
    due_at: string | null;
    access_open: number;
    allow_retry: number;
    mandatory: number;
    allow_submission: number;
    allow_edit_after_review: number;
  };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateAssignmentAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="assignment_id" value={assignment.id} />
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className="label">Доступ с</label>
          <input
            type="datetime-local"
            name="available_from"
            defaultValue={toDateInput(assignment.available_from)}
            className="input h-9 text-[12px]"
          />
        </div>
        <div>
          <label className="label">Дедлайн</label>
          <input
            type="datetime-local"
            name="due_at"
            defaultValue={toDateInput(assignment.due_at)}
            className="input h-9 text-[12px]"
          />
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Toggle name="access_open" label="Доступ открыт" defaultChecked={Boolean(assignment.access_open)} />
        <Toggle name="allow_submission" label="Отправка ответа" defaultChecked={Boolean(assignment.allow_submission)} />
        <Toggle name="mandatory" label="Обязательное" defaultChecked={Boolean(assignment.mandatory)} />
        <Toggle name="allow_retry" label="Повторное прохождение" defaultChecked={Boolean(assignment.allow_retry)} />
        <Toggle name="allow_edit_after_review" label="Исправление после проверки" defaultChecked={Boolean(assignment.allow_edit_after_review)} />
      </div>
      <button type="submit" disabled={pending} className="btn btn-soft btn-sm">
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Сохранить настройки
      </button>
    </form>
  );
}
