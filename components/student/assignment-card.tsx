import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileQuestion,
  RotateCcw,
  Timer,
} from "lucide-react";
import type { StudentAssignmentRow } from "@/lib/queries";
import { displayAssignmentStatus } from "@/lib/queries";
import { formatDateTime, formatDate, plural } from "@/lib/utils";
import { CardCover, LevelBadge } from "@/components/card-visuals";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Avatar } from "@/components/ui/avatar";

export function StudentAssignmentCard({ row }: { row: StudentAssignmentRow }) {
  const status = displayAssignmentStatus(row);
  const overdue =
    status === "overdue" ||
    (row.due_at &&
      new Date(row.due_at).getTime() < Date.now() &&
      !["completed", "submitted", "checking"].includes(status));
  const percent =
    row.submission_score !== null && row.submission_max_score
      ? Math.round((row.submission_score / row.submission_max_score) * 100)
      : null;

  const action =
    status === "completed"
      ? "Результат"
      : status === "submitted" || status === "checking"
        ? "На проверке"
        : status === "returned"
          ? "Исправить"
          : status === "in_progress"
            ? "Продолжить"
            : row.type === "material"
              ? "Открыть"
              : "Начать";

  return (
    <Link
      href={`/student/card/${row.assignment_student_id}`}
      className="card card-hover group flex flex-col overflow-hidden"
    >
      <div className="relative">
        <CardCover
          cover={row.cover_url}
          type={row.type}
          level={row.level}
          className="h-[124px] w-full"
          iconSize={26}
        />
        <span className="absolute left-3 top-3">
          <StatusBadge status={status} />
        </span>
        {row.mandatory ? (
          <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#b9740f] backdrop-blur">
            обязательное
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5">
          <LevelBadge level={row.level} />
          <span className="badge badge-gray">
            {row.exercise_count} {plural(row.exercise_count, "задание", "задания", "заданий")}
          </span>
        </div>
        <h3 className="mt-2 line-clamp-2 text-[14px] font-bold leading-5 text-[#29324a] transition group-hover:text-[#2f80ed]">
          {row.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-[11px] text-[#8b96ac]">
          {row.description || "Без описания"}
        </p>

        <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-[#929cb0]">
          <Avatar name={row.teacher_name} src={row.teacher_avatar} size={16} />
          <span className="truncate">{row.teacher_name}</span>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[9.5px] font-semibold text-[#8b96ac]">
            <span>Прогресс</span>
            <span>{row.progress}%</span>
          </div>
          <ProgressBar
            value={row.progress}
            height={5}
            className="mt-1"
            color={status === "completed" ? "green" : status === "overdue" ? "amber" : "blue"}
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f0f3f9] pt-3">
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
              overdue ? "text-[#d45160]" : "text-[#9aa4b8]"
            }`}
          >
            {status === "completed" ? (
              <>
                <CheckCircle2 size={11} /> {formatDate(row.completed_at)}
              </>
            ) : status === "submitted" || status === "checking" ? (
              <>
                <Timer size={11} /> ожидает проверки
              </>
            ) : row.due_at ? (
              <>
                <Clock size={11} /> до {formatDateTime(row.due_at)}
              </>
            ) : (
              <>
                <FileQuestion size={11} /> без дедлайна
              </>
            )}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
              status === "returned"
                ? "bg-[#ffedef] text-[#cf4050]"
                : status === "completed"
                  ? "bg-[#e8f8f1] text-[#159b6c]"
                  : "bg-[#eaf3ff] text-[#2470cf]"
            }`}
          >
            {status === "returned" ? <RotateCcw size={11} /> : null}
            {percent !== null && status === "completed" ? `${percent}% · ` : ""}
            {action} <ArrowRight size={11} />
          </span>
        </div>
      </div>
    </Link>
  );
}
