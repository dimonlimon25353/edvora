"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const wantsTest = searchParams.get("test") === "1";
  const [state, setState] = useState<VerificationState>(initialState);
  const [testActive, setTestActive] = useState(false);
  const [forcePractice, setForcePractice] = useState(wantsTest);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(600); // 10 minutes
  const [isPending, startTransition] = useTransition();
  const [submitResult, setSubmitResult] = useState<SubmitTestResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Countdown timer when test is active
  useEffect(() => {
    if (!testActive || submitResult !== null) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Автоматическая отправка при истечении времени
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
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
  const isTimeCritical = secondsRemaining < 120; // less than 2 min
  const isTimeUrgent = secondsRemaining < 30; // less than 30 sec

  // 1. УЖЕ СДАЛ (PASSED)
  if (state.status === "passed" && !submitResult && !forcePractice) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 text-center">
        <div className="overflow-hidden rounded-[28px] border border-[#e2e8f0] bg-white p-8 shadow-sm sm:p-10">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
            <ShieldCheck size={44} />
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-emerald-100/70 px-3.5 py-1 text-[12px] font-bold text-emerald-800">
            <CheckCircle2 size={14} /> Квалификация подтверждена
          </span>
          <h1 className="mt-3 text-[26px] font-black tracking-tight text-slate-900 sm:text-[30px]">
            Уровень владения: Native / C2
          </h1>
          <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-slate-600">
            Поздравляем, {userName}! Ваш уровень английского языка подтверждён на уровне носителя. Вы имеете полный доступ к платформе.
          </p>

          <div className="my-6 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-left">
            <div className="flex items-start gap-3">
              <Sparkles size={20} className="shrink-0 text-[#2f80ed] mt-0.5" />
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  Хотите пройти или проверить тест?
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-600">
                  Вы можете запустить тест в любое время, чтобы проверить свои знания (20 вопросов, 10 минут, уровень Native).
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setForcePractice(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2f80ed] px-6 py-3.5 text-[14px] font-bold text-white shadow-md shadow-[#2f80ed]/20 transition hover:bg-[#256ecf]"
            >
              <RotateCcw size={16} />
              Пройти тест (20 вопросов, 10 мин)
            </button>
            <Link
              href="/teacher"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              В кабинет учителя
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. РЕЗУЛЬТАТ ТЕСТА (ПОСЛЕ ОТПРАВКИ)
  if (submitResult) {
    const isSuccess = Boolean(submitResult.passed);

    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div
          className={`overflow-hidden rounded-[28px] border p-8 text-center shadow-sm sm:p-10 ${
            isSuccess
              ? "border-emerald-200 bg-gradient-to-b from-emerald-50/40 via-white to-white"
              : "border-rose-200 bg-gradient-to-b from-rose-50/40 via-white to-white"
          }`}
        >
          <div
            className={`mx-auto grid h-20 w-20 place-items-center rounded-3xl ${
              isSuccess
                ? "bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50"
                : "bg-rose-100 text-rose-600 ring-8 ring-rose-50"
            }`}
          >
            {isSuccess ? <Award size={44} /> : <XCircle size={44} />}
          </div>

          <h2 className="mt-5 text-[26px] font-black tracking-tight text-slate-900 sm:text-[30px]">
            {isSuccess ? "Тест успешно сдан!" : "Тест не пройден — Вы переведены в ученики"}
          </h2>

          <div className="mt-4 flex items-center justify-center gap-2 text-[18px] font-bold text-slate-800">
            <span>Ваш результат:</span>
            <span
              className={`rounded-xl px-3 py-1 text-[22px] font-black ${
                isSuccess
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {submitResult.score} / {submitResult.total}
            </span>
            <span className="text-[13px] font-normal text-slate-500">
              (проходной балл: 16)
            </span>
          </div>

          <p className="mx-auto mt-4 max-w-lg text-[14px] leading-relaxed text-slate-600">
            {isSuccess
              ? "Поздравляем! Вы набрали необходимый балл и подтвердили высочайший уровень владения языком. Все функции преподавателя разблокированы."
              : "К сожалению, вы не набрали минимальные 16 баллов (80%) за 10 минут. По правилам платформы ваша роль автоматически изменена на «Ученик». Теперь вам доступны уроки, домашние задания и материалы для обучения."}
          </p>

          {!isSuccess && (
            <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-[13px] font-medium text-amber-900">
              <GraduationCap size={20} className="shrink-0 text-amber-700" />
              <span>Ваш текущий статус: Ученик платформы EDVORA</span>
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {isSuccess ? (
              <Link
                href="/teacher"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-[14px] font-bold text-white shadow-md transition hover:bg-emerald-700 shadow-emerald-600/20"
              >
                Перейти в панель учителя
                <ArrowRight size={16} />
              </Link>
            ) : (
              <Link
                href="/student"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2f80ed] px-6 py-3.5 text-[14px] font-bold text-white shadow-md transition hover:bg-[#256ecf] shadow-[#2f80ed]/20"
              >
                Перейти в кабинет ученика
                <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>

        {/* Разбор вопросов */}
        {submitResult.results && submitResult.results.length > 0 && (
          <div className="mt-8 space-y-4">
            <h3 className="text-[18px] font-bold text-slate-900">
              Разбор вопросов ({submitResult.results.length}):
            </h3>
            <div className="space-y-3">
              {submitResult.results.map((r, idx) => (
                <div
                  key={r.id}
                  className={`rounded-2xl border p-5 text-left text-[14px] transition ${
                    r.isCorrect
                      ? "border-emerald-200 bg-emerald-50/20"
                      : "border-rose-200 bg-rose-50/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-bold text-slate-800">
                      Вопрос {idx + 1}:
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                        r.isCorrect
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {r.isCorrect ? (
                        <>
                          <CheckCircle2 size={12} /> Верно
                        </>
                      ) : (
                        <>
                          <XCircle size={12} /> Неверно
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-2 font-medium text-slate-900">{r.question}</p>
                  <p className="mt-2 text-[12.5px] text-slate-600">
                    <strong className="text-slate-800">Пояснение носителя:</strong>{" "}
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

  // 3. ТЕСТ АКТИВЕН (ПРОЦЕСС ПРОХОЖДЕНИЯ)
  if (testActive && questions.length > 0) {
    const currentQ = questions[currentIndex];

    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        {/* Фиксированная верхняя панель с таймером */}
        <div className="sticky top-[76px] z-20 mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-md backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 font-black text-[14px]">
              {currentIndex + 1}/20
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Прогресс
              </p>
              <p className="text-[13px] font-bold text-slate-800">
                Отвечено: {answeredCount} из 20
              </p>
            </div>
          </div>

          {/* Таймер 10 минут */}
          <div
            className={`flex items-center gap-2 rounded-2xl px-4 py-2 font-mono text-[18px] font-black transition-colors ${
              isTimeUrgent
                ? "bg-rose-600 text-white animate-pulse"
                : isTimeCritical
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            <Clock size={18} className={isTimeUrgent ? "text-white" : isTimeCritical ? "text-amber-600" : "text-slate-600"} />
            <span>{timerFormatted}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            disabled={isPending}
            className="rounded-xl bg-[#2f80ed] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#256ecf] disabled:opacity-50"
          >
            {isPending ? "Проверка..." : "Завершить тест"}
          </button>
        </div>

        {/* Навигационная сетка вопросов 1-20 */}
        <div className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          {questions.map((q, idx) => {
            const isAnswered = typeof answers[q.id] === "number";
            const isCurrent = idx === currentIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-[12.5px] font-bold transition ${
                  isCurrent
                    ? "bg-[#2f80ed] text-white ring-4 ring-[#2f80ed]/25"
                    : isAnswered
                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Карточка текущего вопроса */}
        <div className="overflow-hidden rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between text-[12px] font-semibold text-slate-600">
            <span>Вопрос {currentIndex + 1} из 20</span>
            <span className="rounded-full bg-blue-50 px-3 py-1 font-bold text-blue-700">
              Native Level (C2)
            </span>
          </div>

          <h2 className="mt-4 text-[19px] font-bold leading-relaxed text-slate-900 sm:text-[21px]">
            {currentQ.question}
          </h2>

          <div className="mt-6 space-y-3">
            {currentQ.options.map((option, optIdx) => {
              const isSelected = answers[currentQ.id] === optIdx;

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectAnswer(currentQ.id, optIdx)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-[#2f80ed] bg-blue-50/50 shadow-sm ring-2 ring-[#2f80ed]/30"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/80"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                      isSelected
                        ? "bg-[#2f80ed] text-white"
                        : "border border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span
                    className={`text-[15px] ${
                      isSelected
                        ? "font-bold text-slate-900"
                        : "font-medium text-slate-700"
                    }`}
                  >
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Навигация вперед / назад */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft size={16} /> Назад
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-slate-800"
              >
                Далее <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-[13px] font-bold text-white shadow-md transition hover:bg-emerald-700"
              >
                Завершить тест <CheckCircle2 size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Модальное окно подтверждения отправки */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
              <h3 className="text-[19px] font-bold text-slate-900">
                Завершить тестирование?
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                Вы ответили на{" "}
                <strong className="text-slate-900">{answeredCount} из 20</strong>{" "}
                вопросов. Для успешной сдачи необходимо набрать не менее 16 верных ответов.
              </p>
              {answeredCount < 20 && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-[12.5px] text-amber-800">
                  <AlertTriangle size={16} className="shrink-0 text-amber-600" />
                  <span>
                    Внимание: у вас осталось {20 - answeredCount} неотвеченных вопросов!
                  </span>
                </div>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Вернуться к вопросам
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending}
                  className="rounded-xl bg-[#2f80ed] px-5 py-2 text-[13px] font-bold text-white hover:bg-[#256ecf] disabled:opacity-50"
                >
                  {isPending ? "Проверка..." : "Подтвердить и завершить"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. КУЛДАУН АКТИВЕН (ОШИБКА ИЛИ 7 ДНЕЙ БЛОКИРОВКИ)
  if (state.isOnCooldown) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="overflow-hidden rounded-[28px] border border-amber-200 bg-gradient-to-b from-amber-50/50 via-white to-white p-8 shadow-sm sm:p-12">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-amber-100 text-amber-700 ring-8 ring-amber-50">
            <Lock size={40} />
          </div>

          <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-[12px] font-bold text-amber-900">
            <Clock size={14} /> Период ожидания активен
          </span>

          <h1 className="mt-4 text-[26px] font-black tracking-tight text-slate-900 sm:text-[30px]">
            Повторная попытка временно недоступна
          </h1>

          <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-slate-600">
            Предыдущая попытка тестирования не была сдана (требуется от 16 из 20 баллов за 10 минут). По правилам платформы, для подготовки установлен кулдаун 7 дней.
          </p>

          <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
            <p className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
              До следующей попытки осталось
            </p>
            <p className="mt-1 text-[24px] font-black text-amber-700">
              {state.cooldownRemainingFormatted || "7 дней"}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/teacher"
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-[14px] font-bold text-white shadow-md transition hover:bg-slate-800"
            >
              Вернуться в кабинет
            </Link>
            <Link
              href="/teacher/settings"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              Настройки
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 5. НАЧАЛЬНЫЙ ЭКРАН (START SCREEN)
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-[#1f63c9] via-[#2f80ed] to-[#4b9cf5] p-8 text-white sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-bold text-white backdrop-blur-sm">
            <ShieldAlert size={14} /> Верификация преподавателя
          </div>
          <h1 className="mt-4 text-[26px] font-black tracking-tight sm:text-[32px]">
            Тест квалификации (Native C2)
          </h1>
          <p className="mt-2 text-[14px] text-white/80 leading-relaxed">
            Подтвердите владение английским языком на уровне носителя для активации полного функционала создания авторских материалов и обучения студентов.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {errorMsg && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl bg-rose-50 p-4 text-[13px] text-rose-800 border border-rose-200">
              <AlertCircle size={18} className="shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <h2 className="text-[16px] font-bold text-slate-900">
            Условия прохождения:
          </h2>

          <div className="mt-4 space-y-3.5">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold text-[13px]">
                20
              </span>
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  20 вопросов уровня носителя (Native C2)
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-600">
                  Тонкие идиомы, коллокации высокого регистра, сослагательное наклонение и инверсия.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-bold text-[13px]">
                <Clock size={16} />
              </span>
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  Ровно 10 минут (обратный отсчёт)
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-600">
                  По истечении времени тест завершится автоматически и результат будет отправлен на проверку.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-bold text-[13px]">
                16
              </span>
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  Проходной балл — 80% (16 из 20)
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-600">
                  Для подтверждения статуса необходимо набрать минимум 16 правильных ответов.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-rose-50/40 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 font-bold text-[13px]">
                7d
              </span>
              <div>
                <p className="text-[14px] font-bold text-rose-900">
                  Кулдаун 7 дней при неудачной попытке
                </p>
                <p className="mt-0.5 text-[12.5px] text-rose-700">
                  Если вы не наберёте 16 баллов или истечёт время, повторная попытка будет заблокирована на 7 дней.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={handleStartTest}
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2f80ed] py-4 text-[15px] font-black text-white shadow-lg shadow-[#2f80ed]/25 transition hover:bg-[#256ecf] active:scale-[0.99] disabled:opacity-50"
            >
              {isPending ? "Подготовка теста..." : "Начать тест (10 минут)"}
              <ArrowRight size={18} />
            </button>
            <p className="mt-3 text-center text-[12px] text-slate-600">
              Убедитесь, что у вас есть 10 минут непрерывного времени перед стартом.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
