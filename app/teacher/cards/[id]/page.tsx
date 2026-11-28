import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Eye,
  Layers3,
  Lock,
  Pencil,
  Plus,
  Send,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { getCardWithContent } from "@/lib/queries";
import {
  cancelAssignmentAction,
  deleteCardAction,
  duplicateCardAction,
  toggleCardStatusAction,
} from "@/lib/actions/teacher";
import { cardTypeLabel, exerciseTypeLabel } from "@/lib/types";
import { formatDate, formatDateTime, plural } from "@/lib/utils";
import { LevelBadge, CardCover, CardTypeIcon } from "@/components/card-visuals";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { AssignmentSettingsForm } from "@/components/teacher/assignment-settings-form";
import { SubmitButton } from "@/components/ui/submit-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Карточка" };

interface AssignmentRow {
  id: string;
  created_at: string;
  available_from: string | null;
  due_at: string | null;
  access_open: number;
  allow_retry: number;
  mandatory: number;
  allow_submission: number;
  allow_edit_after_review: number;
  group_name: string | null;
  ast_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  ast_status: string;
  progress: number;
  score: number | null;
  submission_id: string | null;
  submission_status: string | null;
}

export default async function CardDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ assigned?: string; cancelled?: string }>;
}) {
  const user = await requireTeacher();
  const { id } = await params;
  const query = await searchParams;
  const card = getCardWithContent(id, user.id);
  if (!card) notFound();

  const exerciseCount = card.sections.reduce((sum, section) => sum + section.exercises.length, 0);
  const rows = all<AssignmentRow>(
    `SELECT a.id, a.created_at, a.available_from, a.due_at, a.access_open, a.allow_retry,
            a.mandatory, a.allow_submission, a.allow_edit_after_review,
            g.name AS group_name,
            ast.id AS ast_id, ast.student_id, ast.status AS ast_status, ast.progress, ast.score,
            u.name AS student_name, u.email AS student_email,
            sub.id AS submission_id, sub.status AS submission_status
       FROM assignments a
       LEFT JOIN groups g ON g.id = a.group_id
       JOIN assignment_students ast ON ast.assignment_id = a.id
       JOIN users u ON u.id = ast.student_id
       LEFT JOIN submissions sub ON sub.assignment_student_id = ast.id
      WHERE a.card_id = ?
      ORDER BY a.created_at DESC, u.name COLLATE NOCASE`,
    [card.id],
  );

  const assignments = new Map<
    string,
    {
      meta: AssignmentRow;
      recipients: AssignmentRow[];
    }
  >();
  for (const row of rows) {
    const current = assignments.get(row.id);
    if (current) current.recipients.push(row);
    else assignments.set(row.id, { meta: row, recipients: [row] });
  }

  const assignedStudents = new Set(rows.map((row) => row.student_id)).size;
  const pending = rows.filter((row) =>
    ["submitted", "checking"].includes(row.submission_status ?? ""),
  ).length;
  const completed = rows.filter((row) => row.ast_status === "completed").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/teacher/cards" className="btn btn-secondary btn-icon" aria-label="Назад">
          <ArrowLeft size={17} />
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/teacher/cards/${card.id}/preview`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <Eye size={15} /> Предпросмотр
          </Link>
          <Link href={`/teacher/cards/${card.id}/edit`} className="btn btn-secondary btn-sm">
            <Pencil size={15} /> Редактировать
          </Link>
          <Link href={`/teacher/cards/${card.id}/assign`} className="btn btn-primary btn-sm">
            <Send size={15} /> Назначить
          </Link>
        </div>
      </div>

      {query.assigned === "1" ? <div className="form-success">Карточка назначена ученикам</div> : null}
      {query.cancelled === "1" ? <div className="form-success">Выдача отменена</div> : null}

      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-[220px_1fr]">
          <CardCover cover={card.cover_url} type={card.type} level={card.level} className="min-h-[190px]" iconSize={34} />
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-gray">
                <CardTypeIcon type={card.type} size={12} /> {cardTypeLabel(card.type)}
              </span>
              <StatusBadge status={card.status} />
              <LevelBadge level={card.level} />
            </div>
            <h1 className="mt-3 text-[26px] font-extrabold tracking-[-0.04em] text-[#1e253a]">{card.title}</h1>
            <p className="mt-2 max-w-2xl whitespace-pre-wrap text-[13px] leading-6 text-[#7c879f]">
              {card.description || "Описание пока не добавлено."}
            </p>
            <p className="mt-3 text-[10.5px] text-[#a2abbd]">
              Создана {formatDate(card.created_at)} · изменена {formatDate(card.updated_at)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={duplicateCardAction}>
                <input type="hidden" name="card_id" value={card.id} />
                <SubmitButton className="btn btn-secondary btn-sm" pendingText="Копируем...">
                  <Copy size={14} /> Копировать
                </SubmitButton>
              </form>
              <form action={toggleCardStatusAction}>
                <input type="hidden" name="card_id" value={card.id} />
                <SubmitButton className="btn btn-secondary btn-sm" pendingText="Обновляем...">
                  {card.status === "published" ? <Lock size={14} /> : <Unlock size={14} />}
                  {card.status === "published" ? "В черновик" : "Опубликовать"}
                </SubmitButton>
              </form>
              <form action={deleteCardAction}>
                <input type="hidden" name="card_id" value={card.id} />
                <ConfirmSubmit
                  title="Удалить карточку?"
                  description={`«${card.title}» и все выдачи ученикам будут удалены. Это действие нельзя отменить.`}
                  confirmLabel="Удалить карточку"
                  className="btn btn-danger btn-sm"
                >
                  <Trash2 size={14} /> Удалить
                </ConfirmSubmit>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Секции", value: card.sections.length, icon: Layers3 },
          { label: "Задания", value: exerciseCount, icon: ClipboardCheck },
          { label: "Ученики", value: assignedStudents, icon: Users },
          { label: "На проверке", value: pending, icon: Clock },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f2f7fe] text-[#2f80ed]">
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[20px] font-extrabold leading-none text-[#29324a]">{stat.value}</p>
                <p className="mt-1 text-[10.5px] font-semibold text-[#929cb0]">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.05fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Содержание</h2>
            <Link href={`/teacher/cards/${card.id}/edit`} className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Редактировать
            </Link>
          </div>
          {card.sections.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><Layers3 size={23} /></span>
              <h3 className="text-[14px] font-bold text-[#29324a]">В карточке пока нет секций</h3>
              <p className="mt-1 text-[12px] text-[#818ba3]">Добавьте секции и задания в конструкторе.</p>
              <Link href={`/teacher/cards/${card.id}/edit`} className="btn btn-primary btn-sm mt-4">
                <Plus size={14} /> Открыть конструктор
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {card.sections.map((section, index) => (
                <details key={section.id} className="card overflow-hidden" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eaf3ff] text-[11px] font-bold text-[#2f80ed]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-[#29324a]">{section.title}</p>
                      <p className="text-[10.5px] text-[#9aa4b8]">
                        {section.exercises.length} {plural(section.exercises.length, "задание", "задания", "заданий")}
                      </p>
                    </div>
                    <span className="text-[10px] text-[#a2abbd]">▾</span>
                  </summary>
                  <div className="border-t border-[#edf1f8] px-4 py-2">
                    {section.description ? (
                      <p className="px-1 py-2 text-[11.5px] leading-5 text-[#8b96ac]">{section.description}</p>
                    ) : null}
                    {section.exercises.length === 0 ? (
                      <p className="px-1 py-3 text-[11.5px] text-[#a2abbd]">В секции нет заданий</p>
                    ) : (
                      <div className="divide-y divide-[#f2f5fa]">
                        {section.exercises.map((exercise, exerciseIndex) => (
                          <div key={exercise.id} className="flex items-center gap-2.5 py-2.5">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#f4f7fc] text-[9.5px] font-bold text-[#8b96ac]">
                              {exerciseIndex + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-semibold text-[#4b5870]">
                                {exercise.title || exerciseTypeLabel(exercise.type)}
                              </p>
                              <p className="text-[10px] text-[#a2abbd]">{exerciseTypeLabel(exercise.type)}</p>
                            </div>
                            <span className="badge badge-gray shrink-0">{exercise.points} б.</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Выдачи</h2>
            <Link href={`/teacher/cards/${card.id}/assign`} className="btn btn-soft btn-sm">
              <Send size={14} /> Назначить
            </Link>
          </div>
          {assignments.size === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><Send size={23} /></span>
              <h3 className="text-[14px] font-bold text-[#29324a]">Карточка ещё не назначена</h3>
              <p className="mt-1 max-w-sm text-center text-[12px] leading-5 text-[#818ba3]">
                Ученики увидят карточку только после того, как вы назначите её.
              </p>
              <Link href={`/teacher/cards/${card.id}/assign`} className="btn btn-primary btn-sm mt-4">
                <Send size={14} /> Назначить ученикам
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from(assignments.values()).map(({ meta, recipients }) => {
                const done = recipients.filter((row) => row.ast_status === "completed").length;
                return (
                  <div key={meta.id} className="card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-blue">
                        <Users size={12} /> {recipients.length} {plural(recipients.length, "ученик", "ученика", "учеников")}
                      </span>
                      {meta.group_name ? <span className="badge badge-violet">{meta.group_name}</span> : null}
                      {meta.access_open ? <span className="badge badge-green">Доступ открыт</span> : <span className="badge badge-gray">Доступ закрыт</span>}
                      {meta.mandatory ? <span className="badge badge-amber">Обязательно</span> : null}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-[#929cb0]">
                      <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Выдано {formatDate(meta.created_at)}</span>
                      {meta.due_at ? <span className="inline-flex items-center gap-1"><Clock size={12} /> Дедлайн {formatDateTime(meta.due_at)}</span> : null}
                      <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} /> Выполнено {done} из {recipients.length}</span>
                    </div>

                    <div className="mt-3 divide-y divide-[#f2f5fa]">
                      {recipients.map((recipient) => (
                        <div key={recipient.ast_id} className="flex flex-wrap items-center gap-2 py-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11.5px] font-semibold text-[#3a455f]">{recipient.student_name}</p>
                            <p className="truncate text-[9.5px] text-[#a2abbd]">{recipient.student_email}</p>
                          </div>
                          <div className="w-[90px]">
                            <ProgressBar value={recipient.progress} height={5} />
                            <p className="mt-0.5 text-right text-[8.5px] text-[#a2abbd]">{recipient.progress}%</p>
                          </div>
                          <StatusBadge status={recipient.ast_status} />
                          {recipient.submission_id ? (
                            <Link href={`/teacher/review/${recipient.submission_id}`} className="text-[10px] font-bold text-[#2f80ed] hover:underline">
                              Проверить
                            </Link>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    <details className="mt-2">
                      <summary className="cursor-pointer text-[10.5px] font-semibold text-[#7c879f] hover:text-[#2f80ed]">
                        Настройки доступа
                      </summary>
                      <div className="mt-3 border-t border-[#edf1f8] pt-3">
                        <AssignmentSettingsForm
                          assignment={{
                            id: meta.id,
                            available_from: meta.available_from,
                            due_at: meta.due_at,
                            access_open: meta.access_open,
                            allow_retry: meta.allow_retry,
                            mandatory: meta.mandatory,
                            allow_submission: meta.allow_submission,
                            allow_edit_after_review: meta.allow_edit_after_review,
                          }}
                        />
                        <form action={cancelAssignmentAction} className="mt-3">
                          <input type="hidden" name="assignment_id" value={meta.id} />
                          <ConfirmSubmit
                            title="Отменить выдачу?"
                            description="Карточка исчезнет у всех получателей этой выдачи, а ответы и работы будут удалены."
                            confirmLabel="Отменить выдачу"
                            className="btn btn-danger btn-sm"
                          >
                            <Trash2 size={13} /> Отменить выдачу
                          </ConfirmSubmit>
                        </form>
                      </div>
                    </details>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
