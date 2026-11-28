import { all, get, run, transaction } from "@/lib/db";
import { nowIso, uid } from "@/lib/utils";
import { CARD_TYPES, EXERCISE_TYPES, LEVELS } from "@/lib/types";

interface IncomingExercise {
  id?: string;
  type?: string;
  title?: string;
  instructions?: string;
  content?: unknown;
  correct?: unknown;
  hint?: string;
  points?: number;
}

interface IncomingSection {
  id?: string;
  title?: string;
  description?: string;
  exercises?: IncomingExercise[];
}

export interface IncomingCard {
  title?: string;
  description?: string;
  cover_url?: string;
  level?: string;
  type?: string;
  status?: string;
  sections?: IncomingSection[];
}

function string(value: unknown, max = 2000) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function saveCard(
  teacherId: string,
  payload: IncomingCard,
  cardId?: string,
): { ok: true; id: string } | { ok: false; error: string } {
  const title = string(payload.title, 200).trim();
  if (title.length < 2) return { ok: false, error: "Введите название карточки" };
  const type = string(payload.type, 20);
  if (!CARD_TYPES.some((item) => item.value === type)) {
    return { ok: false, error: "Неверный тип карточки" };
  }
  const level = string(payload.level, 2);
  if (!LEVELS.some((item) => item.value === level)) {
    return { ok: false, error: "Неверный уровень" };
  }
  const status = payload.status === "published" ? "published" : "draft";
  const sections = Array.isArray(payload.sections) ? payload.sections : [];
  if (status === "published" && sections.length === 0) {
    return { ok: false, error: "Добавьте хотя бы одну секцию перед публикацией" };
  }

  const createdAt = nowIso();
  const id = cardId ?? uid();

  try {
    transaction(() => {
      if (cardId) {
        const owned = get("SELECT id FROM cards WHERE id = ? AND teacher_id = ?", [cardId, teacherId]);
        if (!owned) throw new Error("NOT_FOUND");
        run(
          `UPDATE cards SET title = ?, description = ?, cover_url = ?, level = ?, type = ?, status = ?, updated_at = ?
           WHERE id = ? AND teacher_id = ?`,
          [
            title,
            string(payload.description, 10000),
            string(payload.cover_url, 1000),
            level,
            type,
            status,
            createdAt,
            cardId,
            teacherId,
          ],
        );
      } else {
        run(
          `INSERT INTO cards (id, teacher_id, title, description, cover_url, level, type, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            teacherId,
            title,
            string(payload.description, 10000),
            string(payload.cover_url, 1000),
            level,
            type,
            status,
            createdAt,
            createdAt,
          ],
        );
      }

      const existingSections = all<{ id: string }>(
        "SELECT id FROM card_sections WHERE card_id = ?",
        [id],
      );
      const existingSectionIds = new Set(existingSections.map((row) => row.id));
      const keptSections = new Set<string>();

      const existingExercises = all<{ id: string }>(
        `SELECT e.id FROM exercises e JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = ?`,
        [id],
      );
      const existingExerciseIds = new Set(existingExercises.map((row) => row.id));
      const allKeptExercises = new Set<string>();

      sections.forEach((section, sectionIndex) => {
        const sectionTitle = string(section.title, 200).trim() || `Секция ${sectionIndex + 1}`;
        const description = string(section.description, 5000);
        let sectionId =
          section.id && existingSectionIds.has(section.id) ? section.id : uid();
        if (keptSections.has(sectionId)) sectionId = uid();
        keptSections.add(sectionId);

        if (section.id && existingSectionIds.has(section.id)) {
          run(
            "UPDATE card_sections SET title = ?, description = ?, position = ? WHERE id = ? AND card_id = ?",
            [sectionTitle, description, sectionIndex, sectionId, id],
          );
        } else {
          run(
            "INSERT INTO card_sections (id, card_id, title, description, position) VALUES (?, ?, ?, ?, ?)",
            [sectionId, id, sectionTitle, description, sectionIndex],
          );
        }

        const exercises = Array.isArray(section.exercises) ? section.exercises : [];

        exercises.forEach((exercise, exerciseIndex) => {
          const exerciseType = string(exercise.type, 40);
          if (!EXERCISE_TYPES.some((item) => item.value === exerciseType)) return;
          let exerciseId =
            exercise.id && existingExerciseIds.has(exercise.id) ? exercise.id : uid();
          if (allKeptExercises.has(exerciseId)) exerciseId = uid();
          allKeptExercises.add(exerciseId);
          const content = JSON.stringify(exercise.content ?? {});
          const correct = JSON.stringify(exercise.correct ?? {});
          if (content.length > 200_000 || correct.length > 100_000) {
            throw new Error("TOO_LARGE");
          }
          const points = Math.max(
            0,
            Math.min(1000, Math.round(Number(exercise.points ?? 1) || 0)),
          );

          if (exercise.id && existingExerciseIds.has(exercise.id)) {
            run(
              `UPDATE exercises SET section_id = ?, type = ?, title = ?, instructions = ?, content_json = ?,
                 correct_answer_json = ?, hint = ?, points = ?, position = ?
               WHERE id = ?`,
              [
                sectionId,
                exerciseType,
                string(exercise.title, 200),
                string(exercise.instructions, 5000),
                content,
                correct,
                string(exercise.hint, 2000),
                points,
                exerciseIndex,
                exerciseId,
              ],
            );
          } else {
            run(
              `INSERT INTO exercises (id, section_id, type, title, instructions, content_json,
                 correct_answer_json, hint, points, position, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                exerciseId,
                sectionId,
                exerciseType,
                string(exercise.title, 200),
                string(exercise.instructions, 5000),
                content,
                correct,
                string(exercise.hint, 2000),
                points,
                exerciseIndex,
                createdAt,
              ],
            );
          }
        });
      });

      for (const exercise of existingExercises) {
        if (!allKeptExercises.has(exercise.id)) {
          run(
            `DELETE FROM exercises WHERE id = ? AND section_id IN
              (SELECT id FROM card_sections WHERE card_id = ?)`,
            [exercise.id, id],
          );
        }
      }

      for (const section of existingSections) {
        if (!keptSections.has(section.id)) {
          run("DELETE FROM card_sections WHERE id = ? AND card_id = ?", [section.id, id]);
        }
      }

      if (type === "material") {
        const material = get<{ id: string }>("SELECT id FROM materials WHERE card_id = ?", [id]);
        if (material) {
          run("UPDATE materials SET title = ?, url = ? WHERE id = ?", [
            title,
            string(payload.cover_url, 1000),
            material.id,
          ]);
        } else {
          run(
            "INSERT INTO materials (id, teacher_id, card_id, title, kind, url, created_at) VALUES (?, ?, ?, ?, 'card', ?, ?)",
            [uid(), teacherId, id, title, string(payload.cover_url, 1000), createdAt],
          );
        }
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return { ok: false, error: "Карточка не найдена" };
    }
    if (error instanceof Error && error.message === "TOO_LARGE") {
      return { ok: false, error: "Содержание задания слишком большое" };
    }
    return { ok: false, error: "Не удалось сохранить карточку" };
  }

  return { ok: true, id };
}
