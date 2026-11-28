"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Layers3,
  Loader2,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { CardWithContent } from "@/lib/types";
import { cardTypeLabel, exerciseTypeLabel } from "@/lib/types";
import { cn, formatDateTime, plural } from "@/lib/utils";
import { ExerciseView, answerIsAnswered } from "@/components/exercise-view";
import { Modal } from "@/components/ui/modal";
import { LevelBadge } from "@/components/card-visuals";
import { StatusBadge } from "@/components/ui/status-badge";

export interface StudentExerciseResult {
  isCorrect: boolean | null;
  pointsAwarded: number | null;
  maxPoints: number;
  teacherComment: string;
}

export function StudentPlayer({
  card,
  assignmentStudentId,
  initialAnswers,
  submission,
  locked,
  showCorrect,
  allowRetry,
  allowEditAfterReview,
  allowSubmission,
  dueAt,
  results,
  preview = false,
  backHref,
  teacherName,
}: {
  card: CardWithContent;
  assignmentStudentId: string;
  initialAnswers: Record<string, unknown>;
  submission: {
    id: string;
    status: string;
    score: number | null;
    maxScore: number;
    attempt: number;
    teacherComment: string;
  } | null;
  locked: boolean;
  showCorrect: boolean;
  allowRetry: boolean;
  allowEditAfterReview: boolean;
  allowSubmission: boolean;
  dueAt: string | null;
  results: Record<string, StudentExerciseResult>;
  preview?: boolean;
  backHref: string;
  teacherName?: string;
}) {
  const router = useRouter();
  const exercises = useMemo(
    () => card.sections.flatMap((section) => section.exercises.map((exercise) => ({ exercise, section }))),
    [card],
  );
  const [answers, setAnswers] = useState<Record<string, unknown>>(initialAnswers);
  const [current, setCurrent] = useState(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [error, setError] = useState("");
  const [reveal, setReveal] = useState(preview ? false : showCorrect);
  const timers = useRef<Map<string, number>>(new Map());
  const currentItem = exercises[current];
  const isCompleted = submission?.status === "completed";
  const interactiveExercises = useMemo(
    () => exercises.filter(({ exercise }) => !["text", "image", "video", "audio", "link"].includes(exercise.type)),
    [exercises],
  );
  const answeredCount = interactiveExercises.length > 0
    ? interactiveExercises.filter(({ exercise }) => answerIsAnswered(answers[exercise.id])).length
    : exercises.length > 0 ? current + 1 : 0;
  const progress = isCompleted
    ? 100
    : interactiveExercises.length > 0
      ? Math.round((answeredCount / interactiveExercises.length) * 100)
      : exercises.length > 0
        ? Math.round(((current + 1) / exercises.length) * 100)
        : 0;
  const unanswered = interactiveExercises.length > 0
    ? Math.max(0, interactiveExercises.length - answeredCount)
    : 0;
  const isLast = current === exercises.length - 1;

  useEffect(() => {
    if (preview || locked) return;
    void fetch("/api/student/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentStudentId }),
    }).catch(() => undefined);
  }, [assignmentStudentId, locked, preview]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) window.clearTimeout(timer);
    };
  }, []);

  function saveAnswer(exerciseId: string, value: unknown) {
    if (preview || locked) return;
    setSaveState("saving");
    void fetch("/api/student/answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentStudentId, exerciseId, answer: value ?? {} }),
    })
      .then((response) => {
        if (!response.ok) throw new Error("save failed");
        setSaveState("saved");
      })
      .catch(() => setSaveState("error"));
  }

  function updateAnswer(exerciseId: string, value: unknown) {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [exerciseId]: value }));
    if (preview) return;
    const existing = timers.current.get(exerciseId);
    if (existing) window.clearTimeout(existing);
    const timer = window.setTimeout(() => {
      saveAnswer(exerciseId, value);
      timers.current.delete(exerciseId);
    }, 650);
    timers.current.set(exerciseId, timer);
  }

  async function submit() {
    setSubmitting(true);
    setError("");
    try {
      for (const timer of timers.current.values()) window.clearTimeout(timer);
      timers.current.clear();
      await Promise.all(
        exercises.map(({ exercise }) =>
          fetch("/api/student/answers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              assignmentStudentId,
              exerciseId: exercise.id,
              answer: answers[exercise.id] ?? {},
            }),
          }).catch(() => undefined),
        ),
      );
      const response = await fetch("/api/student/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentStudentId }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Не удалось отправить работу");
      setSubmitOpen(false);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Ошибка отправки");
    } finally {
      setSubmitting(false);
    }
  }

  async function reopen() {
    setReopening(true);
    setError("");
    try {
      const response = await fetch("/api/student/reopen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentStudentId }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Не удалось открыть работу");
      router.refresh();
    } catch (reopenError) {
      setError(reopenError instanceof Error ? reopenError.message : "Ошибка");
    } finally {
      setReopening(false);
    }
  }

  if (!currentItem) {
    return (
      <div className="card p-10 text-center">
        <Layers3 size={30} className="mx-auto text-[#b5c1d4]" />
        <h2 className="mt-3 text-[17px] font-bold text-[#29324a]">В карточке пока нет заданий</h2>
        <p className="mt-1 text-[12.5px] text-[#818ba3]">Учитель ещё наполняет этот материал.</p>
        <Link href={backHref} className="btn btn-secondary btn-sm mt-4">
          <ArrowLeft size={14} /> Назад
        </Link>
      </div>
    );
  }

  const currentResult = results[currentItem.exercise.id];
  const isReturned = submission?.status === "returned";
  const isChecking = submission?.status === "submitted" || submission?.status === "checking";
  const percent =
    submission && submission.maxScore > 0 && submission.score !== null
      ? Math.round((submission.score / submission.maxScore) * 100)
      : null;
  const canReopen = isCompleted && (allowRetry || allowEditAfterReview);
  const readOnly = locked;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href={backHref} className="btn btn-secondary btn-icon shrink-0" aria-label="Назад">
            <ArrowLeft size={17} />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#a2abbd]">
                {preview ? "Предпросмотр" : cardTypeLabel(card.type)}
              </span>
              <LevelBadge level={card.level} />
              {!preview && submission ? <StatusBadge status={submission.status} /> : null}
            </div>
            <h1 className="truncate text-[19px] font-extrabold tracking-[-0.03em] text-[#1e253a] sm:text-[22px]">
              {card.title}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {preview ? (
            <button
              type="button"
              onClick={() => setReveal((value) => !value)}
              className="btn btn-secondary btn-sm"
            >
              {reveal ? <EyeOff size={14} /> : <Eye size={14} />}
              {reveal ? "Скрыть ответы" : "Показать ответы"}
            </button>
          ) : (
            <div className="hidden items-center gap-2 rounded-xl border border-[#e8edf6] bg-white px-3 py-2 sm:flex">
              {saveState === "saving" ? (
                <>
                  <Loader2 size={13} className="animate-spin text-[#2f80ed]" />
                  <span className="text-[11px] font-semibold text-[#7c879f]">Сохраняем...</span>
                </>
              ) : saveState === "error" ? (
                <>
                  <XCircle size={13} className="text-[#e04c5c]" />
                  <span className="text-[11px] font-semibold text-[#e04c5c]">Не сохранено</span>
                </>
              ) : saveState === "saved" ? (
                <>
                  <Check size={13} className="text-[#159b6c]" />
                  <span className="text-[11px] font-semibold text-[#159b6c]">Сохранено</span>
                </>
              ) : (
                <>
                  <Circle size={8} className="text-[#b5c1d4]" />
                  <span className="text-[11px] font-semibold text-[#9aa4b8]">Автосохранение</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {isReturned ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[#ffd4d9] bg-[#fff7f8] p-4">
          <RotateCcw size={18} className="mt-0.5 shrink-0 text-[#cf4050]" />
          <div>
            <p className="text-[12.5px] font-bold text-[#a83c49]">Работа возвращена на исправление</p>
            <p className="mt-0.5 text-[11.5px] leading-5 text-[#b05a64]">
              {submission?.teacherComment || "Учитель просит доработать ответы. Исправьте и отправьте снова."}
            </p>
          </div>
        </div>
      ) : null}

      {isChecking ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[#dceafa] bg-[#f6faff] p-4">
          <Clock size={18} className="mt-0.5 shrink-0 text-[#2f80ed]" />
          <div>
            <p className="text-[12.5px] font-bold text-[#2e5f9e]">Работа на проверке</p>
            <p className="mt-0.5 text-[11.5px] leading-5 text-[#6d86a6]">
              Ответы отправлены. Учитель проверит их и вернёт результат — редактирование пока закрыто.
            </p>
          </div>
        </div>
      ) : null}

      {isCompleted ? (
        <div className="overflow-hidden rounded-2xl border border-[#c8f0df] bg-gradient-to-br from-[#f2fdf8] to-[#e9fbf3] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#159b6c] shadow-sm">
              <CheckCircle2 size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[#11805a]">Работа проверена</p>
              <p className="mt-0.5 text-[11.5px] text-[#4f8f78]">
                {submission?.score ?? 0} из {submission?.maxScore ?? 0} баллов
                {percent !== null ? ` · ${percent}%` : ""}
              </p>
              {submission?.teacherComment ? (
                <p className="mt-1.5 rounded-lg bg-white/70 px-3 py-2 text-[11.5px] leading-5 text-[#3f6d5d]">
                  {submission.teacherComment}
                </p>
              ) : null}
            </div>
            <div className="text-right">
              <p className="text-[30px] font-extrabold leading-none tracking-[-0.05em] text-[#11805a]">
                {percent ?? 0}%
              </p>
              {canReopen ? (
                <button
                  type="button"
                  onClick={reopen}
                  disabled={reopening}
                  className="btn btn-secondary btn-sm mt-2"
                >
                  {reopening ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                  Пройти снова
                </button>
              ) : null}
            </div>
          </div>
          {error ? <p className="mt-2 text-[11.5px] font-semibold text-[#b33f4c]">{error}</p> : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[24px] border border-[#e5ecf7] bg-white shadow-[0_18px_60px_rgba(38,65,110,0.08)]">
        <div className="flex items-center gap-3 border-b border-[#edf1f8] bg-[#fbfcff] px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-[10.5px] font-semibold text-[#8b96ac]">
              <span>
                {currentItem.section.title} · {exerciseTypeLabel(currentItem.exercise.type)}
              </span>
              <span className="shrink-0">
                {current + 1} из {exercises.length}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e9eef7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#65b8ff] to-[#2f80ed] transition-all duration-500"
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </div>
          </div>
          {preview ? (
            <span className="badge badge-violet shrink-0">
              <Sparkles size={11} /> предпросмотр
            </span>
          ) : locked ? (
            <span className="badge badge-gray shrink-0">
              <Lock size={11} /> только просмотр
            </span>
          ) : (
            <span className="badge badge-blue shrink-0">{progress}%</span>
          )}
        </div>

        <div className="lg:grid lg:grid-cols-[264px_1fr]">
          <aside className="hidden border-r border-[#edf1f8] bg-[#fbfcff] lg:block">
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
                Содержание
              </p>
              <div className="mt-2 space-y-1">
                {card.sections.map((section, sectionIndex) => {
                  const sectionExercises = section.exercises;
                  const firstIndex = exercises.findIndex(
                    (item) => item.exercise.id === sectionExercises[0]?.id,
                  );
                  const done = sectionExercises.filter((exercise) =>
                    answerIsAnswered(answers[exercise.id]),
                  ).length;
                  const active = currentItem.section.id === section.id;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        if (firstIndex >= 0) setCurrent(firstIndex);
                      }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition",
                        active ? "bg-[#eaf3ff]" : "hover:bg-[#f3f7fd]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9.5px] font-bold",
                          done === sectionExercises.length && sectionExercises.length > 0
                            ? "bg-[#dff7ec] text-[#159b6c]"
                            : active
                              ? "bg-[#2f80ed] text-white"
                              : "bg-[#edf1f8] text-[#8b96ac]",
                        )}
                      >
                        {done === sectionExercises.length && sectionExercises.length > 0 ? (
                          <Check size={11} />
                        ) : (
                          sectionIndex + 1
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-[11.5px] font-bold",
                            active ? "text-[#2470cf]" : "text-[#4b5870]",
                          )}
                        >
                          {section.title}
                        </span>
                        <span className="mt-0.5 block text-[9.5px] text-[#a2abbd]">
                          {done} / {sectionExercises.length}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-[#edf1f8] pt-3">
                <div className="flex items-center justify-between text-[10px] font-semibold text-[#8b96ac]">
                  <span>Выполнено</span>
                  <span>{answeredCount} из {exercises.length}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e9eef7]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#4cd7a5] to-[#22b07d] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {!preview && !locked && allowSubmission ? (
                <button
                  type="button"
                  onClick={() => setSubmitOpen(true)}
                  className="btn btn-primary btn-sm mt-4 w-full"
                >
                  <Flag size={14} /> Завершить
                </button>
              ) : null}
              {teacherName ? (
                <p className="mt-3 text-center text-[9.5px] text-[#b0b9c9]">
                  Учитель: {teacherName}
                </p>
              ) : null}
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex gap-1.5 overflow-x-auto border-b border-[#edf1f8] px-4 py-2.5 hide-scrollbar lg:hidden">
              {card.sections.map((section) => {
                const firstIndex = exercises.findIndex(
                  (item) => item.exercise.id === section.exercises[0]?.id,
                );
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => {
                      if (firstIndex >= 0) setCurrent(firstIndex);
                    }}
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1.5 text-[10.5px] font-semibold transition",
                      currentItem.section.id === section.id
                        ? "bg-[#eaf3ff] text-[#2470cf]"
                        : "bg-[#f4f7fc] text-[#7c879f]",
                    )}
                  >
                    {section.title}
                  </button>
                );
              })}
            </div>

            <div className="mx-auto w-full max-w-[780px] px-4 py-6 sm:px-7 sm:py-8">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="badge badge-blue">Задание {current + 1}</span>
                <span className="badge badge-gray">{exerciseTypeLabel(currentItem.exercise.type)}</span>
                {currentItem.exercise.points ? (
                  <span className="badge badge-gray">{currentItem.exercise.points} б.</span>
                ) : null}
                {currentItem.exercise.hint ? (
                  <span className="badge badge-amber">есть подсказка</span>
                ) : null}
              </div>

              <ExerciseView
                key={currentItem.exercise.id}
                exercise={currentItem.exercise}
                value={answers[currentItem.exercise.id]}
                onChange={(value) => updateAnswer(currentItem.exercise.id, value)}
                readOnly={readOnly}
                showCorrect={reveal}
                result={
                  !preview && currentResult
                    ? {
                        isCorrect: currentResult.isCorrect,
                        pointsAwarded: currentResult.pointsAwarded,
                        maxPoints: currentResult.maxPoints,
                        teacherComment: currentResult.teacherComment,
                      }
                    : undefined
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f8] bg-[#fbfcff] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
                disabled={current === 0}
                className="btn btn-secondary btn-sm"
              >
                <ChevronLeft size={15} /> Назад
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-semibold text-[#9aa4b8]">
                  {answeredCount} / {exercises.length} отвечено
                </span>
                {isLast ? (
                  !preview && !locked && allowSubmission ? (
                    <button
                      type="button"
                      onClick={() => setSubmitOpen(true)}
                      className="btn btn-primary btn-sm"
                    >
                      <Send size={14} /> Отправить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCurrent(0)}
                      className="btn btn-secondary btn-sm"
                    >
                      <RotateCcw size={14} /> В начало
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrent((value) => Math.min(exercises.length - 1, value + 1))}
                    className="btn btn-primary btn-sm"
                  >
                    Далее <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {dueAt ? (
        <p className="flex items-center justify-center gap-1.5 text-center text-[10.5px] text-[#a2abbd]">
          <Clock size={11} /> Дедлайн: {formatDateTime(dueAt)}
        </p>
      ) : null}

      <Modal
        open={submitOpen}
        onClose={() => {
          if (!submitting) setSubmitOpen(false);
        }}
        title="Отправить работу?"
        description="После отправки редактирование будет закрыто до проверки учителем."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSubmitOpen(false)}
              disabled={submitting}
              className="btn btn-secondary btn-sm"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="btn btn-primary btn-sm"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {submitting ? "Отправляем..." : "Отправить работу"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {error ? <div className="form-error">{error}</div> : null}
          <div className="rounded-xl bg-[#f7faff] p-4">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#5d6982]">
              <span>Отвечено заданий</span>
              <span className="font-extrabold text-[#2f80ed]">
                {answeredCount} из {exercises.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e9eef7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#65b8ff] to-[#2f80ed]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          {unanswered > 0 ? (
            <p className="rounded-xl bg-[#fff9ef] px-3 py-2 text-[11.5px] leading-5 text-[#946519]">
              Без ответа осталось {unanswered} {plural(unanswered, "задание", "задания", "заданий")}.
              Отправить можно и так — учитель увидит пропуски.
            </p>
          ) : (
            <p className="rounded-xl bg-[#f2fdf8] px-3 py-2 text-[11.5px] leading-5 text-[#15805d]">
              Все задания заполнены. Можно отправлять!
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
