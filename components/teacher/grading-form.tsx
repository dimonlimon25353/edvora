"use client";

import { useActionState, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react";
import type { CardWithContent } from "@/lib/types";
import { exerciseTypeLabel } from "@/lib/types";
import { cn, parseJson } from "@/lib/utils";
import { ExerciseView } from "@/components/exercise-view";
import { reviewSubmissionAction, type ActionState } from "@/lib/actions/teacher";

interface AnswerRow {
  id: string;
  exercise_id: string;
  answer_json: string;
  is_correct: number | null;
  points_awarded: number | null;
  teacher_comment: string;
}

function safeParse(value: string): unknown {
  return parseJson<unknown>(value, {});
}

export function GradingForm({
  submissionId,
  card,
  answers,
  initialComment,
  initialAllowView,
  currentScore,
  maxScore,
  status,
}: {
  submissionId: string;
  card: CardWithContent;
  answers: AnswerRow[];
  initialComment: string;
  initialAllowView: boolean;
  currentScore: number | null;
  maxScore: number;
  status: string;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    reviewSubmissionAction,
    {},
  );
  const answerMap = useMemo(() => {
    const map = new Map<string, AnswerRow>();
    for (const answer of answers) map.set(answer.exercise_id, answer);
    return map;
  }, [answers]);

  const totalAwarded = answers.reduce(
    (sum, answer) => sum + (answer.points_awarded ?? 0),
    0,
  );
  const [finalScore, setFinalScore] = useState(
    currentScore !== null ? String(currentScore) : String(Math.round(totalAwarded)),
  );
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const exercises = card.sections.flatMap((section) =>
    section.exercises.map((exercise) => ({ exercise, section })),
  );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="submission_id" value={submissionId} />
      {state.error ? <div className="form-error">{state.error}</div> : null}
      {state.success ? <div className="form-success">{state.success}</div> : null}

      <div className="card sticky top-[82px] z-20 flex flex-wrap items-center gap-3 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
            <ClipboardCheck size={19} />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#a2abbd]">
              Итоговый балл
            </p>
            <p className="text-[13px] font-bold text-[#29324a]">
              {finalScore || 0} из {maxScore}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={maxScore || 1000}
            name="final_score"
            value={finalScore}
            onChange={(event) => setFinalScore(event.target.value)}
            className="input h-[38px] w-[86px] text-center text-[13px] font-bold"
          />
          <button
            type="submit"
            name="decision"
            value="save"
            disabled={pending}
            className="btn btn-secondary btn-sm"
          >
            {pending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Сохранить
          </button>
          <button
            type="submit"
            name="decision"
            value="return"
            disabled={pending}
            className="btn btn-danger btn-sm"
          >
            <RotateCcw size={14} /> Вернуть
          </button>
          <button
            type="submit"
            name="decision"
            value="accept"
            disabled={pending}
            className="btn btn-primary btn-sm"
          >
            <Check size={14} /> Принять
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {exercises.map(({ exercise, section }, index) => {
          const answer = answerMap.get(exercise.id);
          const value = answer ? safeParse(answer.answer_json) : {};
          const isOpen = open[exercise.id] ?? true;
          return (
            <div key={exercise.id} className="card overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setOpen((current) => ({ ...current, [exercise.id]: !isOpen }))
                }
                className="flex w-full items-center gap-3 border-b border-[#edf1f8] bg-[#fbfcff] p-4 text-left"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#eaf3ff] text-[11px] font-bold text-[#2f80ed]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-[#29324a]">
                    {exercise.title || exerciseTypeLabel(exercise.type)}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#9aa4b8]">
                    {section.title} · {exerciseTypeLabel(exercise.type)} · {exercise.points} б.
                  </p>
                </div>
                {answer?.points_awarded !== null && answer?.points_awarded !== undefined ? (
                  <span className="badge badge-blue shrink-0">
                    {answer.points_awarded} / {exercise.points}
                  </span>
                ) : (
                  <span className="badge badge-gray shrink-0">не оценено</span>
                )}
                <ChevronDown
                  size={16}
                  className={cn("shrink-0 text-[#a2abbd] transition", isOpen && "rotate-180")}
                />
              </button>

              {isOpen ? (
                <div className="grid gap-4 p-4 xl:grid-cols-[1fr_300px]">
                  <div className="min-w-0 rounded-2xl border border-[#edf1f8] bg-white p-4">
                    <ExerciseView
                      exercise={exercise}
                      value={value}
                      readOnly
                      showCorrect={status === "completed"}
                      result={
                        answer
                          ? {
                              isCorrect:
                                answer.is_correct === null
                                  ? null
                                  : answer.is_correct === 1,
                              pointsAwarded: answer.points_awarded,
                              maxPoints: exercise.points,
                              teacherComment: answer.teacher_comment,
                            }
                          : undefined
                      }
                    />
                  </div>
                  <div className="space-y-3 rounded-2xl border border-[#edf1f8] bg-[#fbfcff] p-4">
                    <div>
                      <label className="label">Баллы (из {exercise.points})</label>
                      <input
                        type="number"
                        min={0}
                        max={exercise.points}
                        step="0.5"
                        name={`points_${answer?.id ?? ""}`}
                        defaultValue={
                          answer?.points_awarded !== null &&
                          answer?.points_awarded !== undefined
                            ? answer.points_awarded
                            : ""
                        }
                        className="input h-[38px]"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="label">Вердикт</label>
                      <select
                        name={`correct_${answer?.id ?? ""}`}
                        defaultValue={
                          answer?.is_correct === 1
                            ? "1"
                            : answer?.is_correct === 0
                              ? "0"
                              : ""
                        }
                        className="select h-[38px]"
                      >
                        <option value="">Не указано</option>
                        <option value="1">Верно</option>
                        <option value="0">Неверно</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Комментарий к заданию</label>
                      <textarea
                        name={`comment_${answer?.id ?? ""}`}
                        defaultValue={answer?.teacher_comment ?? ""}
                        className="textarea min-h-[84px] text-[12px]"
                        placeholder="Что стоит исправить..."
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.querySelector<HTMLInputElement>(
                            `input[name="points_${answer?.id ?? ""}"]`,
                          );
                          const select = document.querySelector<HTMLSelectElement>(
                            `select[name="correct_${answer?.id ?? ""}"]`,
                          );
                          if (input) input.value = String(exercise.points);
                          if (select) select.value = "1";
                        }}
                        className="btn btn-soft btn-sm flex-1"
                      >
                        <CheckCircle2 size={13} /> Полный балл
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.querySelector<HTMLInputElement>(
                            `input[name="points_${answer?.id ?? ""}"]`,
                          );
                          const select = document.querySelector<HTMLSelectElement>(
                            `select[name="correct_${answer?.id ?? ""}"]`,
                          );
                          if (input) input.value = "0";
                          if (select) select.value = "0";
                        }}
                        className="btn btn-secondary btn-sm flex-1"
                      >
                        <XCircle size={13} /> Ноль
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="card space-y-4 p-5">
        <div>
          <label className="label">Общий комментарий ученику</label>
          <textarea
            name="teacher_comment"
            defaultValue={initialComment}
            className="textarea min-h-[110px]"
            placeholder="Напишите, что получилось хорошо и что стоит повторить..."
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#edf1f8] bg-[#fbfcff] p-3.5">
          <input
            type="checkbox"
            name="allow_answers_view"
            defaultChecked={initialAllowView}
            className="mt-0.5 h-4 w-4 accent-[#2f80ed]"
          />
          <span>
            <span className="block text-[12.5px] font-bold text-[#3a455f]">
              Показывать ученику правильные ответы
            </span>
            <span className="mt-0.5 block text-[10.5px] leading-4 text-[#929cb0]">
              После принятия работы ученик увидит правильные варианты и комментарии.
            </span>
          </span>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f8] pt-4">
          <p className="text-[11px] text-[#9aa4b8]">
            Принятие работы выставит оценку и уведомит ученика.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" name="decision" value="save" disabled={pending} className="btn btn-secondary btn-sm">
              <Save size={14} /> Сохранить проверку
            </button>
            <button type="submit" name="decision" value="return" disabled={pending} className="btn btn-danger btn-sm">
              <RotateCcw size={14} /> Вернуть на исправление
            </button>
            <button type="submit" name="decision" value="accept" disabled={pending} className="btn btn-primary btn-sm">
              {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Принять и оценить
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
