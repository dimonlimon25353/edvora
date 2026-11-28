import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers3,
  TrendingUp,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { getTeacherStudents } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Avatar } from "@/components/ui/avatar";
import { plural } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Аналитика и статистика" };

export default async function TeacherStatisticsPage() {
  const teacher = await requireTeacher();
  const students = getTeacherStudents(teacher.id);

  const cardStats = all<{ type: string; count: number }>(
    "SELECT type, COUNT(*) AS count FROM cards WHERE teacher_id = ? GROUP BY type",
    [teacher.id],
  );

  const totalCards = cardStats.reduce((sum, item) => sum + item.count, 0);

  const assignmentCount =
    get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM assignments WHERE teacher_id = ?",
      [teacher.id],
    )?.count ?? 0;

  const totalSubmissions =
    get<{ count: number }>(
      `SELECT COUNT(*) AS count FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       WHERE a.teacher_id = ? AND sub.status = 'completed'`,
      [teacher.id],
    )?.count ?? 0;

  const scoredStudents = students.filter((s) => s.avg_score !== null);
  const classAvgScore =
    scoredStudents.length > 0
      ? Math.round(
          scoredStudents.reduce((sum, s) => sum + (s.avg_score ?? 0), 0) /
            scoredStudents.length,
        )
      : null;

  const groups = all<{ id: string; name: string; member_count: number }>(
    `SELECT g.id, g.name, COUNT(gm.student_id) AS member_count
       FROM groups g
       LEFT JOIN group_members gm ON gm.group_id = g.id
      WHERE g.teacher_id = ?
      GROUP BY g.id, g.name
      ORDER BY member_count DESC`,
    [teacher.id],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Управление"
        title="Аналитика и статистика"
        subtitle="Сводные данные об успеваемости учеников, активности в группах и созданных материалах."
      />

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Всего учеников",
            value: students.length,
            hint: "привязано к кабинету",
            icon: Users,
            tone: "bg-[#eaf3ff] text-[#2f80ed]",
          },
          {
            label: "Средний балл",
            value: classAvgScore !== null ? `${classAvgScore}%` : "—",
            hint: "по всем проверкам",
            icon: Award,
            tone: "bg-[#e8f8f1] text-[#159b6c]",
          },
          {
            label: "Проверено работ",
            value: totalSubmissions,
            hint: "выполненных заданий",
            icon: CheckCircle2,
            tone: "bg-[#f0eeff] text-[#6f5ce8]",
          },
          {
            label: "Материалов в базе",
            value: totalCards,
            hint: `${assignmentCount} раз(а) назначено`,
            icon: Layers3,
            tone: "bg-[#fff5e6] text-[#d88a1c]",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card p-4">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${item.tone}`}>
                <Icon size={18} />
              </span>
              <p className="mt-3 text-[24px] font-extrabold text-[#222b42]">{item.value}</p>
              <p className="text-[11.5px] font-bold text-[#44516d]">{item.label}</p>
              <p className="mt-0.5 text-[10px] text-[#93a0b4]">{item.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Student Performance Ranking */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#1f283f]">Успеваемость учеников</h2>
            <Link href="/teacher/students" className="text-[11.5px] font-semibold text-[#2f80ed] hover:underline">
              Все ученики →
            </Link>
          </div>

          {students.length === 0 ? (
            <div className="card p-8 text-center text-[#8491a7]">
              <Users size={28} className="mx-auto text-[#b2bfd4]" />
              <p className="mt-2 text-[13px] font-bold">Ученики пока не добавлены</p>
            </div>
          ) : (
            <div className="card divide-y divide-[#edf1f8] overflow-hidden">
              {students.slice(0, 8).map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={st.name} src={st.avatar_url} size={36} />
                    <div className="min-w-0">
                      <Link
                        href={`/teacher/students/${st.id}`}
                        className="truncate block text-[13px] font-bold text-[#252f46] hover:text-[#2f80ed]"
                      >
                        {st.name}
                      </Link>
                      <p className="text-[10.5px] text-[#8e9bb0]">
                        {st.completed_count} {plural(st.completed_count, "работа", "работы", "работ")} сдано
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block rounded-lg px-2.5 py-1 text-[12px] font-extrabold ${
                        st.avg_score !== null && st.avg_score >= 80
                          ? "bg-[#e8f8f1] text-[#159b6c]"
                          : st.avg_score !== null
                          ? "bg-[#fff7ea] text-[#d98214]"
                          : "bg-[#f4f7fc] text-[#8692a7]"
                      }`}
                    >
                      {st.avg_score !== null ? `${st.avg_score}%` : "Без оценок"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Groups & Materials Breakdown */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-[15px] font-bold text-[#1f283f]">Группы</h2>
            {groups.length === 0 ? (
              <p className="mt-3 text-[12px] text-[#8a97ae]">Группы пока не созданы.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {groups.map((g) => (
                  <Link
                    key={g.id}
                    href={`/teacher/groups/${g.id}`}
                    className="flex items-center justify-between rounded-xl border border-[#edf1f8] p-3 transition hover:border-[#ccdcf5] hover:bg-[#fbfdff]"
                  >
                    <div className="flex items-center gap-2">
                      <UsersRound size={16} className="text-[#2f80ed]" />
                      <span className="text-[12.5px] font-bold text-[#2a344d]">{g.name}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#8390a6]">
                      {g.member_count} {plural(g.member_count, "ученик", "ученика", "учеников")}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-[15px] font-bold text-[#1f283f]">Типы материалов в базе</h2>
            <div className="mt-3 space-y-2">
              {[
                { type: "lesson", label: "Уроки", count: cardStats.find((s) => s.type === "lesson")?.count ?? 0 },
                { type: "homework", label: "Домашние задания", count: cardStats.find((s) => s.type === "homework")?.count ?? 0 },
                { type: "test", label: "Тесты", count: cardStats.find((s) => s.type === "test")?.count ?? 0 },
                { type: "material", label: "Материалы", count: cardStats.find((s) => s.type === "material")?.count ?? 0 },
              ].map((item) => (
                <div key={item.type} className="flex items-center justify-between text-[12px]">
                  <span className="text-[#515e78]">{item.label}</span>
                  <span className="font-bold text-[#252f46]">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
