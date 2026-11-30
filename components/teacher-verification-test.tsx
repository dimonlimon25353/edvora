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
        <div className="border-b border-[#e5dfd3] pb-6">
          <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#1b6b46]">
            <ShieldCheck size={15} />
            <span>Квалификация подтверждена</span>
          </div>
          <h1 className="mt-3 font-serif text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[#1a1917] sm:text-[38px]">
            Уровень владения: Native / C2
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[#5c564e]">
            {userName}, ваш статус преподавателя подтверждён с результатом{" "}
            <span className="font-mono font-bold text-[#1a1917]">{state.score}/20</span>. Все инструменты создания уроков и управления группами открыты.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/teacher" className="btn btn-primary">
            Открыть кабинет учителя <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            onClick={() => setForcePractice(true)}
            className="btn btn-secondary"
          >
            <RotateCcw size={14} /> Пройти экзамен заново
          </button>
        </div>
      </div>
    );
  }

  // 2. РЕЗУЛЬТАТ ПОСЛЕ ОТПРАВКИ
  if (submitResult) {
    const isSuccess = Boolean(submitResult.passed);

    return (
      <div className="mx-auto max-w-3xl py-4">
        <div className="border-b border-[#e5dfd3] pb-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className={`inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] ${
                  isSuccess ? "text-[#1b6b46]" : "text-[#b84a27]"
                }`}
              >
                {isSuccess ? <CheckCircle2 size={15} /> : <GraduationCap size={15} />}
                {isSuccess ? "Экзамен сдан" : "Порог не достигнут"}
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-semibold tracking-[-0.02em] text-[#1a1917]">
                {isSuccess
                  ? "Доступ преподавателя открыт"
                  : "Аккаунт переведён в статус «Ученик»"}
              </h2>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7a7369]">
                Итоговый балл
              </p>
              <p
                className={`font-mono text-[32px] font-bold leading-none tabular-nums ${
                  isSuccess ? "text-[#1b6b46]" : "text-[#b84a27]"
                }`}
              >
                {submitResult.score}/{submitResult.total}
              </p>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#5c564e]">
            {isSuccess
              ? "Вы набрали необходимый балл и подтвердили владение английским языком на уровне носителя."
              : "Для преподавания на платформе необходимо минимум 16 правильных ответов из 20. Ваша роль автоматически изменена на «Ученик» — вы можете проходить уроки и задания."}
          </p>

          <div className="mt-6">
            {isSuccess ? (
              <Link href="/teacher" className="btn btn-primary">
                Перейти в кабинет учителя <ArrowRight size={15} />
              </Link>
            ) : (
              <Link href="/student" className="btn btn-primary">
                Перейти в кабинет ученика <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>

        {submitResult.results && submitResult.results.length > 0 && (
          <div className="mt-8">
            <h3 className="font-serif text-[20px] font-semibold text-[#1a1917]">
              Разбор экзаменационных вопросов
            </h3>
            <div className="mt-4 divide-y divide-[#e5dfd3] border-y border-[#e5dfd3] bg-white">
              {submitResult.results.map((r, idx) => (
                <div key={r.id} className="px-5 py-4 text-[14px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[12px] font-semibold text-[#7a7369]">
                      № {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-semibold ${
                        r.isCorrect ? "text-[#1b6b46]" : "text-[#b9382c]"
                      }`}
                    >
                      {r.isCorrect ? (
                        <>
                          <CheckCircle2 size={13} /> Верно
                        </>
                      ) : (
                        <>
                          <XCircle size={13} /> Ошибка
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 font-semibold text-[#1a1917]">{r.question}</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c564e]">
                    <span className="font-semibold text-[#1a1917]">Комментарий:</span>{" "}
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
      <div className="mx-auto max-w-3xl py-2">
        {/* Экзаменационная строка состояния */}
        <div className="sticky top-[74px] z-20 mb-6 rounded-xl border border-[#e5dfd3] bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <span className="font-mono text-[13px] font-bold tabular-nums text-[#1a1917]">
                {answeredCount} / 20 отвечено
              </span>
              <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-[#efeae0] sm:block">
                <div
                  className="h-full bg-[#1b4332] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[14px] font-bold tabular-nums ${
                  isTimeUrgent
                    ? "border-[#e9b3ad] bg-[#fdecea] text-[#b9382c]"
                    : isTimeCritical
                    ? "border-[#f3d49b] bg-[#fef3c7] text-[#b45309]"
                    : "border-[#e5dfd3] bg-[#faf7f2] text-[#1a1917]"
                }`}
              >
                <Clock size={14} />
                <span>{timerFormatted}</span>
              </div>

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={isPending}
                className="btn btn-primary btn-sm"
              >
                {isPending ? "Проверка..." : "Сдать работу"}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1 border-t border-[#efeae0] pt-2.5">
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
                      ? "bg-[#1a1917] text-[#faf7f2]"
                      : isAnswered
                      ? "border border-[#b9dbc9] bg-[#e9f2ed] text-[#1b4332]"
                      : "border border-[#e5dfd3] bg-[#faf7f2] text-[#6e685f] hover:bg-[#f2ede4]"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Бланк текущего вопроса */}
        <div className="rounded-xl border border-[#e5dfd3] bg-white p-6 shadow-xs sm:p-9">
          <div className="flex items-center justify-between border-b border-[#efeae0] pb-4 text-[12px] font-medium text-[#7a7369]">
            <span className="font-mono font-semibold text-[#1a1917]">
              Вопрос {String(currentIndex + 1).padStart(2, "0")} из 20
            </span>
            <span className="uppercase tracking-[0.12em]">Native Proficiency</span>
          </div>

          <h2 className="mt-6 font-serif text-[21px] font-medium leading-relaxed text-[#1a1917] sm:text-[23px]">
            {currentQ.question}
          </h2>

          <div className="mt-7 space-y-2.5">
            {currentQ.options.map((option, optIdx) => {
              const isSelected = answers[currentQ.id] === optIdx;

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectAnswer(currentQ.id, optIdx)}
                  className={`flex w-full items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left transition ${
                    isSelected
                      ? "border-[#1b4332] bg-[#e9f2ed]/70 ring-1 ring-[#1b4332]"
                      : "border-[#e5dfd3] bg-[#faf7f2]/40 hover:border-[#cfc6b5] hover:bg-[#f5f2eb]"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-[12px] font-bold ${
                      isSelected
                        ? "bg-[#1b4332] text-white"
                        : "border border-[#dcd5c7] bg-white text-[#5c564e]"
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span
                    className={`text-[15px] ${
                      isSelected ? "font-semibold text-[#1a1917]" : "text-[#3a3630]"
                    }`}
                  >
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-[#efeae0] pt-5">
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1917]/40 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-xl border border-[#e5dfd3] bg-[#faf7f2] p-6 shadow-lg">
              <h3 className="font-serif text-[20px] font-semibold text-[#1a1917]">
                Сдать экзаменационную работу?
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5c564e]">
                Отвечено на{" "}
                <span className="font-mono font-bold text-[#1a1917]">
                  {answeredCount} из 20
                </span>{" "}
                вопросов. Для сохранения статуса преподавателя нужно набрать не менее 16 баллов.
              </p>
              {answeredCount < 20 && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#f3d49b] bg-[#fef3c7] p-3 text-[12.5px] text-[#92400e]">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>Осталось {20 - answeredCount} вопросов без ответа.</span>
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
                  {isPending ? "Проверка..." : "Подтвердить"}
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
        <div className="border-y border-[#e5dfd3] py-8">
          <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#b45309]">
            <Lock size={14} /> Период ожидания
          </div>
          <h1 className="mt-3 font-serif text-[28px] font-semibold text-[#1a1917]">
            Повторная попытка временно закрыта
          </h1>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#5c564e]">
            Предыдущая попытка не набрала проходной балл (16 из 20). Следующая попытка будет открыта через{" "}
            <strong className="text-[#1a1917]">
              {state.cooldownRemainingFormatted || "7 дней"}
            </strong>.
          </p>
        </div>
      </div>
    );
  }

  // 5. СТАРТОВЫЙ ЭКРАН — ОТКРЫТЫЙ ЭКЗАМЕНАЦИОННЫЙ ЛИСТ (БЕЗ КОРОБОК И ШАБЛОНОВ)
  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-8">
      <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#b84a27]">
        Входной экзамен · Native C2
      </p>

      <h1 className="mt-3 font-serif text-[34px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#1a1917] sm:text-[42px]">
        Подтверждение квалификации преподавателя
      </h1>

      <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-[#5c564e]">
        Чтобы открыть доступ к созданию уроков, карточек и работе с учениками, необходимо сдать короткий тест на владение английским языком на уровне носителя.
      </p>

      {errorMsg && (
        <div className="mt-5 flex items-center gap-2.5 rounded-lg border border-[#e9b3ad] bg-[#fdecea] p-3.5 text-[13.5px] text-[#9b2c21]">
          <AlertCircle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Горизонтальная полоса показателей экзамена */}
      <div className="mt-8 grid grid-cols-2 gap-y-6 border-y border-[#e5dfd3] py-6 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-[#e5dfd3]">
        <div className="sm:pr-6">
          <p className="font-serif text-[30px] font-semibold leading-none text-[#1a1917]">20</p>
          <p className="mt-2 text-[12px] font-medium text-[#6e685f]">вопросов в тесте</p>
        </div>
        <div className="sm:px-6">
          <p className="font-serif text-[30px] font-semibold leading-none text-[#1a1917]">10:00</p>
          <p className="mt-2 text-[12px] font-medium text-[#6e685f]">лимит времени</p>
        </div>
        <div className="sm:px-6">
          <p className="font-serif text-[30px] font-semibold leading-none text-[#1b6b46]">16 / 20</p>
          <p className="mt-2 text-[12px] font-medium text-[#6e685f]">проходной порог (80%)</p>
        </div>
        <div className="sm:pl-6">
          <p className="font-serif text-[26px] font-semibold leading-none text-[#b84a27]">Ученик</p>
          <p className="mt-2 text-[12px] font-medium text-[#6e685f]">роль при провале</p>
        </div>
      </div>

      {/* Две лёгкие текстовые колонки без рамок */}
      <div className="mt-8 grid gap-8 sm:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#7a7369]">
            Что проверяется
          </h2>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-[#4f4a43]">
            <li>— Живые идиомы и устойчивые обороты носителей</li>
            <li>— Инверсии и сослагательное наклонение (Subjunctive)</li>
            <li>— Коллокации академического и делового регистра</li>
            <li>— Точные смысловые оттенки лексики уровня C2</li>
          </ul>
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#7a7369]">
              Регламент
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#4f4a43]">
              Таймер запускается сразу после нажатия кнопки. Если время выйдет, выбранные ответы отправятся автоматически.
            </p>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleStartTest}
              disabled={isPending}
              className="btn btn-primary h-12 w-full px-6 text-[14.5px] sm:w-auto"
            >
              {isPending ? "Подготовка экзамена..." : "Начать экзамен"}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
