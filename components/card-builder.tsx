"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Layers3,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  CARD_TYPES,
  EXERCISE_TYPES,
  LEVELS,
  exerciseTypeLabel,
  type CardExercise,
  type CardType,
  type CardWithContent,
  type ExerciseType,
  type Level,
} from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { CardCover, PRESET_COVERS } from "@/components/card-visuals";
import { UploadField } from "@/components/ui/upload-field";
import { Modal } from "@/components/ui/modal";
import { ExerciseView } from "@/components/exercise-view";
import { StudentPlayer } from "@/components/student/student-player";

interface DraftExercise {
  key: string;
  id?: string;
  type: ExerciseType;
  title: string;
  instructions: string;
  content: any;
  correct: any;
  hint: string;
  points: number;
}

interface DraftSection {
  key: string;
  id?: string;
  title: string;
  description: string;
  exercises: DraftExercise[];
}

function makeExercise(type: ExerciseType): DraftExercise {
  let content: any = {};
  let correct: any = {};
  switch (type) {
    case "text":
      content = { body: "" };
      break;
    case "image":
    case "video":
    case "audio":
      content = { url: "", caption: "" };
      break;
    case "link":
      content = { url: "", label: "", description: "" };
      break;
    case "file":
      content = { url: "", label: "" };
      break;
    case "single_choice":
      content = { question: "", options: ["", ""] };
      correct = { index: 0 };
      break;
    case "multiple_choice":
      content = { question: "", options: ["", ""] };
      correct = { indexes: [] };
      break;
    case "text_input":
      content = { question: "", placeholder: "Введите ответ..." };
      correct = { accepted: [] };
      break;
    case "fill_blank":
      content = { text: "", question: "" };
      correct = { blanks: [] };
      break;
    case "matching":
      content = { question: "Соедините пары", pairs: [{ left: "", right: "" }, { left: "", right: "" }] };
      break;
    case "word_image":
      content = {
        question: "Соедините слово и картинку",
        pairs: [{ left: "", right: "", image: "" }, { left: "", right: "", image: "" }],
      };
      break;
    case "drag_words":
      content = { prompt: "Соберите предложение из слов", items: ["", ""] };
      break;
    case "ordering":
      content = { prompt: "Расставьте предложения в правильном порядке", items: ["", ""] };
      break;
    case "translation":
      content = { source: "" };
      correct = { accepted: [] };
      break;
    case "reading":
      content = { title: "", passage: "", question: "" };
      break;
    case "listening":
      content = { url: "", question: "" };
      break;
    case "speaking":
      content = { prompt: "" };
      correct = { sample: "" };
      break;
    case "writing":
      content = { prompt: "", min_words: 80 };
      correct = { sample: "" };
      break;
    case "dialog":
      content = {
        situation: "",
        lines: [{ speaker: "A", text: "" }, { speaker: "B", text: "" }],
        prompt: "",
      };
      break;
    case "table":
      content = { title: "", columns: ["Колонка 1", "Колонка 2"], rows: [["", ""]] };
      break;
    case "vocabulary":
      content = { title: "", terms: [{ term: "", translation: "", example: "" }] };
      break;
    case "grammar":
      content = { rule: "", examples: "", question: "" };
      correct = { sample: "" };
      break;
  }
  return {
    key: uid(),
    type,
    title: exerciseTypeLabel(type),
    instructions: "",
    content,
    correct,
    hint: "",
    points: 1,
  };
}

function fromCard(card: CardWithContent | null): DraftSection[] {
  if (!card) return [];
  return card.sections.map((section) => ({
    key: section.id,
    id: section.id,
    title: section.title,
    description: section.description,
    exercises: section.exercises.map((exercise) => ({
      key: exercise.id,
      id: exercise.id,
      type: exercise.type,
      title: exercise.title,
      instructions: exercise.instructions,
      content: exercise.content,
      correct: exercise.correct,
      hint: exercise.hint,
      points: exercise.points,
    })),
  }));
}

