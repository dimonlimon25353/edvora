import { revalidatePath } from "next/cache";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Plus,
  Trash2,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, run } from "@/lib/db";
import { getTeacherStudents } from "@/lib/queries";
import { formatDateTime, nowIso, uid } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";
export const metadata = { title: "Расписание занятий" };

export default async function TeacherSchedulePage() {
  const teacher = await requireTeacher();
  const students = getTeacherStudents(teacher.id);
  const groups = all<{ id: string; name: string }>(
    "SELECT id, name FROM groups WHERE teacher_id = ? ORDER BY name",
    [teacher.id],
  );

  const events = all<{
    id: string;
    title: string;
    description: string;
    starts_at: string;
    ends_at: string | null;
    group_id: string | null;
    student_id: string | null;
    group_name: string | null;
    student_name: string | null;
  }>(
    `SELECT e.id, e.title, e.description, e.starts_at, e.ends_at, e.group_id, e.student_id,
            g.name AS group_name, u.name AS student_name
       FROM schedule_events e
       LEFT JOIN groups g ON g.id = e.group_id
       LEFT JOIN users u ON u.id = e.student_id
      WHERE e.teacher_id = ?
      ORDER BY e.starts_at ASC`,
    [teacher.id],
  );

  async function createEventAction(formData: FormData) {
    "use server";
    const user = await requireTeacher();
    const title = String(formData.get("title") || "").trim();
    if (!title) return;
    const description = String(formData.get("description") || "").trim();
    const startsAt = String(formData.get("starts_at") || "").trim();
    const endsAt = String(formData.get("ends_at") || "").trim() || null;
    const target = String(formData.get("target") || "");

    let groupId: string | null = null;
    let studentId: string | null = null;
    if (target.startsWith("group:")) groupId = target.replace("group:", "");
    if (target.startsWith("student:")) studentId = target.replace("student:", "");

    run(
      `INSERT INTO schedule_events (id, teacher_id, group_id, student_id, title, description, starts_at, ends_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uid(),
        user.id,
        groupId,
        studentId,
        title,
        description,
        startsAt ? new Date(startsAt).toISOString() : nowIso(),
        endsAt ? new Date(endsAt).toISOString() : null,
        nowIso(),
      ],
    );
    revalidatePath("/teacher/schedule");
  }

  async function deleteEventAction(formData: FormData) {
    "use server";
    const user = await requireTeacher();
    const eventId = String(formData.get("event_id") || "");
    run("DELETE FROM schedule_events WHERE id = ? AND teacher_id = ?", [
      eventId,
      user.id,
    ]);
    revalidatePath("/teacher/schedule");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Управление"
        title="Расписание занятий"
        subtitle="Планируйте индивидуальные и групповые уроки со своими учениками."
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Events List */}
        <div className="space-y-4">
          <h2 className="text-[16px] font-bold text-[#1e253a]">Запланированные уроки ({events.length})</h2>

          {events.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Расписание пока пусто"
              description="Запланируйте первый урок с помощью формы справа."
            />
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="card flex items-start justify-between gap-4 p-4 transition hover:border-[#ccdcf5]"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eaf3ff] text-[#2f80ed]">
                      <Clock size={20} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-[14px] text-[#202941]">{ev.title}</p>
                        {ev.group_name ? (
                          <span className="badge badge-violet">{ev.group_name}</span>
                        ) : ev.student_name ? (
                          <span className="badge badge-blue">{ev.student_name}</span>
                        ) : null}
                      </div>
                      {ev.description ? (
                        <p className="mt-1 text-[12px] text-[#6b778f]">{ev.description}</p>
                      ) : null}
                      <p className="mt-2 text-[11px] font-semibold text-[#2f80ed]">
                        {formatDateTime(ev.starts_at)}
                        {ev.ends_at
                          ? ` — ${new Date(ev.ends_at).toLocaleTimeString("ru-RU", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <form action={deleteEventAction}>
                    <input type="hidden" name="event_id" value={ev.id} />
                    <button
                      type="submit"
                      className="btn btn-ghost btn-sm text-[#c04b5c] hover:bg-[#fff0f2]"
                      title="Удалить урок"
                    >
                      <Trash2 size={15} />
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Event Form */}
        <div className="card p-5 space-y-4">
          <h2 className="text-[15px] font-bold text-[#1f283f]">Запланировать занятие</h2>
          <form action={createEventAction} className="space-y-3">
            <div>
              <label className="label">Тема урока</label>
              <input
                name="title"
                required
                placeholder="Unit 1A: Present Simple & Daily Routine"
                className="input"
              />
            </div>

            <div>
              <label className="label">Для кого</label>
              <select name="target" className="select">
                <option value="">Все ученики (общее)</option>
                {groups.map((g) => (
                  <option key={g.id} value={`group:${g.id}`}>
                    Группа: {g.name}
                  </option>
                ))}
                {students.map((s) => (
                  <option key={s.id} value={`student:${s.id}`}>
                    Ученик: {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Начало</label>
                <input
                  name="starts_at"
                  type="datetime-local"
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="label">Окончание</label>
                <input
                  name="ends_at"
                  type="datetime-local"
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="label">Заметка или ссылка на видеосвязь</label>
              <textarea
                name="description"
                placeholder="Ссылка на Google Meet или Zoom, домашнее задание к уроку"
                className="textarea min-h-[70px]"
              />
            </div>

            <button type="submit" className="btn btn-primary w-full">
              <Plus size={16} /> Добавить в расписание
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
