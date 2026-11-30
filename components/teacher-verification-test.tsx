"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  startTeacherTestAction,
  submitTeacherTestAction,
  type SubmitTestResult,
} from "@/lib/actions/teacher-verification";
import type { ClientQuestion, VerificationState } from "@/lib/teacher-verification";

interface Props {
  initialState: VerificationState;
  userName: string;
}

export function TeacherVerificationTest({ initialState, userName }: Props) {
  const searchParams = useSearchParams();
  const wantsTest = searchParams.get("test") === "1";
  const [state, setState] = useState<VerificationState>(initialState);
  const [testActive, setTestActive] = useState(false);
  const [forcePractice, setForcePractice] = useState(wantsTest);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(600);
  const [isPending, startTransition] = useTransition();
  const [submitResult, setSubmitResult] = useState<SubmitTestResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!testActive || submitResult !== null) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testActive, submitResult, answers]);

  const handleStartTest = () => {
    setErrorMsg("");
    startTransition(async () => {
      const res = await startTeacherTestAction();
      if (!res.ok || !res.questions) {
        setErrorMsg(res.error || "Не удалось запустить тест.");
        return;
      }
      setQuestions(res.questions);
      setSecondsRemaining(res.durationSeconds || 600);
      setAnswers({});
      setCurrentIndex(0);
      setTestActive(true);
      setSubmitResult(null);
    });
  };

  const handleSelectAnswer = (questionId: number, optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleAutoSubmit = async () => {
    setShowConfirmModal(false);
    startTransition(async () => {
      const res = await submitTeacherTestAction(answers);
      setSubmitResult(res);
      setTestActive(false);
      if (res.passed) {
        setState((prev) => ({
          ...prev,
          status: "passed",
          score: res.score || 0,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          status: "failed",
          score: res.score || 0,
          isOnCooldown: true,
          cooldownRemainingFormatted: "7 дней",
        }));
      }
    });
  };

  const handleSubmit = () => {
    setShowConfirmModal(false);
    startTransition(async () => {
      const res = await submitTeacherTestAction(answers);
      setSubmitResult(res);
      setTestActive(false);
      if (res.passed) {
        setState((prev) => ({
          ...prev,
          status: "passed",
          score: res.score || 0,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          status: "failed",
          score: res.score || 0,
          isOnCooldown: true,
          cooldownRemainingFormatted: "7 дней",
        }));
      }
    });
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timerFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const answeredCount = Object.keys(answers).length;
  const isTimeCritical = secondsRemaining < 120;
  const isTimeUrgent = secondsRemaining < 30;

  // 1. УЖЕ ПОДТВЕРЖДЁН (PASSED)
  if (state.status === "passed" && !submitResult && !forcePractice) {
    return (
      <div className="mx-auto max-w-3xl py-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                <ShieldCheck size={24} />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700">
                  <CheckCircle2 size={14} /> Квалификация подтверждена
                </div>
                <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
                  Уровень владения: Native / C2
                </h1>
                <p className="mt-1 text-[13.5px] text-slate-600">
                  {userName}, ваш аккаунт преподавателя активен. Все разделы платформы открыты без ограничений.
                </p>
              </div>
            </div>
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[13px] font-semibold text-slate-800">
              {state.score}/20 баллов
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] text-slate-500">
              При желании вы можете пройти экзамен повторно для самопроверки.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/teacher"
                className="btn btn-primary"
              >
                В кабинет учителя
                <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                onClick={() => setForcePractice(true)}
                className="btn btn-secondary"
              >
                <RotateCcw size={14} />
                Пройти повторно
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. РЕЗУЛЬТАТ ПОСЛЕ ОТПРАВКИ
  if (submitResult) {
    const isSuccess = Boolean(submitResult.passed);

    return (
      <div className="mx-auto max-w-3xl py-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="flex items-start gap-4">
              <div
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border ${
                  isSuccess
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {isSuccess ? <CheckCircle2 size={24} /> : <GraduationCap size={24} />}
              </div>
              <div>
                <p
                  className={`text-[12px] font-semibold ${
                    isSuccess ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {isSuccess ? "Экзамен сдан" : "Проходной порог не достигнут"}
                </p>
                <h2 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
                  {isSuccess
                    ? "Доступ преподавателя открыт"
                    : "Аккаунт переведён в статус «Ученик»"}
                </h2>
                <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-slate-600">
                  {isSuccess
                    ? "Вы набрали проходной балл и подтвердили владение английским на уровне носителя."
                    : "Для работы преподавателем требуется не менее 16 правильных ответов из 20. Ваша роль изменена на ученика — теперь доступны уроки и задания."}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-right">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Результат
              </p>
              <p
                className={`font-mono text-[20px] font-bold tabular-nums ${
                  isSuccess ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {submitResult.score} / {submitResult.total}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12.5px] text-slate-500">
              Проходной порог: 16 из 20 (80%)
            </span>
            {isSuccess ? (
              <Link href="/teacher" className="btn btn-primary">
                Перейти в панель учителя <ArrowRight size={15} />
              </Link>
            ) : (
              <Link href="/student" className="btn btn-primary">
                Перейти в кабинет ученика <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>

        {submitResult.results && submitResult.results.length > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-[15px] font-bold text-slate-900">
                Разбор ответов ({submitResult.results.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {submitResult.results.map((r, idx) => (
                <div key={r.id} className="px-6 py-4 text-[13.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[12px] font-semibold text-slate-500">
                      Вопрос {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-semibold ${
                        r.isCorrect
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {r.isCorrect ? (
                        <>
                          <CheckCircle2 size={12} /> Верно
                        </>
                      ) : (
                        <>
                          <XCircle size={12} /> Ошибка
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 font-medium text-slate-900">{r.question}</p>
                  <p className="mt-1.5 text-[12.5px] text-slate-600">
                    <span className="font-semibold text-slate-700">Пояснение:</span>{" "}
                    {r.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. АКТИВНЫЙ ЭКЗАМЕН
  if (testActive && questions.length > 0) {
    const currentQ = questions[currentIndex];
    const progressPct = Math.round((answeredCount / 20) * 100);

    return (
      <div className="mx-auto max-w-4xl py-2">
        {/* Компактная экзаменационная панель */}
        <div className="sticky top-[74px] z-20 mb-5 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Отвечено
                </p>
                <p className="font-mono text-[14px] font-bold tabular-nums text-slate-900">
                  {answeredCount} / 20
                </p>
              </div>
              <div className="hidden h-7 w-px bg-slate-200 sm:block" />
              <div className="hidden w-36 sm:block">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[15px] font-bold tabular-nums ${
                  isTimeUrgent
                    ? "border-rose-300 bg-rose-50 text-rose-700"
                    : isTimeCritical
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-slate-200 bg-slate-50 text-slate-900"
                }`}
              >
                <Clock size={15} />
                <span>{timerFormatted}</span>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={isPending}
                className="btn btn-primary btn-sm"
              >
                {isPending ? "Проверка..." : "Завершить"}
              </button>
            </div>
          </div>

          {/* Компактная навигация по номерам 1–20 */}
          <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-100 pt-2.5">
            {questions.map((q, idx) => {
              const isAnswered = typeof answers[q.id] === "number";
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-[11.5px] font-semibold transition ${
                    isCurrent
                      ? "bg-slate-900 text-white"
                      : isAnswered
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Карточка вопроса */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-[12px] font-medium text-slate-500">
            <span className="font-mono font-semibold text-slate-700">
              Вопрос {currentIndex + 1} из 20
            </span>
            <span>Native Level (C2)</span>
          </div>

          <h2 className="mt-5 text-[18px] font-semibold leading-relaxed text-slate-900 sm:text-[20px]">
            {currentQ.question}
          </h2>

          <div className="mt-6 space-y-2.5">
            {currentQ.options.map((option, optIdx) => {
              const isSelected = answers[currentQ.id] === optIdx;

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectAnswer(currentQ.id, optIdx)}
                  className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[12px] font-bold ${
                      isSelected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span
                    className={`text-[14.5px] ${
                      isSelected ? "font-semibold text-slate-900" : "text-slate-700"
                    }`}
                  >
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft size={14} /> Назад
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="btn btn-primary btn-sm"
              >
                Следующий <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="btn btn-primary btn-sm"
              >
                Завершить и проверить <CheckCircle2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Модальное окно подтверждения */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
              <h3 className="text-[17px] font-bold text-slate-900">
                Завершить тестирование?
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                Вы ответили на{" "}
                <span className="font-mono font-bold text-slate-900">
                  {answeredCount} / 20
                </span>{" "}
                вопросов. Для сохранения статуса преподавателя нужно минимум 16 верных ответов.
              </p>
              {answeredCount < 20 && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12.5px] text-amber-900">
                  <AlertTriangle size={15} className="shrink-0 text-amber-600" />
                  <span>Осталось {20 - answeredCount} неотвеченных вопросов.</span>
                </div>
              )}
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Вернуться
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending}
                  className="btn btn-primary btn-sm"
                >
                  {isPending ? "Проверка..." : "Отправить ответы"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. КУЛДАУН
  if (state.isOnCooldown) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
              <Lock size={20} />
            </div>
            <div>
              <p className="text-[12px] font-semibold text-amber-700">
                Период ожидания
              </p>
              <h1 className="mt-1 text-[21px] font-bold text-slate-900">
                Повторная попытка временно недоступна
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                Предыдущая попытка не набрала проходной балл (16 из 20). Следующая попытка откроется через{" "}
                <strong className="text-slate-900">
                  {state.cooldownRemainingFormatted || "7 дней"}
                </strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. СТАРТОВЫЙ ЭКРАН — ЧИСТЫЙ ДВУХКОЛОНОЧНЫЙ ЭКЗАМЕНАЦИОННЫЙ БРИФИНГ (НЕ ИИ-СЛАЙД)
  return (
    <div className="mx-auto max-w-4xl py-4">
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Левая колонка: постановка задачи и параметры */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-blue-600">
            <span>Квалификационный экзамен</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">Native C2</span>
          </div>

          <h1 className="mt-3 text-[24px] font-bold tracking-tight text-slate-900 sm:text-[28px]">
            Подтверждение статуса преподавателя
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-slate-600">
            Доступ к инструментам создания курсов и ведению учеников открывается после прохождения короткого тестирования на знание английского языка на уровне носителя.
          </p>

          {errorMsg && (
            <div className="mt-5 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-[13px] text-rose-800">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Чёткая таблица спецификаций вместо 4-х цветных ИИ-плашек */}
          <div className="mt-6 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50">
            <div className="flex items-center justify-between px-4 py-3 text-[13px]">
              <span className="text-slate-600">Количество вопросов</span>
              <span className="font-mono font-semibold text-slate-900">20 вопросов</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[13px]">
              <span className="text-slate-600">Ограничение по времени</span>
              <span className="font-mono font-semibold text-slate-900">10:00 минут</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[13px]">
              <span className="text-slate-600">Проходной порог</span>
              <span className="font-mono font-semibold text-emerald-700">16 / 20 (80%)</span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[13px]">
              <span className="text-slate-600">При неудачной сдаче</span>
              <span className="font-semibold text-rose-700">Перевод в статус «Ученик»</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleStartTest}
              disabled={isPending}
              className="btn btn-primary h-11 px-6 text-[14px]"
            >
              {isPending ? "Подготовка вопросов..." : "Начать тестирование"}
              <ArrowRight size={16} />
            </button>
            <span className="text-[12px] text-slate-500">
              Таймер запустится сразу после нажатия
            </span>
          </div>
        </div>

        {/* Правая колонка: структура экзамена */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-900 p-6 text-slate-100 sm:p-7">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              Темы проверки
            </p>
            <h2 className="mt-2 text-[17px] font-bold text-white">
              Что оценивается в тесте
            </h2>
            <ul className="mt-5 space-y-3.5 text-[13px] text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>Устойчивые идиомы и фразеологизмы живой речи носителей</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>Сложная грамматика: инверсии, сослагательное наклонение (Subjunctive)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>Точная лексическая сочетаемость (collocations) делового и академического регистра</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                <span>Смысловые нюансы синонимов уровня C2 Proficiency</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 border-t border-slate-800 pt-4 text-[12px] leading-relaxed text-slate-400">
            По истечении 10 минут выбранные ответы отправляются на сервер автоматически.
          </div>
        </div>
      </div>
    </div>
  );
}