export function CardBuilder({
  card,
  initialType = "lesson",
  saved = false,
}: {
  card: CardWithContent | null;
  initialType?: CardType;
  saved?: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(card?.title ?? "");
  const [description, setDescription] = useState(card?.description ?? "");
  const [cover, setCover] = useState(card?.cover_url ?? "");
  const [level, setLevel] = useState<Level>((card?.level as Level) ?? "A1");
  const [type, setType] = useState<CardType>((card?.type as CardType) ?? initialType);
  const [status, setStatus] = useState<"draft" | "published">(card?.status ?? "draft");
  const [sections, setSections] = useState<DraftSection[]>(() => fromCard(card));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(saved ? "Изменения сохранены" : "");
  const [dirty, setDirty] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addToSection, setAddToSection] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ sectionKey: string; exerciseKey: string } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const draftCard = useMemo<CardWithContent>(() => {
    return {
      id: card?.id ?? "preview-draft",
      teacher_id: card?.teacher_id ?? "teacher",
      title: title || "Без названия",
      description: description || "",
      cover_url: cover || "",
      level,
      type,
      status: "draft",
      created_at: card?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
      sections: sections.map((section, sIndex) => ({
        id: section.id ?? section.key,
        card_id: card?.id ?? "preview-draft",
        title: section.title || `Секция ${sIndex + 1}`,
        description: section.description || "",
        position: sIndex,
        exercises: section.exercises.map((exercise, eIndex) => ({
          id: exercise.id ?? exercise.key,
          section_id: section.id ?? section.key,
          type: exercise.type,
          title: exercise.title || `Задание ${eIndex + 1}`,
          instructions: exercise.instructions || "",
          content: exercise.content ?? {},
          correct: exercise.correct ?? {},
          hint: exercise.hint || "",
          points: exercise.points || 1,
          position: eIndex,
          created_at: new Date().toISOString(),
        })),
      })),
    };
  }, [card, title, description, cover, level, type, sections]);

  const exerciseCount = sections.reduce((sum, section) => sum + section.exercises.length, 0);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  function touch() {
    setDirty(true);
    setNotice("");
  }

  function patchSection(key: string, patch: Partial<DraftSection>) {
    setSections((current) =>
      current.map((section) => (section.key === key ? { ...section, ...patch } : section)),
    );
    touch();
  }

  function addSection() {
    setSections((current) => [
      ...current,
      {
        key: uid(),
        title: `Секция ${current.length + 1}`,
        description: "",
        exercises: [],
      },
    ]);
    touch();
  }

  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    touch();
  }

  function deleteSection(key: string) {
    setSections((current) => current.filter((section) => section.key !== key));
    touch();
  }

  function addExercise(sectionKey: string, exerciseType: ExerciseType) {
    const exercise = makeExercise(exerciseType);
    setSections((current) =>
      current.map((section) =>
        section.key === sectionKey
          ? { ...section, exercises: [...section.exercises, exercise] }
          : section,
      ),
    );
    setPickerOpen(false);
    setAddToSection(null);
    setEditing({ sectionKey, exerciseKey: exercise.key });
    touch();
  }

  function patchExercise(sectionKey: string, exerciseKey: string, patch: Partial<DraftExercise>) {
    setSections((current) =>
      current.map((section) =>
        section.key === sectionKey
          ? {
              ...section,
              exercises: section.exercises.map((exercise) =>
                exercise.key === exerciseKey ? { ...exercise, ...patch } : exercise,
              ),
            }
          : section,
      ),
    );
    touch();
  }

  function deleteExercise(sectionKey: string, exerciseKey: string) {
    setSections((current) =>
      current.map((section) =>
        section.key === sectionKey
          ? { ...section, exercises: section.exercises.filter((exercise) => exercise.key !== exerciseKey) }
          : section,
      ),
    );
    touch();
  }

  function moveExercise(sectionKey: string, index: number, direction: -1 | 1) {
    setSections((current) =>
      current.map((section) => {
        if (section.key !== sectionKey) return section;
        const next = [...section.exercises];
        const target = index + direction;
        if (target < 0 || target >= next.length) return section;
        [next[index], next[target]] = [next[target], next[index]];
        return { ...section, exercises: next };
      }),
    );
    touch();
  }

  async function save() {
    setError("");
    if (title.trim().length < 2) {
      setError("Введите название карточки");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (status === "published" && sections.length === 0) {
      setError("Для публикации добавьте хотя бы одну секцию");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        cover_url: cover,
        level,
        type,
        status,
        sections: sections.map((section) => ({
          id: section.id,
          title: section.title,
          description: section.description,
          exercises: section.exercises.map((exercise) => ({
            id: exercise.id,
            type: exercise.type,
            title: exercise.title,
            instructions: exercise.instructions,
            content: exercise.content,
            correct: exercise.correct,
            hint: exercise.hint,
            points: exercise.points,
          })),
        })),
      };
      const response = await fetch(
        card ? `/api/teacher/cards/${card.id}` : "/api/teacher/cards",
        {
          method: card ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Не удалось сохранить карточку");
      setDirty(false);
      window.location.href = `/teacher/cards/${data.id}/edit?saved=1`;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  }

  const editingExercise = useMemo(() => {
    if (!editing) return null;
    const section = sections.find((item) => item.key === editing.sectionKey);
    const exercise = section?.exercises.find((item) => item.key === editing.exerciseKey);
    return section && exercise ? { section, exercise } : null;
  }, [editing, sections]);

  return (
    <div className="pb-24">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href="/teacher/cards" className="btn btn-secondary btn-icon" aria-label="Назад">
            <ArrowLeft size={17} />
          </Link>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
              {card ? "Редактирование карточки" : "Новая карточка"}
            </p>
            <h1 className="text-[22px] font-extrabold tracking-[-0.035em] text-[#1e253a]">
              {title || "Без названия"}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <span className="badge badge-amber">Есть несохранённые изменения</span>
          ) : notice ? (
            <span className="badge badge-green">
              <Check size={12} /> {notice}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="btn btn-secondary btn-sm"
            title="Интерактивный предпросмотр карточки"
          >
            <Eye size={15} /> Предпросмотр
          </button>
          <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm">
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? "Сохраняем..." : "Сохранить"}
          </button>
        </div>
      </div>

      {error ? <div className="form-error mb-4">{error}</div> : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="card p-5">
            <label className="label" htmlFor="card-title">Название карточки</label>
            <input
              id="card-title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                touch();
              }}
              placeholder="Например: Unit 1 — Personal Information"
              className="input h-[46px] text-[15px] font-semibold"
            />
            <label className="label mt-4" htmlFor="card-description">Описание</label>
            <textarea
              id="card-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                touch();
              }}
              placeholder="Коротко расскажите, чему посвящена карточка..."
              className="textarea min-h-[90px]"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="section-heading">Секции и задания</h2>
              <p className="mt-0.5 text-[12px] text-[#929cb0]">
                {sections.length} секций · {exerciseCount} заданий
              </p>
            </div>
            <button type="button" onClick={addSection} className="btn btn-soft btn-sm">
              <Plus size={15} /> Добавить секцию
            </button>
          </div>

          {sections.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <Layers3 size={24} />
              </span>
              <h3 className="text-[15px] font-bold text-[#29324a]">Пока нет секций</h3>
              <p className="mt-1.5 max-w-sm text-center text-[12.5px] leading-6 text-[#818ba3]">
                Добавьте первую секцию — например, Presentation или Vocabulary —
                и наполните её заданиями.
              </p>
              <button type="button" onClick={addSection} className="btn btn-primary btn-sm mt-4">
                <Plus size={15} /> Создать секцию
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {sections.map((section, sectionIndex) => (
                <div key={section.key} className="card overflow-hidden">
                  <div className="flex items-start gap-2 border-b border-[#edf1f8] bg-[#fbfcff] p-3.5">
                    <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf3ff] text-[11px] font-bold text-[#2f80ed]">
                      {sectionIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <input
                        value={section.title}
                        onChange={(event) => patchSection(section.key, { title: event.target.value })}
                        className="w-full border-0 bg-transparent p-0 text-[14px] font-bold text-[#29324a] outline-none placeholder:text-[#a6b0c2]"
                        placeholder="Название секции"
                      />
                      <input
                        value={section.description}
                        onChange={(event) => patchSection(section.key, { description: event.target.value })}
                        className="mt-0.5 w-full border-0 bg-transparent p-0 text-[11.5px] text-[#8b96ac] outline-none placeholder:text-[#b8c1d1]"
                        placeholder="Описание секции (необязательно)"
                      />
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveSection(sectionIndex, -1)}
                        disabled={sectionIndex === 0}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#9aa4b8] hover:bg-[#f0f4fb] disabled:opacity-30"
                        aria-label="Секция выше"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(sectionIndex, 1)}
                        disabled={sectionIndex === sections.length - 1}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#9aa4b8] hover:bg-[#f0f4fb] disabled:opacity-30"
                        aria-label="Секция ниже"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Удалить секцию «${section.title}» и все её задания?`)) {
                            deleteSection(section.key);
                          }
                        }}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]"
                        aria-label="Удалить секцию"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 p-3.5">
                    {section.exercises.map((exercise, exerciseIndex) => (
                      <div
                        key={exercise.key}
                        className="group flex items-center gap-2 rounded-xl border border-[#edf1f8] bg-white p-2.5 transition hover:border-[#d7e5f8]"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#f4f7fc] text-[10.5px] font-bold text-[#7c879f]">
                          {exerciseIndex + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[12.5px] font-bold text-[#3a455f]">
                              {exercise.title || exerciseTypeLabel(exercise.type)}
                            </p>
                            <span className="badge badge-gray shrink-0">{exerciseTypeLabel(exercise.type)}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[10.5px] text-[#9aa4b8]">
                            {exercise.instructions || "Без инструкции"} · {exercise.points} б.
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 opacity-70 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => moveExercise(section.key, exerciseIndex, -1)}
                            disabled={exerciseIndex === 0}
                            className="grid h-7 w-7 place-items-center rounded-lg text-[#9aa4b8] hover:bg-[#f0f4fb] disabled:opacity-30"
                            aria-label="Задание выше"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveExercise(section.key, exerciseIndex, 1)}
                            disabled={exerciseIndex === section.exercises.length - 1}
                            className="grid h-7 w-7 place-items-center rounded-lg text-[#9aa4b8] hover:bg-[#f0f4fb] disabled:opacity-30"
                            aria-label="Задание ниже"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({ sectionKey: section.key, exerciseKey: exercise.key })
                            }
                            className="grid h-7 w-7 place-items-center rounded-lg text-[#2f80ed] hover:bg-[#eaf3ff]"
                            aria-label="Редактировать"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm("Удалить задание?")) {
                                deleteExercise(section.key, exercise.key);
                              }
                            }}
                            className="grid h-7 w-7 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]"
                            aria-label="Удалить"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setAddToSection(section.key);
                        setPickerOpen(true);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d7e2f2] py-2.5 text-[12px] font-semibold text-[#7c879f] transition hover:border-[#9bc9ff] hover:bg-[#f7fbff] hover:text-[#2f80ed]"
                    >
                      <Plus size={14} /> Добавить задание
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="text-[13.5px] font-bold text-[#29324a]">Обложка</h3>
            <div className="mt-3">
              <CardCover
                cover={cover}
                type={type}
                level={level}
                className="h-[150px] rounded-xl"
                iconSize={30}
              />
            </div>
            <div className="mt-3">
              <UploadField
                value={cover}
                onChange={(url) => {
                  setCover(url);
                  touch();
                }}
                label="Загрузить свою обложку"
                help="PNG, JPG, WEBP до 20 МБ"
                kind="image"
                compact
              />
            </div>
            <div className="mt-3 border-t border-[#edf1f8] pt-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#5a6782]">Или выберите тему:</p>
                {cover ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCover("");
                      touch();
                    }}
                    className="text-[10px] font-semibold text-[#c04353] hover:underline"
                  >
                    Сбросить
                  </button>
                ) : null}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {PRESET_COVERS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCover(preset.id);
                      touch();
                    }}
                    className={cn(
                      "rounded-lg p-2 text-left text-[10px] font-bold text-white transition bg-gradient-to-br shadow-xs",
                      preset.gradient,
                      cover === preset.id
                        ? "ring-2 ring-[#2f80ed] ring-offset-1 scale-[1.02]"
                        : "opacity-85 hover:opacity-100",
                    )}
                  >
                    <p className="truncate leading-tight">{preset.title}</p>
                    <p className="text-[8px] opacity-75 truncate">{preset.accent}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-[13.5px] font-bold text-[#29324a]">Тип карточки</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {CARD_TYPES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setType(item.value);
                    touch();
                  }}
                  className={cn(
                    "rounded-xl border p-2.5 text-left transition",
                    type === item.value
                      ? "border-[#9bc9ff] bg-[#f2f8ff] text-[#2470cf]"
                      : "border-[#e8edf6] text-[#65718a] hover:border-[#cfdcf0]",
                  )}
                >
                  <span className="block text-[11.5px] font-bold">{item.label}</span>
                  <span className="mt-0.5 block text-[9.5px] leading-4 opacity-70">{item.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <label className="label" htmlFor="card-level">Уровень английского</label>
            <select
              id="card-level"
              value={level}
              onChange={(event) => {
                setLevel(event.target.value as Level);
                touch();
              }}
              className="select"
            >
              {LEVELS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.value} — {item.label}
                </option>
              ))}
            </select>

            <label className="label mt-4">Статус</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setStatus("draft");
                  touch();
                }}
                className={cn(
                  "rounded-xl border px-3 py-2 text-[12px] font-semibold transition",
                  status === "draft"
                    ? "border-[#d5ddeb] bg-[#f4f7fc] text-[#5d6982]"
                    : "border-[#e8edf6] text-[#9aa4b8]",
                )}
              >
                Черновик
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatus("published");
                  touch();
                }}
                className={cn(
                  "rounded-xl border px-3 py-2 text-[12px] font-semibold transition",
                  status === "published"
                    ? "border-[#bce9d8] bg-[#effcf6] text-[#15805d]"
                    : "border-[#e8edf6] text-[#9aa4b8]",
                )}
              >
                Опубликована
              </button>
            </div>
            <p className="mt-2 text-[10.5px] leading-5 text-[#9aa4b8]">
              Назначать ученикам можно только опубликованные карточки.
            </p>
          </div>

          <div className="rounded-2xl border border-[#dceafa] bg-[#f6faff] p-4">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#2e5f9e]">
              <Sparkles size={15} /> Совет
            </div>
            <p className="mt-1.5 text-[11.5px] leading-5 text-[#6d86a6]">
              Секции можно переименовывать и менять местами. Внутри одной секции
              может быть любое количество заданий.
            </p>
          </div>
        </aside>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#e8edf6] bg-white/90 px-4 py-3 backdrop-blur lg:left-[256px]">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-0 lg:px-8">
          <div className="hidden text-[11.5px] text-[#9aa4b8] sm:block">
            {sections.length} секций · {exerciseCount} заданий
            {dirty ? " · не сохранено" : ""}
          </div>
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <Link href="/teacher/cards" className="btn btn-secondary btn-sm">Отмена</Link>
            <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? "Сохраняем..." : "Сохранить карточку"}
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={pickerOpen}
        onClose={() => {
          setPickerOpen(false);
          setAddToSection(null);
        }}
        title="Добавить задание"
        description="Выберите тип задания. Его можно будет настроить сразу после добавления."
        size="lg"
      >
        <ExerciseTypePicker onPick={(exerciseType) => {
          if (addToSection) addExercise(addToSection, exerciseType);
        }} />
      </Modal>

      {previewOpen ? (
        <Modal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title="Интерактивный предпросмотр карточки"
          description="Вы можете пройти карточку и проверить работу заданий точно так же, как её увидит ученик."
          size="xl"
          footer={
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              {card ? (
                <Link
                  href={`/teacher/cards/${card.id}/preview`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <Eye size={14} /> Открыть на отдельной вкладке
                </Link>
              ) : (
                <span className="text-[11.5px] text-[#7c879f]">
                  (Сохраните карточку, чтобы назначить её или открыть прямую ссылку)
                </span>
              )}
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="btn btn-primary btn-sm"
              >
                Закрыть предпросмотр
              </button>
            </div>
          }
        >
          <div className="max-h-[75vh] overflow-y-auto px-1 py-2">
            <StudentPlayer
              card={draftCard}
              assignmentStudentId="preview"
              initialAnswers={{}}
              submission={null}
              locked={false}
              showCorrect={true}
              allowRetry={true}
              allowEditAfterReview={true}
              allowSubmission={false}
              dueAt={null}
              results={{}}
              preview={true}
              backHref="#"
            />
          </div>
        </Modal>
      ) : null}

      {editingExercise ? (
        <ExerciseEditorModal
          exercise={editingExercise.exercise}
          onClose={() => setEditing(null)}
          onChange={(patch) =>
            patchExercise(editingExercise.section.key, editingExercise.exercise.key, patch)
          }
          onDelete={() => {
            if (window.confirm("Удалить это задание?")) {
              deleteExercise(editingExercise.section.key, editingExercise.exercise.key);
              setEditing(null);
            }
          }}
        />
      ) : null}
    </div>
  );
}

function ExerciseTypePicker({ onPick }: { onPick: (type: ExerciseType) => void }) {
  const groups = Array.from(new Set(EXERCISE_TYPES.map((item) => item.group)));
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">{group}</p>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {EXERCISE_TYPES.filter((item) => item.group === group).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onPick(item.value)}
                className="rounded-xl border border-[#e8edf6] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#9bc9ff] hover:bg-[#f7fbff] hover:shadow-sm"
              >
                <span className="block text-[12px] font-bold text-[#3a455f]">{item.label}</span>
                <span className="mt-0.5 block text-[10px] text-[#9aa4b8]">
                  {item.autoGraded ? "Автопроверка" : "Проверяет учитель"}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ExerciseEditorModal({
  exercise,
  onClose,
  onChange,
  onDelete,
}: {
  exercise: DraftExercise;
  onClose: () => void;
  onChange: (patch: Partial<DraftExercise>) => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<"content" | "preview">("content");
  const content = exercise.content as any;
  const correct = exercise.correct as any;
  const patchContent = (patch: Record<string, unknown>) =>
    onChange({ content: { ...content, ...patch } });
  const patchCorrect = (patch: Record<string, unknown>) =>
    onChange({ correct: { ...correct, ...patch } });

  const previewExercise: CardExercise = {
    id: exercise.id ?? "preview",
    section_id: "preview",
    type: exercise.type,
    title: exercise.title,
    instructions: exercise.instructions,
    content: exercise.content,
    correct: exercise.correct,
    hint: exercise.hint,
    points: exercise.points,
    position: 0,
    created_at: new Date().toISOString(),
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Задание · ${exerciseTypeLabel(exercise.type)}`}
      description="Настройте содержание, правильные ответы и количество баллов."
      size="lg"
      footer={
        <>
          <button type="button" onClick={onDelete} className="btn btn-danger btn-sm mr-auto">
            <Trash2 size={14} /> Удалить
          </button>
          <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
            <Check size={14} /> Готово
          </button>
        </>
      }
    >
      <div className="mb-4 flex gap-1 rounded-xl bg-[#f4f7fc] p-1">
        <button
          type="button"
          onClick={() => setTab("content")}
          className={cn(
            "flex-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition",
            tab === "content" ? "bg-white text-[#2f80ed] shadow-sm" : "text-[#7c879f]",
          )}
        >
          Настройки
        </button>
        <button
          type="button"
          onClick={() => setTab("preview")}
          className={cn(
            "flex-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition",
            tab === "preview" ? "bg-white text-[#2f80ed] shadow-sm" : "text-[#7c879f]",
          )}
        >
          Предпросмотр
        </button>
      </div>

      {tab === "preview" ? (
        <div className="rounded-2xl border border-[#edf1f8] bg-white p-5">
          <ExerciseView exercise={previewExercise} value={undefined} readOnly showCorrect={false} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
            <div>
              <label className="label">Название задания</label>
              <input
                value={exercise.title}
                onChange={(event) => onChange({ title: event.target.value })}
                className="input"
                placeholder="Например: Vocabulary check"
              />
            </div>
            <div>
              <label className="label">Баллы</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={exercise.points}
                onChange={(event) => onChange({ points: Number(event.target.value) })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Инструкция для ученика</label>
            <textarea
              value={exercise.instructions}
              onChange={(event) => onChange({ instructions: event.target.value })}
              className="textarea min-h-[70px]"
              placeholder="Например: Choose the correct answer."
            />
          </div>

          <div className="rounded-xl border border-[#edf1f8] bg-[#fbfcff] p-4">
            <p className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#a2abbd]">
              Содержание
            </p>
            <ExerciseFields
              type={exercise.type}
              content={content}
              correct={correct}
              patchContent={patchContent}
              patchCorrect={patchCorrect}
            />
          </div>

          <div>
            <label className="label">Подсказка (необязательно)</label>
            <input
              value={exercise.hint}
              onChange={(event) => onChange({ hint: event.target.value })}
              className="input"
              placeholder="Небольшая подсказка для ученика"
            />
          </div>

          {["speaking", "writing", "grammar", "reading", "listening", "dialog"].includes(exercise.type) ? (
            <div>
              <label className="label">Пример ответа / критерии (необязательно)</label>
              <textarea
                value={String(correct.sample ?? "")}
                onChange={(event) => patchCorrect({ sample: event.target.value })}
                className="textarea min-h-[70px]"
                placeholder="Что учитель ожидает увидеть"
              />
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}

function ExerciseFields({
  type,
  content,
  correct,
  patchContent,
  patchCorrect,
}: {
  type: ExerciseType;
  content: any;
  correct: any;
  patchContent: (patch: Record<string, unknown>) => void;
  patchCorrect: (patch: Record<string, unknown>) => void;
}) {
  const options: string[] = Array.isArray(content.options) ? content.options : [];
  const pairs: any[] = Array.isArray(content.pairs) ? content.pairs : [];
  const items: string[] = Array.isArray(content.items) ? content.items : [];
  const accepted: string[] = Array.isArray(correct.accepted) ? correct.accepted : [];
  const blanks: string[][] = Array.isArray(correct.blanks) ? correct.blanks : [];

  const field = (label: string, value: string, onChange: (value: string) => void, placeholder = "", textarea = false) => (
    <div>
      <label className="label">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} className="textarea" placeholder={placeholder} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} className="input" placeholder={placeholder} />
      )}
    </div>
  );

  switch (type) {
    case "text":
      return (
        <div>
          <label className="label">Текст</label>
          <textarea
            value={String(content.body ?? "")}
            onChange={(event) => patchContent({ body: event.target.value })}
            className="textarea min-h-[180px]"
            placeholder="Введите учебный текст. Пустые строки разделяют абзацы."
          />
        </div>
      );

    case "image":
    case "video":
    case "audio":
      return (
        <div className="space-y-3">
          <div>
            <label className="label">
              {type === "image" ? "Изображение" : type === "video" ? "Видео" : "Аудио"}
            </label>
            <UploadField
              value={String(content.url ?? "")}
              onChange={(url) => patchContent({ url })}
              accept={type === "image" ? "image/*" : type === "video" ? "video/*" : "audio/*"}
              kind={type}
              label={type === "image" ? "Загрузить изображение" : type === "video" ? "Загрузить видео" : "Загрузить аудио"}
              help="Файл до 20 МБ"
            />
          </div>
          {field("Подпись", String(content.caption ?? ""), (caption) => patchContent({ caption }), "Необязательная подпись")}
        </div>
      );

    case "link":
      return (
        <div className="space-y-3">
          {field("Ссылка", String(content.url ?? ""), (url) => patchContent({ url }), "https://...")}
          {field("Название ссылки", String(content.label ?? ""), (label) => patchContent({ label }), "Например: British Council")}
          {field("Описание", String(content.description ?? ""), (description) => patchContent({ description }), "Что находится по ссылке", true)}
        </div>
      );

    case "file":
      return (
        <div className="space-y-3">
          <div>
            <label className="label">Файл для ученика</label>
            <UploadField
              value={String(content.url ?? "")}
              onChange={(url) => patchContent({ url })}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,image/*"
              kind="file"
              label="Загрузить файл"
              help="PDF, DOCX, PPTX, изображения или архив"
            />
          </div>
          {field("Подпись к файлу", String(content.label ?? ""), (label) => patchContent({ label }), "Например: Рабочий лист")}
        </div>
      );

    case "single_choice":
    case "multiple_choice":
      return (
        <div className="space-y-3">
          {field("Вопрос", String(content.question ?? ""), (question) => patchContent({ question }), "Введите вопрос", true)}
          <div>
            <label className="label">Варианты ответа</label>
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  {type === "single_choice" ? (
                    <button
                      type="button"
                      onClick={() => patchCorrect({ index })}
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full border",
                        Number(correct.index) === index
                          ? "border-[#2f80ed] bg-[#2f80ed] text-white"
                          : "border-[#d5ddeb] text-transparent",
                      )}
                      aria-label="Правильный ответ"
                    >
                      <Check size={13} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const indexes = Array.isArray(correct.indexes) ? correct.indexes : [];
                        patchCorrect({
                          indexes: indexes.includes(index)
                            ? indexes.filter((item: number) => item !== index)
                            : [...indexes, index],
                        });
                      }}
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-md border",
                        (Array.isArray(correct.indexes) ? correct.indexes : []).includes(index)
                          ? "border-[#2f80ed] bg-[#2f80ed] text-white"
                          : "border-[#d5ddeb] text-transparent",
                      )}
                      aria-label="Правильный ответ"
                    >
                      <Check size={13} />
                    </button>
                  )}
                  <input
                    value={option}
                    onChange={(event) => {
                      const next = [...options];
                      next[index] = event.target.value;
                      patchContent({ options: next });
                    }}
                    className="input h-9"
                    placeholder={`Вариант ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => patchContent({ options: options.filter((_, itemIndex) => itemIndex !== index) })}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]"
                    aria-label="Удалить вариант"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patchContent({ options: [...options, ""] })}
              className="btn btn-soft btn-sm mt-2"
            >
              <Plus size={14} /> Добавить вариант
            </button>
            <p className="mt-2 text-[10.5px] text-[#9aa4b8]">
              {type === "single_choice" ? "Отметьте один правильный вариант." : "Отметьте все правильные варианты."}
            </p>
          </div>
        </div>
      );

    case "text_input":
    case "translation":
      return (
        <div className="space-y-3">
          {type === "text_input"
            ? field("Вопрос", String(content.question ?? ""), (question) => patchContent({ question }), "Введите вопрос", true)
            : field("Фраза для перевода", String(content.source ?? ""), (source) => patchContent({ source }), "Введите фразу на английском", true)}
          {field(
            "Допустимые ответы (через |)",
            accepted.join(" | "),
            (value) =>
              patchCorrect({
                accepted: value.split("|").map((item) => item.trim()).filter(Boolean),
              }),
            "answer one | answer two",
          )}
          {type === "text_input"
            ? field("Плейсхолдер", String(content.placeholder ?? ""), (placeholder) => patchContent({ placeholder }), "Введите ответ...")
            : null}
        </div>
      );

    case "fill_blank": {
      const text = String(content.text ?? "");
      const count = (text.match(/___/g) ?? []).length;
      return (
        <div className="space-y-3">
          <div>
            <label className="label">Текст с пропусками</label>
            <textarea
              value={text}
              onChange={(event) => {
                const nextText = event.target.value;
                const nextCount = (nextText.match(/___/g) ?? []).length;
                const nextBlanks = Array.from({ length: nextCount }, (_, index) => blanks[index] ?? []);
                patchContent({ text: nextText });
                patchCorrect({ blanks: nextBlanks });
              }}
              className="textarea min-h-[130px]"
              placeholder="I ___ a student. She ___ from Spain."
            />
            <p className="field-help">Используйте три подчёркивания ___ для каждого пропуска.</p>
          </div>
          <div>
            <label className="label">Правильные ответы ({count} пропусков)</label>
            <div className="space-y-2">
              {Array.from({ length: count }, (_, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf3ff] text-[10px] font-bold text-[#2f80ed]">
                    {index + 1}
                  </span>
                  <input
                    value={(blanks[index] ?? []).join(" / ")}
                    onChange={(event) => {
                      const next = Array.from({ length: count }, (_, blankIndex) => blanks[blankIndex] ?? []);
                      next[index] = event.target.value.split("/").map((item) => item.trim()).filter(Boolean);
                      patchCorrect({ blanks: next });
                    }}
                    className="input h-9"
                    placeholder="вариант 1 / вариант 2"
                  />
                </div>
              ))}
              {count === 0 ? <p className="text-[11.5px] text-[#9aa4b8]">Добавьте пропуски в текст.</p> : null}
            </div>
          </div>
        </div>
      );
    }

    case "matching":
    case "word_image":
      return (
        <div className="space-y-3">
          {field("Задание", String(content.question ?? ""), (question) => patchContent({ question }), "Соедините пары")}
          <div className="space-y-2">
            {pairs.map((pair, index) => (
              <div key={index} className="rounded-xl border border-[#e8edf6] bg-white p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={pair.left ?? ""}
                    onChange={(event) => {
                      const next = [...pairs];
                      next[index] = { ...next[index], left: event.target.value };
                      patchContent({ pairs: next });
                    }}
                    className="input h-9"
                    placeholder="Слово / левая часть"
                  />
                  <input
                    value={pair.right ?? ""}
                    onChange={(event) => {
                      const next = [...pairs];
                      next[index] = { ...next[index], right: event.target.value };
                      patchContent({ pairs: next });
                    }}
                    className="input h-9"
                    placeholder="Перевод / правая часть"
                  />
                </div>
                {type === "word_image" ? (
                  <div className="mt-2">
                    <UploadField
                      value={String(pair.image ?? "")}
                      onChange={(image) => {
                        const next = [...pairs];
                        next[index] = { ...next[index], image };
                        patchContent({ pairs: next });
                      }}
                      label="Картинка для пары"
                      kind="image"
                      compact
                    />
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => patchContent({ pairs: pairs.filter((_, itemIndex) => itemIndex !== index) })}
                  className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#d45160]"
                >
                  <Trash2 size={11} /> Удалить пару
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patchContent({ pairs: [...pairs, { left: "", right: "", image: "" }] })}
            className="btn btn-soft btn-sm"
          >
            <Plus size={14} /> Добавить пару
          </button>
          <p className="text-[10.5px] text-[#9aa4b8]">Правильные пары определяются по совпадению левой и правой частей.</p>
        </div>
      );

    case "drag_words":
    case "ordering":
      return (
        <div className="space-y-3">
          {field("Задание", String(content.prompt ?? ""), (prompt) => patchContent({ prompt }), "Введите инструкцию", true)}
          <div>
            <label className="label">Элементы в правильном порядке</label>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf3ff] text-[10px] font-bold text-[#2f80ed]">
                    {index + 1}
                  </span>
                  <input
                    value={item}
                    onChange={(event) => {
                      const next = [...items];
                      next[index] = event.target.value;
                      patchContent({ items: next });
                    }}
                    className="input h-9"
                    placeholder={type === "drag_words" ? "Слово" : "Предложение"}
                  />
                  <button
                    type="button"
                    onClick={() => patchContent({ items: items.filter((_, itemIndex) => itemIndex !== index) })}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]"
                    aria-label="Удалить"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patchContent({ items: [...items, ""] })}
              className="btn btn-soft btn-sm mt-2"
            >
              <Plus size={14} /> Добавить элемент
            </button>
          </div>
        </div>
      );

    case "reading":
      return (
        <div className="space-y-3">
          {field("Заголовок", String(content.title ?? ""), (title) => patchContent({ title }), "Название текста")}
          {field("Текст для чтения", String(content.passage ?? ""), (passage) => patchContent({ passage }), "Введите текст...", true)}
          {field("Вопрос к тексту", String(content.question ?? ""), (question) => patchContent({ question }), "Что нужно найти в тексте?", true)}
        </div>
      );

    case "listening":
      return (
        <div className="space-y-3">
          <div>
            <label className="label">Аудиозапись</label>
            <UploadField
              value={String(content.url ?? "")}
              onChange={(url) => patchContent({ url })}
              accept="audio/*"
              kind="audio"
              label="Загрузить аудио"
              help="MP3, WAV, OGG или WEBM до 20 МБ"
            />
          </div>
          {field("Вопрос", String(content.question ?? ""), (question) => patchContent({ question }), "Что нужно услышать?", true)}
        </div>
      );

    case "speaking":
      return field("Задание для speaking", String(content.prompt ?? ""), (prompt) => patchContent({ prompt }), "Опишите ситуацию или вопрос...", true);

    case "writing":
      return (
        <div className="space-y-3">
          {field("Задание для writing", String(content.prompt ?? ""), (prompt) => patchContent({ prompt }), "Напишите эссе на тему...", true)}
          <div>
            <label className="label">Минимум слов</label>
            <input
              type="number"
              min={0}
              value={Number(content.min_words ?? 0)}
              onChange={(event) => patchContent({ min_words: Number(event.target.value) })}
              className="input h-9 w-32"
            />
          </div>
        </div>
      );

    case "dialog":
      return (
        <div className="space-y-3">
          {field("Ситуация", String(content.situation ?? ""), (situation) => patchContent({ situation }), "Вы в кафе. Сделайте заказ...", true)}
          <div>
            <label className="label">Реплики диалога</label>
            <div className="space-y-2">
              {(Array.isArray(content.lines) ? content.lines : []).map((line: any, index: number) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[110px_1fr_28px]">
                  <input
                    value={line.speaker ?? ""}
                    onChange={(event) => {
                      const next = [...content.lines];
                      next[index] = { ...next[index], speaker: event.target.value };
                      patchContent({ lines: next });
                    }}
                    className="input h-9"
                    placeholder="Говорящий"
                  />
                  <input
                    value={line.text ?? ""}
                    onChange={(event) => {
                      const next = [...content.lines];
                      next[index] = { ...next[index], text: event.target.value };
                      patchContent({ lines: next });
                    }}
                    className="input h-9"
                    placeholder="Реплика"
                  />
                  <button
                    type="button"
                    onClick={() => patchContent({ lines: content.lines.filter((_: any, itemIndex: number) => itemIndex !== index) })}
                    className="grid h-9 w-7 place-items-center rounded-lg text-[#d45160] hover:bg-[#fff4f5]"
                    aria-label="Удалить реплику"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patchContent({ lines: [...(content.lines ?? []), { speaker: "", text: "" }] })}
              className="btn btn-soft btn-sm mt-2"
            >
              <Plus size={14} /> Добавить реплику
            </button>
          </div>
          {field("Задание для ученика", String(content.prompt ?? ""), (prompt) => patchContent({ prompt }), "Продолжите диалог...", true)}
        </div>
      );

    case "table": {
      const columns: string[] = Array.isArray(content.columns) ? content.columns : [];
      const rows: string[][] = Array.isArray(content.rows) ? content.rows : [];
      return (
        <div className="space-y-3">
          {field("Заголовок таблицы", String(content.title ?? ""), (title) => patchContent({ title }), "Необязательно")}
          <div>
            <label className="label">Колонки</label>
            <div className="flex flex-wrap gap-2">
              {columns.map((column, index) => (
                <div key={index} className="flex items-center gap-1">
                  <input
                    value={column}
                    onChange={(event) => {
                      const next = [...columns];
                      next[index] = event.target.value;
                      patchContent({ columns: next });
                    }}
                    className="input h-9 w-32"
                  />
                  <button
                    type="button"
                    onClick={() => patchContent({ columns: columns.filter((_, itemIndex) => itemIndex !== index) })}
                    className="grid h-7 w-7 place-items-center rounded-lg text-[#d45160]"
                    aria-label="Удалить колонку"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => patchContent({ columns: [...columns, `Колонка ${columns.length + 1}`] })} className="btn btn-soft btn-sm">
                <Plus size={13} /> Колонка
              </button>
            </div>
          </div>
          <div>
            <label className="label">Строки</label>
            <div className="space-y-2">
              {rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#edf1f8] bg-white p-2">
                  {columns.map((_, cellIndex) => (
                    <input
                      key={cellIndex}
                      value={row[cellIndex] ?? ""}
                      onChange={(event) => {
                        const next = rows.map((item) => [...item]);
                        next[rowIndex][cellIndex] = event.target.value;
                        patchContent({ rows: next });
                      }}
                      className="input h-8 min-w-[110px] flex-1"
                      placeholder="Ячейка"
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => patchContent({ rows: rows.filter((_, itemIndex) => itemIndex !== rowIndex) })}
                    className="grid h-7 w-7 place-items-center rounded-lg text-[#d45160]"
                    aria-label="Удалить строку"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patchContent({ rows: [...rows, columns.map(() => "")] })}
              className="btn btn-soft btn-sm mt-2"
            >
              <Plus size={13} /> Добавить строку
            </button>
          </div>
        </div>
      );
    }

    case "vocabulary": {
      const terms: any[] = Array.isArray(content.terms) ? content.terms : [];
      return (
        <div className="space-y-3">
          {field("Заголовок словаря", String(content.title ?? ""), (title) => patchContent({ title }), "Например: Useful phrases")}
          <div className="space-y-2">
            {terms.map((term, index) => (
              <div key={index} className="rounded-xl border border-[#e8edf6] bg-white p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={term.term ?? ""}
                    onChange={(event) => {
                      const next = terms.map((item) => ({ ...item }));
                      next[index].term = event.target.value;
                      patchContent({ terms: next });
                    }}
                    className="input h-9"
                    placeholder="Word / phrase"
                  />
                  <input
                    value={term.translation ?? ""}
                    onChange={(event) => {
                      const next = terms.map((item) => ({ ...item }));
                      next[index].translation = event.target.value;
                      patchContent({ terms: next });
                    }}
                    className="input h-9"
                    placeholder="Перевод"
                  />
                </div>
                <input
                  value={term.example ?? ""}
                  onChange={(event) => {
                    const next = terms.map((item) => ({ ...item }));
                    next[index].example = event.target.value;
                    patchContent({ terms: next });
                  }}
                  className="input mt-2 h-9"
                  placeholder="Пример использования"
                />
                <button
                  type="button"
                  onClick={() => patchContent({ terms: terms.filter((_, itemIndex) => itemIndex !== index) })}
                  className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#d45160]"
                >
                  <Trash2 size={11} /> Удалить
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => patchContent({ terms: [...terms, { term: "", translation: "", example: "" }] })}
            className="btn btn-soft btn-sm"
          >
            <Plus size={14} /> Добавить слово
          </button>
        </div>
      );
    }

    case "grammar":
      return (
        <div className="space-y-3">
          {field("Правило", String(content.rule ?? ""), (rule) => patchContent({ rule }), "Объяснение грамматики", true)}
          {field("Примеры", String(content.examples ?? ""), (examples) => patchContent({ examples }), "Примеры употребления", true)}
          {field("Упражнение", String(content.question ?? ""), (question) => patchContent({ question }), "Раскройте скобки...", true)}
        </div>
      );

    default:
      return <p className="text-[12.5px] text-[#9aa4b8]">Для этого типа задания настройки не требуются.</p>;
  }
}
