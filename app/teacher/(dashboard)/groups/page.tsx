import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Plus,
  Send,
  Users,
  UsersRound,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { getTeacherGroups } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { LevelBadge } from "@/components/card-visuals";
import { ProgressBar } from "@/components/ui/progress-bar";
import { CreateGroupButton } from "@/components/teacher/group-forms";
import { plural } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои группы" };

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const user = await requireTeacher();
  const query = await searchParams;
  const groups = getTeacherGroups(user.id);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Группы"
        title="Мои группы"
        subtitle="Объединяйте учеников по уровням или курсам и назначайте карточки всей группе сразу."
        action={<CreateGroupButton />}
      />
      {query.deleted === "1" ? <div className="form-success">Группа удалена</div> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Всего групп", value: groups.length, icon: UsersRound, tone: "bg-[#eaf3ff] text-[#2f80ed]" },
          { label: "Учеников в группах", value: groups.reduce((sum, group) => sum + group.member_count, 0), icon: Users, tone: "bg-[#e8f8f1] text-[#159b6c]" },
          { label: "Средний прогресс", value: `${Math.round(groups.reduce((sum, group) => sum + (group.avg_progress ?? 0), 0) / (groups.length || 1))}%`, icon: BarChart3, tone: "bg-[#f0eeff] text-[#6f5ce8]" },
          { label: "Выдач карточек", value: groups.reduce((sum, group) => sum + group.member_count, 0), icon: Send, tone: "bg-[#fff5e6] text-[#d88a1c]" },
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

      {groups.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="Групп пока нет"
          description="Создайте группу, добавьте в неё учеников и назначайте карточки всей группе одной кнопкой."
        >
          <CreateGroupButton />
        </EmptyState>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <Link key={group.id} href={`/teacher/groups/${group.id}`} className="card card-hover overflow-hidden">
              <div className="relative h-[92px] bg-gradient-to-br from-[#eaf3ff] via-[#f5faff] to-[#dfefff] p-4">
                <div className="absolute -right-5 -top-6 h-20 w-20 rounded-full bg-white/40" />
                <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-white/80 text-[#2f80ed] shadow-sm">
                  <UsersRound size={19} />
                </span>
                <span className="absolute right-3 top-3"><LevelBadge level={group.level} /></span>
              </div>
              <div className="p-4">
                <h3 className="truncate text-[14.5px] font-bold text-[#29324a]">{group.name}</h3>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-[#8b96ac]">
                  {group.description || "Описание не добавлено"}
                </p>
                <div className="mt-3 flex items-center justify-between text-[10.5px] font-semibold text-[#7c879f]">
                  <span className="inline-flex items-center gap-1"><Users size={12} /> {group.member_count} {plural(group.member_count, "ученик", "ученика", "учеников")}</span>
                  <span>{Math.round(group.avg_progress ?? 0)}% прогресс</span>
                </div>
                <ProgressBar value={group.avg_progress ?? 0} height={5} className="mt-1.5" color="violet" />
                <div className="mt-3 flex items-center justify-between border-t border-[#f0f3f9] pt-3 text-[10.5px] text-[#a2abbd]">
                  <span>Открыть группу</span>
                  <ArrowRight size={14} className="text-[#c3ccdc]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
