import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RotateCcw,
  Search,
  Send,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all } from "@/lib/db";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { LevelBadge } from "@/components/card-visuals";
import { formatDateTime, plural } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Проверка работ" };

interface ReviewRow {
  id: string;
  status: string;
  score: number | null;
  max_score: number;
  submitted_at: string;
  reviewed_at: string | null;
  student_name: string;
  student_email: string;
  student_avatar: string;
  card_title: string;
  card_type: string;
  card_level: string;
  ast_status: string;
  attempt: number;
}

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await requireTeacher();
  const query = await searchParams;
  const status = query.status ?? "pending";
  const q = (query.q ?? "").trim();

  let sql = `SELECT sub.id, sub.status, sub.score, sub.max_score, sub.submitted_at, sub.reviewed_at, sub.attempt,
                    u.name AS student_name, u.email AS student_email, COALESCE(p.avatar_url, '') AS student_avatar,
                    c.title AS card_title, c.type AS card_type, c.level AS card_level,
                    ast.status AS ast_status
               FROM submissions sub
               JOIN assignments a ON a.id = sub.assignment_id
               JOIN cards c ON c.id = a.card_id
               JOIN users u ON u.id = sub.student_id
               LEFT JOIN profiles p ON p.user_id = u.id
               JOIN assignment_students ast ON ast.id = sub.assignment_student_id
              WHERE a.teacher_id = ?`;
  const params: (string | number)[] = [user.id];
  if (status === "pending") {
    sql += " AND sub.status IN ('submitted', 'checking')";
  } else if (status === "completed") {
    sql += " AND sub.status = 'completed'";
  } else if (status === "returned") {
    sql += " AND sub.status = 'returned'";
  }
  if (q) {
    sql += " AND (u.name LIKE ? OR c.title LIKE ? OR u.email LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY CASE WHEN sub.status IN ('submitted','checking') THEN 0 ELSE 1 END, sub.submitted_at DESC";
  const rows = all<ReviewRow>(sql, params);

  const counts = all<{ status: string; count: number }>(
    `SELECT sub.status, COUNT(*) AS count FROM submissions sub
     JOIN assignments a ON a.id = sub.assignment_id WHERE a.teacher_id = ?
     GROUP BY sub.status`,
    [user.id],
  );
  const count = (name: string) => counts.find((row) => row.status === name)?.count ?? 0;
  const pending = count("submitted") + count("checking");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Проверка"
        title="Проверка работ"
        subtitle="Оценивайте задания, оставляйте комментарии и возвращайте работы на исправление."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "На проверке", value: pending, icon: ClipboardCheck, tone: "bg-[#fff5e6] text-[#d88a1c]" },
          { label: "Проверено", value: count("completed"), icon: CheckCircle2, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "На исправлении", value: count("returned"), icon: RotateCcw, tone: "bg-[#ffedef] text-[#e04c5c]" },
          { label: "Всего отправок", value: counts.reduce((sum, row) => sum + row.count, 0), icon: Send, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone}`}><Icon size={18} /></span>
              <div>
                <p className="text-[20px] font-extrabold leading-none text-[#29324a]">{item.value}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#929cb0]">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <form method="get" className="flex flex-1 gap-2">
            <input type="hidden" name="status" value={status} />
            <div className="relative min-w-0 flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
              <input name="q" defaultValue={q} placeholder="Ученик или карточка..." className="input h-[40px] pl-10" />
            </div>
            <button type="submit" className="btn btn-secondary h-[40px]">Найти</button>
            {q ? <Link href={`/teacher/review?status=${status}`} className="btn btn-ghost h-[40px]">Сбросить</Link> : null}
          </form>
          <div className="flex gap-1 overflow-x-auto hide-scrollbar">
            {[
              { value: "pending", label: "На проверке" },
              { value: "completed", label: "Проверенные" },
              { value: "returned", label: "На исправлении" },
              { value: "all", label: "Все" },
            ].map((item) => (
              <Link
                key={item.value}
                href={`/teacher/review?status=${item.value}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition ${
                  status === item.value ? "bg-[#eaf3ff] text-[#2470cf]" : "text-[#7c879f] hover:bg-[#f4f7fc]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={status === "pending" ? "Нет работ на проверке" : "Работ пока нет"}
          description={
            status === "pending"
              ? "Когда ученики отправят работы, они появятся здесь. Можно проверить уже проверенные работы в соответствующей вкладке."
              : "Здесь появятся отправленные учениками работы после выполнения заданий."
          }
          actionHref="/teacher/cards"
          actionLabel="Открыть карточки"
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.4fr_1.2fr_0.8fr_0.9fr_80px] gap-3 border-b border-[#edf1f8] bg-[#fbfcff] px-4 py-2.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#a2abbd] md:grid">
            <span>Ученик</span>
            <span>Карточка</span>
            <span>Отправлено</span>
            <span>Статус</span>
            <span />
          </div>
          <div className="divide-y divide-[#f2f5fa]">
            {rows.map((row) => (
              <div key={row.id} className="grid gap-2 px-4 py-3.5 transition hover:bg-[#fbfdff] md:grid-cols-[1.4fr_1.2fr_0.8fr_0.9fr_80px] md:items-center">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={row.student_name} src={row.student_avatar} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-bold text-[#29324a]">{row.student_name}</p>
                    <p className="truncate text-[10px] text-[#9aa4b8]">{row.student_email}</p>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[11.5px] font-semibold text-[#3a455f]">{row.card_title}</p>
                    <LevelBadge level={row.card_level} />
                  </div>
                  <p className="mt-0.5 text-[9.5px] text-[#a2abbd]">
                    Попытка {row.attempt} · {row.max_score} б. максимум
                  </p>
                </div>
                <div className="text-[10.5px] text-[#7c879f]">
                  <span className="inline-flex items-center gap-1"><Clock size={11} /> {formatDateTime(row.submitted_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={row.status} />
                  {row.score !== null ? (
                    <span className="text-[10.5px] font-bold text-[#29324a]">{row.score}/{row.max_score}</span>
                  ) : null}
                </div>
                <div className="flex justify-end">
                  <Link href={`/teacher/review/${row.id}`} className="btn btn-secondary btn-sm">
                    Открыть <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="text-center text-[10.5px] text-[#a2abbd]">
        Всего показано: {rows.length} {plural(rows.length, "работа", "работы", "работ")}
      </p>
    </div>
  );
}
