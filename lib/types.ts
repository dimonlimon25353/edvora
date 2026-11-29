export type Role = "teacher" | "student";
export type CardType = "lesson" | "homework" | "test" | "material";
export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type AssignmentStatus =
  | "new"
  | "not_started"
  | "in_progress"
  | "submitted"
  | "checking"
  | "completed"
  | "returned"
  | "overdue";

export type ExerciseType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "single_choice"
  | "multiple_choice"
  | "text_input"
  | "fill_blank"
  | "matching"
  | "drag_words"
  | "ordering"
  | "translation"
  | "word_image"
  | "reading"
  | "listening"
  | "speaking"
  | "writing"
  | "dialog"
  | "table"
  | "vocabulary"
  | "grammar"
  | "file"
  | "link";

export interface AppUser {
  id: string;
  email: string;
  role: Role;
  name: string;
  created_at: string;
  bio: string;
  phone: string;
  avatar_url: string;
  level: string | null;
  settings_json: string;
}

export interface CardExercise {
  id: string;
  section_id: string;
  type: ExerciseType;
  title: string;
  instructions: string;
  content: Record<string, unknown>;
  correct: Record<string, unknown>;
  hint: string;
  points: number;
  position: number;
  created_at: string;
}

export interface CardSection {
  id: string;
  card_id: string;
  title: string;
  description: string;
  position: number;
  exercises: CardExercise[];
}

export interface Card {
  id: string;
  teacher_id: string;
  title: string;
  description: string;
  cover_url: string;
  level: Level;
  type: CardType;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
}

export interface CardWithContent extends Card {
  sections: CardSection[];
}

export interface StudentAnswer {
  id: string;
  submission_id: string;
  exercise_id: string;
  answer_json: string;
  is_correct: number | null;
  points_awarded: number | null;
  teacher_comment: string;
  updated_at: string;
}

export const LEVELS: { value: Level; label: string; description: string }[] = [
  {
    value: "A1",
    label: "Beginner",
    description:
      "Первые шаги: знакомство, простые фразы, базовые слова и повседневные темы.",
  },
  {
    value: "A2",
    label: "Elementary",
    description:
      "Уверенная база: бытовые ситуации, простые тексты и короткие разговоры.",
  },
  {
    value: "B1",
    label: "Intermediate",
    description:
      "Свободнее общение: путешествия, работа, мнения и несложные дискуссии.",
  },
  {
    value: "B2",
    label: "Upper-Intermediate",
    description:
      "Сложные темы, аргументация, беглая речь и понимание разных акцентов.",
  },
  {
    value: "C1",
    label: "Advanced",
    description:
      "Продвинутый уровень: нюансы языка, академические тексты и спонтанная речь.",
  },
  {
    value: "C2",
    label: "Proficiency",
    description:
      "Владение на уровне носителя: тонкие оттенки смысла и сложные форматы.",
  },
];

export const CARD_TYPES: {
  value: CardType;
  label: string;
  plural: string;
  description: string;
}[] = [
  {
    value: "lesson",
    label: "Урок",
    plural: "Уроки",
    description: "Интерактивный урок с теорией и практикой",
  },
  {
    value: "homework",
    label: "Домашняя работа",
    plural: "Домашние задания",
    description: "Задания для самостоятельной работы",
  },
  {
    value: "test",
    label: "Тест",
    plural: "Тесты",
    description: "Проверочная работа с автоматической оценкой",
  },
  {
    value: "material",
    label: "Материал",
    plural: "Материалы",
    description: "Полезные файлы, ссылки и заметки",
  },
];

export const EXERCISE_TYPES: {
  value: ExerciseType;
  label: string;
  group: string;
  autoGraded?: boolean;
}[] = [
  { value: "text", label: "Текст", group: "Контент" },
  { value: "image", label: "Изображение", group: "Контент" },
  { value: "video", label: "Видео", group: "Контент" },
  { value: "audio", label: "Аудио", group: "Контент" },
  { value: "link", label: "Ссылка", group: "Контент" },
  { value: "file", label: "Задание с файлами", group: "Контент" },
  {
    value: "single_choice",
    label: "Выбор ответа",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "multiple_choice",
    label: "Несколько ответов",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "text_input",
    label: "Ввод текста",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "fill_blank",
    label: "Заполнение пропусков",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "matching",
    label: "Соединение пар",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "word_image",
    label: "Слово и картинка",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "drag_words",
    label: "Перетаскивание слов",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "ordering",
    label: "Расстановка предложений",
    group: "Тесты",
    autoGraded: true,
  },
  {
    value: "translation",
    label: "Перевод",
    group: "Практика",
    autoGraded: true,
  },
  { value: "reading", label: "Reading", group: "Практика" },
  { value: "listening", label: "Listening", group: "Практика" },
  { value: "speaking", label: "Speaking", group: "Практика" },
  { value: "writing", label: "Writing", group: "Практика" },
  { value: "dialog", label: "Диалог", group: "Практика" },
  { value: "table", label: "Таблица", group: "Контент" },
  { value: "vocabulary", label: "Словарь", group: "Контент" },
  { value: "grammar", label: "Грамматика", group: "Практика" },
];

export const STATUS_LABELS: Record<string, string> = {
  draft: "Черновик",
  published: "Опубликована",
  new: "Новое",
  not_started: "Не начато",
  in_progress: "В процессе",
  submitted: "Отправлено",
  checking: "Проверяется",
  completed: "Выполнено",
  returned: "На исправление",
  overdue: "Просрочено",
  open: "Открыто",
  closed: "Закрыто",
};

export function levelLabel(level: string) {
  return LEVELS.find((item) => item.value === level)?.label ?? level;
}

export function cardTypeLabel(type: string) {
  return CARD_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function exerciseTypeLabel(type: string) {
  return EXERCISE_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function isAutoGraded(type: string) {
  return Boolean(EXERCISE_TYPES.find((item) => item.value === type)?.autoGraded);
}

export interface SupportTicket {
  id: string;
  user_id: string;
  subject: string;
  status: "open" | "answered" | "closed";
  last_message_at: string;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_email?: string;
  user_role?: Role;
  unread_count?: number;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_name?: string;
  sender_email?: string;
  is_support: number;
  message: string;
  created_at: string;
}

export function isSupportEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return normalized === "kabdualidimas@gmail.com" || normalized === "kabdualidima@gmail.com";
}

export function isSupportUser(user?: { email?: string } | null): boolean {
  return isSupportEmail(user?.email);
}
