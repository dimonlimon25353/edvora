"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  GripVertical,
  Info,
  Link2,
  Lightbulb,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import type { CardExercise } from "@/lib/types";
import { exerciseTypeLabel } from "@/lib/types";
import { cn } from "@/lib/utils";
import { UploadField } from "@/components/ui/upload-field";
import { VoiceRecorder } from "@/components/voice-recorder";

function seededShuffle<T>(items: T[], seed: string): T[] {
  const result = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  let state = Math.abs(hash) || 1;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    const j = state % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function normalizeText(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function answerIsEmpty(value: unknown) {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every(
      (item) => item === undefined || item === null || item === "",
    );
  }
  return false;
}

export interface ExerciseResult {
  isCorrect?: boolean | null;
  pointsAwarded?: number | null;
  maxPoints?: number;
  teacherComment?: string;
}

export function ExerciseView({
  exercise,
  value,
  onChange,
  readOnly = false,
  showCorrect = false,
  result,
}: {
  exercise: CardExercise;
  value: unknown;
  onChange?: (value: unknown) => void;
  readOnly?: boolean;
  showCorrect?: boolean;
  result?: ExerciseResult;
}) {
  const [hintOpen, setHintOpen] = useState(false);
  const [dragWord, setDragWord] = useState<string | null>(null);
  const content = exercise.content as any;
  const correct = exercise.correct as any;
  const update = (next: unknown) => {
    if (!readOnly) onChange?.(next);
  };

  const correctText = useMemo(() => {
    if (!showCorrect) return "";
    switch (exercise.type) {
      case "single_choice":
        return content.options?.[Number(correct.index)] ?? "";
      case "multiple_choice":
        return (Array.isArray(correct.indexes) ? correct.indexes : [])
          .map((index: number) => content.options?.[index])
          .filter(Boolean)
          .join(", ");
      case "text_input":
      case "translation":
        return Array.isArray(correct.accepted) ? correct.accepted.join(" / ") : "";
      case "fill_blank":
        return Array.isArray(correct.blanks)
          ? correct.blanks
              .map((variants: unknown, index: number) =>
                Array.isArray(variants) ? `${index + 1}) ${variants.join(" / ")}` : "",
              )
              .filter(Boolean)
              .join("; ")
          : "";
      case "matching":
      case "word_image":
        return Array.isArray(content.pairs)
          ? content.pairs.map((pair: any) => `${pair.left} → ${pair.right}`).join("; ")
          : "";
      case "ordering":
      case "drag_words":
        return Array.isArray(content.items) ? content.items.join(" ") : "";
      default:
        return typeof correct.sample === "string" ? correct.sample : "";
    }
  }, [showCorrect, exercise.type, content, correct]);

  const body = (() => {
    switch (exercise.type) {
      case "text":
        return (
          <div className="prose-lesson">
            <PlainText text={String(content.body ?? "")} />
          </div>
        );

      case "image":
        return content.url ? (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={String(content.url)}
              alt={String(content.caption ?? "Изображение к заданию")}
              className="max-h-[480px] w-full rounded-2xl border border-[#edf1f8] object-contain"
            />
            {content.caption ? (
              <figcaption className="mt-2 text-center text-[12px] text-[#8b96ac]">
                {String(content.caption)}
              </figcaption>
            ) : null}
          </figure>
        ) : (
          <MediaPlaceholder label="Изображение не добавлено" />
        );

      case "video":
        return content.url ? (
          <div>
            <video
              src={String(content.url)}
              controls
              className="w-full rounded-2xl border border-[#edf1f8] bg-black"
            />
            {content.caption ? (
              <p className="mt-2 text-center text-[12px] text-[#8b96ac]">{String(content.caption)}</p>
            ) : null}
          </div>
        ) : (
          <MediaPlaceholder label="Видео не добавлено" />
        );

      case "audio":
        return content.url ? (
          <div className="rounded-2xl border border-[#e8edf6] bg-[#fbfcff] p-4">
            <p className="mb-2 text-[12.5px] font-semibold text-[#5d6982]">
              {String(content.caption ?? "Аудиозапись")}
            </p>
            <audio src={String(content.url)} controls className="w-full" />
          </div>
        ) : (
          <MediaPlaceholder label="Аудио не добавлено" />
        );

      case "link":
        return (
          <a
            href={String(content.url ?? "#")}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-[#dceafa] bg-[#f6faff] p-4 transition hover:border-[#9bc9ff] hover:bg-[#f0f8ff]"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
              <Link2 size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-bold text-[#2e4f7d]">
                {String(content.label ?? content.url ?? "Внешний ресурс")}
              </span>
              <span className="mt-0.5 block truncate text-[11.5px] text-[#8191a9]">
                {String(content.description ?? content.url ?? "")}
              </span>
            </span>
            <ExternalLink size={16} className="shrink-0 text-[#7fa5d8]" />
          </a>
        );

      case "file":
        return (
          <div className="space-y-4">
            {content.url ? (
              <a
                href={String(content.url)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl border border-[#e8edf6] bg-[#fbfcff] p-3.5 transition hover:border-[#9bc9ff]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
                  <FileText size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold text-[#3a455f]">
                    {String(content.label ?? "Файл к заданию")}
                  </span>
                  <span className="text-[11px] text-[#929cb0]">Открыть файл</span>
                </span>
                <ExternalLink size={15} className="text-[#8b96ac]" />
              </a>
            ) : null}
            {!readOnly ? (
              <div>
                <p className="label">Ваш файл</p>
                <UploadField
                  value={String((value as any)?.url ?? "")}
                  onChange={(url) => update({ ...(value as any), url })}
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,image/*"
                  label="Прикрепить ответ"
                  help="PDF, DOCX, PPTX, изображения или архив"
                  kind="file"
                  compact
                />
              </div>
            ) : (value as any)?.url ? (
              <a
                href={String((value as any).url)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-soft btn-sm"
              >
                <ExternalLink size={14} /> Открыть прикреплённый файл
              </a>
            ) : null}
          </div>
        );

      case "single_choice":
        return (
          <div>
            <p className="text-[15px] font-semibold leading-7 text-[#35405a]">
              {String(content.question ?? "")}
            </p>
            <div className="mt-4 space-y-2">
              {(Array.isArray(content.options) ? content.options : []).map(
                (option: string, index: number) => {
                  const selected = Number(value) === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={readOnly}
                      onClick={() => update(index)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-[13.5px] transition",
                        selected
                          ? "border-[#8bbcf7] bg-[#f2f8ff] text-[#225c9f] shadow-[0_0_0_3px_rgba(47,128,237,0.07)]"
                          : "border-[#e8edf6] bg-white text-[#4d5a72] hover:border-[#cfe0f5] hover:bg-[#fbfdff]",
                        readOnly && "cursor-default",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold",
                          selected
                            ? "border-[#2f80ed] bg-[#2f80ed] text-white"
                            : "border-[#d6deec] text-[#8b96ac]",
                        )}
                      >
                        {selected ? <Check size={13} /> : String.fromCharCode(65 + index)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        );

      case "multiple_choice": {
        const selected = Array.isArray(value) ? (value as number[]) : [];
        return (
          <div>
            <p className="text-[15px] font-semibold leading-7 text-[#35405a]">
              {String(content.question ?? "")}
            </p>
            <p className="mt-1 text-[11.5px] text-[#9aa4b8]">Можно выбрать несколько вариантов</p>
            <div className="mt-4 space-y-2">
              {(Array.isArray(content.options) ? content.options : []).map(
                (option: string, index: number) => {
                  const active = selected.includes(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        update(
                          active
                            ? selected.filter((item) => item !== index)
                            : [...selected, index].sort((a, b) => a - b),
                        )
                      }
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-[13.5px] transition",
                        active
                          ? "border-[#8bbcf7] bg-[#f2f8ff] text-[#225c9f]"
                          : "border-[#e8edf6] bg-white text-[#4d5a72] hover:border-[#cfe0f5]",
                        readOnly && "cursor-default",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-md border",
                          active
                            ? "border-[#2f80ed] bg-[#2f80ed] text-white"
                            : "border-[#d6deec] text-transparent",
                        )}
                      >
                        <Check size={13} />
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        );
      }

      case "text_input":
        return (
          <div>
            <p className="text-[15px] font-semibold leading-7 text-[#35405a]">
              {String(content.question ?? "")}
            </p>
            <input
              value={typeof value === "string" ? value : ""}
              onChange={(event) => update(event.target.value)}
              readOnly={readOnly}
              placeholder={String(content.placeholder ?? "Введите ответ...")}
              className="input mt-4 h-[46px]"
            />
          </div>
        );

      case "fill_blank": {
        const text = String(content.text ?? "");
        const parts = text.split("___");
        const values = Array.isArray(value) ? (value as string[]) : [];
        return (
          <div>
            {content.question ? (
              <p className="mb-3 text-[14px] font-semibold text-[#35405a]">{String(content.question)}</p>
            ) : null}
            <div className="rounded-2xl border border-[#e8edf6] bg-[#fbfcff] p-5 text-[15px] leading-[2.4] text-[#35405a]">
              {parts.map((part, index) => (
                <span key={index}>
                  <span className="whitespace-pre-wrap">{part}</span>
                  {index < parts.length - 1 ? (
                    <input
                      value={values[index] ?? ""}
                      onChange={(event) => {
                        const next = [...values];
                        next[index] = event.target.value;
                        update(next);
                      }}
                      readOnly={readOnly}
                      className="mx-1 inline-block h-8 w-[130px] rounded-lg border border-[#cfe0f5] bg-white px-2 text-center text-[13px] font-semibold text-[#2e4f7d] outline-none focus:border-[#8bbcf7] focus:ring-2 focus:ring-[#2f80ed]/10"
                      placeholder={`${index + 1}`}
                    />
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        );
      }

      case "matching":
      case "word_image": {
        const pairs = Array.isArray(content.pairs) ? (content.pairs as any[]) : [];
        const mapping =
          value && typeof value === "object" && !Array.isArray(value)
            ? (value as Record<string, string>)
            : {};
        const options = seededShuffle(
          pairs.map((pair) => pair.right).filter(Boolean),
          exercise.id,
        );
        return (
          <div>
            <p className="text-[14px] font-semibold text-[#35405a]">
              {String(content.question ?? "Соедините пары")}
            </p>
            <div className="mt-4 space-y-2.5">
              {pairs.map((pair, index) => {
                const selected = mapping[pair.left] ?? "";
                const selectedPair = pairs.find((item) => item.right === selected);
                return (
                  <div
                    key={index}
                    className="grid items-center gap-2 rounded-xl border border-[#edf1f8] bg-[#fbfcff] p-2.5 sm:grid-cols-[1fr_28px_1fr]"
                  >
                    <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-[13px] font-semibold text-[#3e4a63]">
                      <span className="grid h-5 w-5 place-items-center rounded-md bg-[#eaf3ff] text-[10px] font-bold text-[#2f80ed]">
                        {index + 1}
                      </span>
                      {pair.left}
                    </div>
                    <ArrowRight size={15} className="mx-auto hidden text-[#b5c1d4] sm:block" />
                    <div>
                      <select
                        value={selected}
                        onChange={(event) =>
                          update({ ...mapping, [pair.left]: event.target.value })
                        }
                        disabled={readOnly}
                        className="select h-[42px] bg-white text-[12.5px]"
                      >
                        <option value="">Выберите...</option>
                        {options.map((option: string, optionIndex: number) => (
                          <option key={`${option}-${optionIndex}`} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {exercise.type === "word_image" && selectedPair?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={String(selectedPair.image)}
                          alt=""
                          className="mt-2 h-20 w-full rounded-lg border border-[#edf1f8] object-contain"
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "drag_words": {
        const items = Array.isArray(content.items) ? (content.items as string[]) : [];
        const bank = seededShuffle(items, exercise.id);
        const selected = Array.isArray(value) ? (value as string[]) : [];
        return (
          <div>
            <p className="text-[14px] font-semibold text-[#35405a]">
              {String(content.prompt ?? "Соберите предложение из слов")}
            </p>
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragWord) update([...selected, dragWord]);
                setDragWord(null);
              }}
              className="mt-4 flex min-h-[70px] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-[#cfe0f5] bg-[#f7fbff] p-3"
            >
              {selected.length ? (
                selected.map((word, index) => (
                  <button
                    key={`${word}-${index}`}
                    type="button"
                    disabled={readOnly}
                    onClick={() => update(selected.filter((_, itemIndex) => itemIndex !== index))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#b9d7fb] bg-white px-3 py-2 text-[13px] font-semibold text-[#2e5f9e] shadow-sm transition hover:border-[#f0b3b9] hover:text-[#d45160]"
                  >
                    {word}
                    {!readOnly ? <Trash2 size={12} className="opacity-50" /> : null}
                  </button>
                ))
              ) : (
                <span className="px-2 text-[12px] text-[#a6b0c2]">
                  Перетащите слова сюда или нажимайте на них
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {bank.map((word, index) => (
                <button
                  key={`${word}-${index}`}
                  type="button"
                  draggable={!readOnly}
                  disabled={readOnly}
                  onDragStart={() => setDragWord(word)}
                  onClick={() => update([...selected, word])}
                  className="inline-flex cursor-grab items-center gap-1.5 rounded-lg border border-[#e1e9f5] bg-white px-3 py-2 text-[13px] font-semibold text-[#4d5a72] shadow-sm transition hover:border-[#9bc9ff] hover:text-[#2f80ed] active:cursor-grabbing"
                >
                  <GripVertical size={12} className="text-[#b6c1d3]" />
                  {word}
                </button>
              ))}
            </div>
            {selected.length ? (
              <button
                type="button"
                onClick={() => update([])}
                disabled={readOnly}
                className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#8b96ac] hover:text-[#d45160]"
              >
                <RotateCcw size={12} /> Очистить
              </button>
            ) : null}
          </div>
        );
      }

      case "ordering": {
        const items = Array.isArray(content.items) ? (content.items as string[]) : [];
        const current = Array.isArray(value) && value.length ? (value as string[]) : seededShuffle(items, exercise.id);
        return (
          <div>
            <p className="text-[14px] font-semibold text-[#35405a]">
              {String(content.prompt ?? "Расставьте предложения в правильном порядке")}
            </p>
            <div className="mt-4 space-y-2">
              {current.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="flex items-center gap-2 rounded-xl border border-[#e8edf6] bg-white p-2.5 shadow-sm"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#f0f5fc] text-[11px] font-bold text-[#7c879f]">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-[13px] text-[#4d5a72]">{item}</span>
                  {!readOnly ? (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...current];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          update(next);
                        }}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#8b96ac] hover:bg-[#f3f7fc] disabled:opacity-30"
                        aria-label="Выше"
                      >
                        <ArrowLeft size={13} className="-rotate-90" />
                      </button>
                      <button
                        type="button"
                        disabled={index === current.length - 1}
                        onClick={() => {
                          const next = [...current];
                          [next[index + 1], next[index]] = [next[index], next[index + 1]];
                          update(next);
                        }}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#8b96ac] hover:bg-[#f3f7fc] disabled:opacity-30"
                        aria-label="Ниже"
                      >
                        <ArrowRight size={13} className="rotate-90" />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "translation":
        return (
          <div>
            <div className="rounded-xl border-l-[3px] border-[#8bbcf7] bg-[#f6faff] px-4 py-3 text-[14px] font-medium italic leading-7 text-[#4b5870]">
              {String(content.source ?? "")}
            </div>
            <textarea
              value={typeof value === "string" ? value : ""}
              onChange={(event) => update(event.target.value)}
              readOnly={readOnly}
              placeholder="Введите перевод..."
              className="textarea mt-3 min-h-[90px]"
            />
          </div>
        );

      case "reading":
        return (
          <div>
            {content.title ? (
              <h3 className="text-[17px] font-bold text-[#29324a]">{String(content.title)}</h3>
            ) : null}
            <div className="mt-3 max-h-[360px] overflow-y-auto rounded-2xl border border-[#e8edf6] bg-[#fbfcff] p-5 text-[14px] leading-7 text-[#4b5870]">
              <PlainText text={String(content.passage ?? content.text ?? "")} />
            </div>
            {content.question ? (
              <p className="mt-4 text-[14px] font-semibold text-[#35405a]">{String(content.question)}</p>
            ) : null}
            <textarea
              value={String((value as any)?.text ?? "")}
              onChange={(event) => update({ ...(value as any), text: event.target.value })}
              readOnly={readOnly}
              placeholder="Напишите ответ по тексту..."
              className="textarea mt-3 min-h-[90px]"
            />
          </div>
        );

      case "listening":
        return (
          <div>
            {content.url ? (
              <div className="rounded-2xl border border-[#e8edf6] bg-[#fbfcff] p-4">
                <audio src={String(content.url)} controls className="w-full" />
              </div>
            ) : (
              <MediaPlaceholder label="Аудио не добавлено" />
            )}
            {content.question ? (
              <p className="mt-4 text-[14px] font-semibold text-[#35405a]">{String(content.question)}</p>
            ) : null}
            <textarea
              value={String((value as any)?.text ?? "")}
              onChange={(event) => update({ ...(value as any), text: event.target.value })}
              readOnly={readOnly}
              placeholder="Запишите услышанное..."
              className="textarea mt-3 min-h-[90px]"
            />
          </div>
        );

      case "speaking":
        return (
          <div>
            <div className="rounded-xl bg-[#f6faff] p-4 text-[14px] leading-7 text-[#4b5870]">
              <PlainText text={String(content.prompt ?? "")} />
            </div>
            <div className="mt-4">
              <p className="label">Аудиоответ</p>
              <VoiceRecorder
                value={String((value as any)?.audio_url ?? "")}
                onChange={(audio_url) => update({ ...(value as any), audio_url })}
                readOnly={readOnly}
              />
            </div>
            <div className="mt-3">
              <p className="label">Комментарий к ответу (необязательно)</p>
              <textarea
                value={String((value as any)?.text ?? "")}
                onChange={(event) => update({ ...(value as any), text: event.target.value })}
                readOnly={readOnly}
                placeholder="Можно добавить заметку..."
                className="textarea min-h-[70px]"
              />
            </div>
          </div>
        );

      case "writing": {
        const text = String((value as any)?.text ?? "");
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const min = Number(content.min_words ?? 0);
        return (
          <div>
            <div className="rounded-xl bg-[#f6faff] p-4 text-[14px] leading-7 text-[#4b5870]">
              <PlainText text={String(content.prompt ?? "")} />
            </div>
            <textarea
              value={text}
              onChange={(event) => update({ ...(value as any), text: event.target.value })}
              readOnly={readOnly}
              placeholder="Напишите ответ..."
              className="textarea mt-3 min-h-[180px]"
            />
            <div className="mt-2 flex items-center justify-between text-[11.5px]">
              <span className={cn(words >= min && min > 0 ? "text-[#159b6c]" : "text-[#9aa4b8]")}>
                {words} слов{min > 0 ? ` · минимум ${min}` : ""}
              </span>
              {!readOnly ? (
                <UploadField
                  value={String((value as any)?.file_url ?? "")}
                  onChange={(file_url) => update({ ...(value as any), file_url })}
                  accept=".pdf,.doc,.docx,.txt,image/*"
                  label="Прикрепить файл"
                  kind="file"
                  compact
                />
              ) : null}
            </div>
          </div>
        );
      }

      case "dialog":
        return (
          <div>
            <p className="text-[14px] font-semibold text-[#35405a]">{String(content.situation ?? "")}</p>
            <div className="mt-4 space-y-2.5">
              {(Array.isArray(content.lines) ? content.lines : []).map(
                (line: any, index: number) => (
                  <div
                    key={index}
                    className={cn(
                      "flex",
                      index % 2 === 0 ? "justify-start" : "justify-end",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-6",
                        index % 2 === 0
                          ? "rounded-bl-md bg-[#f2f6fc] text-[#4b5870]"
                          : "rounded-br-md bg-[#eaf3ff] text-[#2e5f9e]",
                      )}
                    >
                      <p className="mb-0.5 text-[9.5px] font-bold uppercase tracking-wide opacity-60">
                        {line.speaker}
                      </p>
                      {line.text}
                    </div>
                  </div>
                ),
              )}
            </div>
            {content.prompt ? (
              <p className="mt-4 text-[14px] font-semibold text-[#35405a]">{String(content.prompt)}</p>
            ) : null}
            <textarea
              value={String((value as any)?.text ?? "")}
              onChange={(event) => update({ ...(value as any), text: event.target.value })}
              readOnly={readOnly}
              placeholder="Продолжите или составьте диалог..."
              className="textarea mt-3 min-h-[100px]"
            />
          </div>
        );

      case "table": {
        const columns = Array.isArray(content.columns) ? (content.columns as string[]) : [];
        const rows = Array.isArray(content.rows) ? (content.rows as string[][]) : [];
        return (
          <div className="overflow-x-auto rounded-xl border border-[#e8edf6]">
            <table className="w-full min-w-[420px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="bg-[#f6f9fe]">
                  {columns.map((column, index) => (
                    <th key={index} className="border-b border-[#e8edf6] px-3.5 py-2.5 font-bold text-[#3a455f]">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="even:bg-[#fbfcff]">
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="border-b border-[#edf1f8] px-3.5 py-2.5 text-[#5d6982]">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case "vocabulary":
        return (
          <div>
            {content.title ? (
              <h3 className="text-[16px] font-bold text-[#29324a]">{String(content.title)}</h3>
            ) : null}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(Array.isArray(content.terms) ? content.terms : []).map(
                (term: any, index: number) => (
                  <div key={index} className="rounded-xl border border-[#e8edf6] bg-[#fbfcff] p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13.5px] font-bold text-[#2f80ed]">{term.term}</p>
                      <p className="text-[12.5px] font-semibold text-[#4b5870]">{term.translation}</p>
                    </div>
                    {term.example ? (
                      <p className="mt-1.5 text-[11.5px] italic leading-5 text-[#8b96ac]">
                        {term.example}
                      </p>
                    ) : null}
                  </div>
                ),
              )}
            </div>
          </div>
        );

      case "grammar":
        return (
          <div>
            {content.rule ? (
              <div className="rounded-xl border border-[#dceafa] bg-[#f6faff] p-4 text-[13.5px] leading-7 text-[#4b5870]">
                <PlainText text={String(content.rule)} />
              </div>
            ) : null}
            {content.examples ? (
              <div className="mt-3 rounded-xl bg-[#fbfcff] p-3.5 text-[12.5px] leading-6 text-[#65718a]">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aa4b8]">Примеры</p>
                <PlainText text={String(content.examples)} />
              </div>
            ) : null}
            {content.question ? (
              <p className="mt-4 text-[14px] font-semibold text-[#35405a]">{String(content.question)}</p>
            ) : null}
            <textarea
              value={String((value as any)?.text ?? "")}
              onChange={(event) => update({ ...(value as any), text: event.target.value })}
              readOnly={readOnly}
              placeholder="Выполните упражнение..."
              className="textarea mt-3 min-h-[90px]"
            />
          </div>
        );

      default:
        return <MediaPlaceholder label={`Тип задания: ${exerciseTypeLabel(exercise.type)}`} />;
    }
  })();

  return (
    <div>
      {exercise.title ? (
        <h3 className="mb-1 text-[17px] font-bold tracking-[-0.015em] text-[#29324a]">
          {exercise.title}
        </h3>
      ) : null}
      {exercise.instructions ? (
        <p className="mb-4 whitespace-pre-wrap text-[13px] leading-6 text-[#7c879f]">
          {exercise.instructions}
        </p>
      ) : null}
      {body}

      {exercise.hint ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setHintOpen((value) => !value)}
            className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#b9740f] hover:text-[#9a5d08]"
          >
            <Lightbulb size={13} /> {hintOpen ? "Скрыть подсказку" : "Показать подсказку"}
            <ChevronDown size={12} className={cn("transition", hintOpen && "rotate-180")} />
          </button>
          {hintOpen ? (
            <p className="mt-2 rounded-lg bg-[#fff9ef] px-3 py-2 text-[12px] leading-5 text-[#946519]">
              {exercise.hint}
            </p>
          ) : null}
        </div>
      ) : null}

      {result && (result.pointsAwarded !== null || result.teacherComment) ? (
        <div
          className={cn(
            "mt-4 rounded-xl border p-3.5 text-[12.5px]",
            result.isCorrect === true
              ? "border-[#c8f0df] bg-[#f2fdf8] text-[#15805d]"
              : result.isCorrect === false
                ? "border-[#ffd4d9] bg-[#fff7f8] text-[#b33f4c]"
                : "border-[#e8edf6] bg-[#fbfcff] text-[#5d6982]",
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.isCorrect === true ? (
              <CheckCircle2 size={15} />
            ) : result.isCorrect === false ? (
              <XCircle size={15} />
            ) : (
              <Info size={15} />
            )}
            {result.pointsAwarded !== null && result.pointsAwarded !== undefined
              ? `${result.pointsAwarded} из ${result.maxPoints ?? exercise.points} б.`
              : "Ожидает проверки"}
          </div>
          {result.teacherComment ? (
            <p className="mt-1.5 whitespace-pre-wrap leading-5">{result.teacherComment}</p>
          ) : null}
        </div>
      ) : null}

      {showCorrect && correctText ? (
        <div className="mt-4 rounded-xl border border-[#c8f0df] bg-[#f2fdf8] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#15805d]">
            <CheckCircle2 size={13} /> Правильный ответ
          </p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-[#356b5b]">{correctText}</p>
        </div>
      ) : null}
    </div>
  );
}

function PlainText({ text }: { text: string }) {
  if (!text) return <p className="text-[13px] text-[#a6b0c2]">Текст не добавлен</p>;
  return (
    <>
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-wrap">
          {paragraph}
        </p>
      ))}
    </>
  );
}

function MediaPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex min-h-[120px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#dce5f2] bg-[#fbfcff] text-[#a6b0c2]">
      <Plus size={22} />
      <p className="mt-1 text-[12px]">{label}</p>
    </div>
  );
}

export function answerIsAnswered(value: unknown) {
  return !answerIsEmpty(value);
}

export function isAnswerCorrect(
  exercise: CardExercise,
  value: unknown,
): boolean | null {
  const content = exercise.content as any;
  const correct = exercise.correct as any;
  switch (exercise.type) {
    case "single_choice":
      return Number(value) === Number(correct.index);
    case "multiple_choice": {
      const selected = Array.isArray(value) ? (value as number[]).map(Number).sort((a, b) => a - b) : [];
      const expected = Array.isArray(correct.indexes)
        ? (correct.indexes as number[]).map(Number).sort((a, b) => a - b)
        : [];
      return selected.length === expected.length && selected.every((item, index) => item === expected[index]);
    }
    case "text_input":
    case "translation": {
      const accepted = Array.isArray(correct.accepted) ? correct.accepted : [];
      return accepted.map(normalizeText).includes(normalizeText(value));
    }
    case "fill_blank": {
      const blanks = Array.isArray(correct.blanks) ? correct.blanks : [];
      return blanks.every((variants: unknown, index: number) =>
        (Array.isArray(variants) ? variants : []).map(normalizeText).includes(
          normalizeText(Array.isArray(value) ? value[index] : ""),
        ),
      );
    }
    case "matching":
    case "word_image": {
      const pairs = Array.isArray(content.pairs) ? content.pairs : [];
      const mapping = value && typeof value === "object" ? (value as Record<string, string>) : {};
      return pairs.every((pair: any) => normalizeText(mapping[pair.left]) === normalizeText(pair.right));
    }
    case "ordering":
    case "drag_words": {
      const items = Array.isArray(content.items) ? content.items : [];
      return (
        Array.isArray(value) &&
        value.length === items.length &&
        items.every((item: string, index: number) => normalizeText(value[index]) === normalizeText(item))
      );
    }
    default:
      return null;
  }
}
