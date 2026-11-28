import type { CardExercise } from "./types";
import { isAutoGraded } from "./types";

export interface AnswerGrade {
  isCorrect: boolean | null;
  points: number | null;
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(normalize);
}

function sameList(a: unknown, b: unknown) {
  const left = normalizeList(a);
  const right = normalizeList(b);
  return (
    left.length === right.length &&
    left.every((item, index) => item === right[index])
  );
}

function parseIndex(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : -1;
}

export function gradeAnswer(
  exercise: Pick<CardExercise, "type" | "points" | "content" | "correct">,
  rawAnswer: unknown,
): AnswerGrade {
  if (!isAutoGraded(exercise.type)) {
    return { isCorrect: null, points: null };
  }

  const answer = rawAnswer as Record<string, unknown> | string[] | number | null;
  const correct = exercise.correct as Record<string, unknown>;
  const content = exercise.content as Record<string, unknown>;
  const points = exercise.points;

  switch (exercise.type) {
    case "single_choice": {
      const value = parseIndex(
        typeof answer === "object" && answer && "value" in answer
          ? (answer as Record<string, unknown>).value
          : answer,
      );
      const right = parseIndex(correct.index);
      const isCorrect = value === right && right >= 0;
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    case "multiple_choice": {
      const value = Array.isArray(
        typeof answer === "object" && answer && "value" in answer
          ? (answer as Record<string, unknown>).value
          : answer,
      )
        ? (
            (typeof answer === "object" && answer && "value" in answer
              ? (answer as Record<string, unknown>).value
              : answer) as unknown[]
          )
            .map(parseIndex)
            .sort((a, b) => a - b)
        : [];
      const right = Array.isArray(correct.indexes)
        ? correct.indexes.map(parseIndex).sort((a, b) => a - b)
        : [];
      const isCorrect =
        right.length > 0 &&
        value.length === right.length &&
        value.every((item, index) => item === right[index]);
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    case "text_input":
    case "translation": {
      const value = normalize(
        typeof answer === "object" && answer && "value" in answer
          ? (answer as Record<string, unknown>).value
          : answer,
      );
      const accepted = Array.isArray(correct.accepted)
        ? correct.accepted.map(normalize)
        : [normalize(correct.value)];
      const isCorrect = Boolean(value) && accepted.includes(value);
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    case "fill_blank": {
      const value = Array.isArray(answer)
        ? answer
        : typeof answer === "object" && answer && "value" in answer
          ? ((answer as Record<string, unknown>).value as unknown[])
          : [];
      const blanks = Array.isArray(correct.blanks)
        ? (correct.blanks as unknown[][]).map((variants) =>
            Array.isArray(variants) ? variants.map(normalize) : [normalize(variants)],
          )
        : [];
      const isCorrect =
        blanks.length > 0 &&
        blanks.every((variants, index) =>
          variants.includes(normalize(value[index])),
        );
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    case "matching":
    case "word_image": {
      const pairs = Array.isArray(content.pairs)
        ? (content.pairs as { left?: string; right?: string }[])
        : [];
      const value =
        typeof answer === "object" && answer && !Array.isArray(answer)
          ? (answer as Record<string, unknown>)
          : {};
      const isCorrect =
        pairs.length > 0 &&
        pairs.every(
          (pair) =>
            normalize(value[pair.left ?? ""]) === normalize(pair.right),
        );
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    case "drag_words":
    case "ordering": {
      const items = Array.isArray(content.items) ? content.items : [];
      const isCorrect = items.length > 0 && sameList(answer, items);
      return { isCorrect, points: isCorrect ? points : 0 };
    }
    default:
      return { isCorrect: null, points: null };
  }
}

export function autoGradeSubmission(
  exercises: CardExercise[],
  answers: Map<string, unknown>,
) {
  let score = 0;
  let maxScore = 0;
  let gradedCount = 0;
  const results = new Map<string, AnswerGrade>();

  for (const exercise of exercises) {
    maxScore += exercise.points;
    const result = gradeAnswer(exercise, answers.get(exercise.id));
    results.set(exercise.id, result);
    if (result.points !== null) {
      score += result.points;
      gradedCount += 1;
    }
  }

  return { score, maxScore, gradedCount, results };
}

export function gradeToPercent(score: number | null, maxScore: number | null) {
  if (score === null || !maxScore) return null;
  return Math.round((score / maxScore) * 100);
}

export function scoreToGrade(percent: number | null) {
  if (percent === null) return null;
  if (percent >= 90) return 5;
  if (percent >= 75) return 4;
  if (percent >= 60) return 3;
  return 2;
}
