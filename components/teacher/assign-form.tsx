"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  Send,
  User,
  Users,
  UsersRound,
} from "lucide-react";
import { assignCardAction, type ActionState } from "@/lib/actions/teacher";
import { toDateInput, cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

export interface AssignStudent {
  id: string;
  name: string;
  email: string;
  avatar_url: string;
  level: string;
}

export interface AssignGroup {
  id: string;
  name: string;
  level: string;
  member_ids: string[];
}

function Toggle({
  name,
  label,
  description,
  defaultChecked = false,
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked?: boolean;
}) {
  const [value, setValue] = useState(defaultChecked);
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-[#edf1f8] bg-white p-3.5 transition hover:border-[#d7e5f8]">
      <span>
        <span className="block text-[12.5px] font-bold text-[#3a455f]">{label}</span>
        <span className="mt-0.5 block text-[10.5px] leading-4 text-[#929cb0]">{description}</span>
      </span>
      <input
        type="checkbox"
        name={name}
        checked={value}
        onChange={(event) => setValue(event.target.checked)}
        className="peer sr-only"
      />
      <span
        className={cn(
          "relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full transition",
          value ? "bg-[#2f80ed]" : "bg-[#dce4f0]",
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition",
            value ? "left-[19px]" : "left-[3px]",
          )}
        />
      </span>
    </label>
  );
}

export function AssignForm({
  cardId,
  cardTitle,
  cardLevel,
  students,
  groups,
}: {
  cardId: string;
  cardTitle: string;
  cardLevel: string;
  students: AssignStudent[];
  groups: AssignGroup[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(assignCardAction, {});
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const now = new Date();
  const week = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const [availableFrom, setAvailableFrom] = useState(toDateInput(now.toISOString()));
  const [dueAt, setDueAt] = useState(toDateInput(week.toISOString()));

  const groupMemberIds = useMemo(() => {
    const group = groups.find((item) => item.id === selectedGroup);
    return group?.member_ids ?? [];
  }, [groups, selectedGroup]);

  const recipients = useMemo(
    () => Array.from(new Set([...selected, ...groupMemberIds])),
    [selected, groupMemberIds],
  );

  function toggleStudent(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    <form action={action} className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <input type="hidden" name="card_id" value={cardId} />
      <input type="hidden" name="group_id" value={selectedGroup} />
      {selected.map((studentId) => (
        <input key={studentId} type="hidden" name="student_ids" value={studentId} />
      ))}
      {state.error ? <div className="form-error xl:col-span-2">{state.error}</div> : null}

      <div className="space-y-4">
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf3ff] text-[#2f80ed]">
              <Users size={17} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#29324a]">Кому назначить</h2>
              <p className="text-[11px] text-[#929cb0]">Выберите учеников или целую группу</p>
            </div>
          </div>

          {groups.length > 0 ? (
            <div className="mt-4">
              <p className="label">Группа</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedGroup("")}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    !selectedGroup
                      ? "border-[#9bc9ff] bg-[#f2f8ff]"
                      : "border-[#e8edf6] bg-white hover:border-[#cfdcf0]",
                  )}
                >
                  <span className="flex items-center gap-2 text-[12px] font-bold text-[#3a455f]">
                    <User size={14} /> Только выбранные ученики
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-[#929cb0]">Без группы</span>
                </button>
                {groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSelectedGroup(group.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition",
                      selectedGroup === group.id
                        ? "border-[#9bc9ff] bg-[#f2f8ff]"
                        : "border-[#e8edf6] bg-white hover:border-[#cfdcf0]",
                    )}
                  >
                    <span className="flex items-center gap-2 text-[12px] font-bold text-[#3a455f]">
                      <UsersRound size={14} /> {group.name}
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-[#929cb0]">
                      {group.level} · {group.member_ids.length} учеников
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="label mb-0">Ученики</p>
              <button
                type="button"
                onClick={() =>
                  setSelected(
                    selected.length === students.length ? [] : students.map((item) => item.id),
                  )
                }
                className="text-[11px] font-semibold text-[#2f80ed] hover:underline"
              >
                {selected.length === students.length ? "Снять все" : "Выбрать всех"}
              </button>
            </div>
            <div className="max-h-[330px] space-y-1.5 overflow-y-auto pr-1">
              {students.map((student) => {
                const checked = selected.includes(student.id);
                const inGroup = groupMemberIds.includes(student.id);
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => toggleStudent(student.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition",
                      checked || inGroup
                        ? "border-[#cfe2fb] bg-[#f7fbff]"
                        : "border-[#edf1f8] bg-white hover:border-[#d7e5f8]",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-5 w-5 shrink-0 place-items-center rounded-md border",
                        checked || inGroup
                          ? "border-[#2f80ed] bg-[#2f80ed] text-white"
                          : "border-[#d6deec] text-transparent",
                      )}
                    >
                      <Check size={12} />
                    </span>
                    <Avatar name={student.name} src={student.avatar_url} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold text-[#3a455f]">
                        {student.name}
                      </span>
                      <span className="block truncate text-[10px] text-[#9aa4b8]">
                        {student.email}
                      </span>
                    </span>
                    {inGroup ? <span className="badge badge-blue shrink-0">в группе</span> : null}
                    <span className="badge badge-gray shrink-0">{student.level}</span>
                  </button>
                );
              })}
            </div>
            {students.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dce5f2] p-5 text-center">
                <p className="text-[12px] text-[#818ba3]">У вас пока нет учеников.</p>
                <Link href="/teacher/students" className="btn btn-soft btn-sm mt-3">
                  Добавить учеников
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f8f1] text-[#159b6c]">
              <CalendarDays size={17} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#29324a]">Сроки и доступ</h2>
              <p className="text-[11px] text-[#929cb0]">Когда ученики смогут открыть карточку</p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Дата выдачи</label>
              <input
                type="datetime-local"
                name="available_from"
                value={availableFrom}
                onChange={(event) => setAvailableFrom(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label">Дедлайн</label>
              <input
                type="datetime-local"
                name="due_at"
                value={dueAt}
                onChange={(event) => setDueAt(event.target.value)}
                className="input"
              />
            </div>
          </div>
          <div className="mt-3 space-y-2">
            <Toggle name="access_open" label="Доступ открыт" description="Ученики могут открыть карточку сразу после выдачи" defaultChecked />
            <Toggle name="allow_submission" label="Разрешить отправку ответа" description="Ученик сможет отправить работу учителю" defaultChecked />
            <Toggle name="mandatory" label="Обязательное задание" description="Отображается как обязательное в кабинете ученика" defaultChecked />
            <Toggle name="allow_retry" label="Разрешить повторное прохождение" description="После проверки ученик сможет пройти карточку снова" />
            <Toggle name="allow_edit_after_review" label="Исправление после проверки" description="Ученик сможет отредактировать работу после оценки" />
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card p-5">
          <h3 className="text-[13.5px] font-bold text-[#29324a]">Итог выдачи</h3>
          <div className="mt-3 rounded-xl bg-[#f7faff] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aa4b8]">Карточка</p>
            <p className="mt-1 line-clamp-2 text-[12.5px] font-bold text-[#3a455f]">{cardTitle}</p>
            <span className="badge badge-blue mt-2">{cardLevel}</span>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#edf1f8] px-3.5 py-3">
            <span className="flex items-center gap-2 text-[12px] font-semibold text-[#5d6982]">
              <Users size={15} /> Получатели
            </span>
            <span className="text-[15px] font-extrabold text-[#2f80ed]">{recipients.length}</span>
          </div>
          {selectedGroup ? (
            <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[#8b96ac]">
              <UsersRound size={12} /> Группа: {groups.find((item) => item.id === selectedGroup)?.name}
            </p>
          ) : null}
          {dueAt ? (
            <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[#8b96ac]">
              <Clock size={12} /> Дедлайн: {new Date(dueAt).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </p>
          ) : null}
          {recipients.length === 0 ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#fff9ef] p-2.5 text-[10.5px] leading-4 text-[#946519]">
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              Выберите хотя бы одного ученика или группу.
            </div>
          ) : null}
          <button
            type="submit"
            disabled={pending || recipients.length === 0}
            className="btn btn-primary mt-4 w-full"
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Назначаем...
              </>
            ) : (
              <>
                <Send size={16} /> Назначить карточку
              </>
            )}
          </button>
          <Link href={`/teacher/cards/${cardId}`} className="btn btn-ghost btn-sm mt-2 w-full">
            Отмена
          </Link>
        </div>
        <div className="rounded-2xl border border-[#dceafa] bg-[#f6faff] p-4">
          <p className="text-[11.5px] font-bold text-[#2e5f9e]">Что увидит ученик?</p>
          <p className="mt-1 text-[10.5px] leading-5 text-[#6d86a6]">
            Карточка появится в его кабинете с названием, уровнем, дедлайном и
            статусом. До назначения ученик не имеет к ней доступа.
          </p>
        </div>
      </aside>
    </form>
  );
}
