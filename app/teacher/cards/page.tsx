import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Copy,
  Eye,
  FileQuestion,
  FileText,
  FolderOpen,
  Layers3,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { requireTeacher } from "@/lib/auth";
import { all } from "@/lib/db";
import { CARD_TYPES, LEVELS, cardTypeLabel } from "@/lib/types";
import { formatDate, plural } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { LevelBadge, CardCover } from "@/components/card-visuals";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import {
  deleteCardAction,
  duplicateCardAction,
  toggleCardStatusAction,
} from "@/lib/actions/teacher";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои карточки" };

interface CardListRow {
  id: string;
  title: string;
  description: string;
  cover_url: string;
  level: string;
  type: string;
  status: string;
  created_at: string;
  updated_at: string;
  section_count: number;
  exercise_count: number;
  assignment_count: number;
}

export default async function CardsPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    level?: string;
    status?: string;
    q?: string;
    deleted?: string;
    created?: string;
  }>;
}) {
  const user = await requireTeacher();
  const query = await searchParams;
  const type = query.type ?? "";
  const level = query.level ?? "";
  const status = query.status ?? "";
  const q = (query.q ?? "").trim();

  let sql = `SELECT c.*,
    (SELECT COUNT(*) FROM card_sections s WHERE s.card_id = c.id) AS section_count,
    (SELECT COUNT(*) FROM exercises e JOIN card_sections s ON s.id = e.section_id WHERE s.card_id = c.id) AS exercise_count,
    (SELECT COUNT(DISTINCT ast.student_id) FROM assignments a JOIN assignment_students ast ON ast.assignment_id = a.id WHERE a.card_id = c.id) AS assignment_count
    FROM cards c WHERE c.teacher_id = ?`;
  const params: (string | number)[] = [user.id];
  if (type && CARD_TYPES.some((item) => item.value === type)) {
    sql += " AND c.type = ?";
    params.push(type);
  }
  if (level && LEVELS.some((item) => item.value === level)) {
    sql += " AND c.level = ?";
    params.push(level);
  }
  if (status === "draft" || status === "published") {
    sql += " AND c.status = ?";
    params.push(status);
  }
  if (q) {
    sql += " AND (c.title LIKE ? OR c.description LIKE ?)";
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY c.updated_at DESC";

  const cards = all<CardListRow>(sql, params);
  const activeFilters = Boolean(type || level || status || q);
  const typeInfo = CARD_TYPES.find((item) => item.value === type);

  const typeIcons = {
    lesson: BookOpen,
    homework: FileText,
    test: FileQuestion,
    material: FolderOpen,
  } as const;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Библиотека"
        title={typeInfo ? typeInfo.plural : "Мои карточки"}
        subtitle={
          typeInfo
            ? `${typeInfo.description}. Все материалы хранятся в вашей личной библиотеке.`
            : "Создавайте уроки, домашние задания, тесты и материалы. Назначайте их ученикам, когда будете готовы."
        }
        action={
          <>
            <Link href={`/teacher/cards/new${type ? `?type=${type}` : ""}`} className="btn btn-primary">
              <Plus size={16} /> Создать карточку
            </Link>
          </>
        }
      />

      {query.deleted === "1" ? (
        <div className="form-success">Карточка удалена</div>
      ) : null}

      <div className="card p-3.5">
        <form method="get" className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a2abbd]" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Поиск по названию или описанию..."
              className="input h-[40px] pl-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <select name="level" defaultValue={level} className="select h-[40px] min-w-[130px]">
              <option value="">Все уровни</option>
              {LEVELS.map((item) => (
                <option key={item.value} value={item.value}>{item.value} — {item.label}</option>
              ))}
            </select>
            <select name="status" defaultValue={status} className="select h-[40px] min-w-[130px]">
              <option value="">Все статусы</option>
              <option value="published">Опубликованные</option>
              <option value="draft">Черновики</option>
            </select>
            {type ? <input type="hidden" name="type" value={type} /> : null}
            <button type="submit" className="btn btn-secondary h-[40px]">Найти</button>
            {activeFilters ? (
              <Link href="/teacher/cards" className="btn btn-ghost h-[40px]">Сбросить</Link>
            ) : null}
          </div>
        </form>
        <div className="mt-3 flex gap-1.5 overflow-x-auto border-t border-[#eef2f8] pt-3 hide-scrollbar">
          <Link
            href={`/teacher/cards${level ? `?level=${level}` : ""}${status ? `${level ? "&" : "?"}status=${status}` : ""}`}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
              !type ? "bg-[#eaf3ff] text-[#2470cf]" : "text-[#7c879f] hover:bg-[#f4f7fc]"
            }`}
          >
            Все
          </Link>
          {CARD_TYPES.map((item) => (
            <Link
              key={item.value}
              href={`/teacher/cards?type=${item.value}${level ? `&level=${level}` : ""}${status ? `&status=${status}` : ""}`}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                type === item.value ? "bg-[#eaf3ff] text-[#2470cf]" : "text-[#7c879f] hover:bg-[#f4f7fc]"
              }`}
            >
              {item.plural}
            </Link>
          ))}
        </div>
      </div>

      {cards.length === 0 ? (
        activeFilters ? (
          <EmptyState
            icon={Search}
            title="Ничего не найдено"
            description="Попробуйте изменить фильтры или поисковый запрос."
            actionHref="/teacher/cards"
            actionLabel="Сбросить фильтры"
          />
        ) : (
          <EmptyState
            icon={Layers3}
            title="В библиотеке пока пусто"
            description="Создайте первую карточку: урок, домашнюю работу, тест или материал. Наполните её секциями и заданиями, а затем назначьте ученикам."
            actionHref="/teacher/cards/new"
            actionLabel="Создать первую карточку"
          />
        )
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = typeIcons[card.type as keyof typeof typeIcons] ?? Layers3;
            return (
              <div key={card.id} className="card card-hover flex flex-col overflow-hidden">
                <Link href={`/teacher/cards/${card.id}`} className="block">
                  <CardCover
                    cover={card.cover_url}
                    type={card.type}
                    level={card.level}
                    className="h-[132px] w-full"
                    iconSize={28}
                  />
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="badge badge-gray">
                      <Icon size={12} /> {cardTypeLabel(card.type)}
                    </span>
                    <StatusBadge status={card.status} />
                  </div>
                  <Link href={`/teacher/cards/${card.id}`} className="mt-2.5 block">
                    <h3 className="line-clamp-2 text-[14.5px] font-bold leading-5 text-[#29324a] transition hover:text-[#2f80ed]">
                      {card.title}
                    </h3>
                  </Link>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-[#8b96ac]">
                    {card.description || "Без описания"}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <LevelBadge level={card.level} />
                    <span className="badge badge-gray">{card.section_count} {plural(card.section_count, "секция", "секции", "секций")}</span>
                    <span className="badge badge-gray">{card.exercise_count} {plural(card.exercise_count, "задание", "задания", "заданий")}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#f0f3f9] pt-3 text-[10.5px] text-[#a2abbd]">
                    <span>Изменена {formatDate(card.updated_at)}</span>
                    <span>{card.assignment_count} уч.</span>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    <Link href={`/teacher/cards/${card.id}`} className="btn btn-soft btn-sm flex-1">
                      Открыть <ArrowRight size={13} />
                    </Link>
                    <Link href={`/teacher/cards/${card.id}/edit`} className="btn btn-secondary btn-icon h-[34px] w-[34px]" aria-label="Редактировать">
                      <Pencil size={14} />
                    </Link>
                    <form action={duplicateCardAction}>
                      <input type="hidden" name="card_id" value={card.id} />
                      <button type="submit" className="btn btn-secondary btn-icon h-[34px] w-[34px]" aria-label="Копировать" title="Копировать">
                        <Copy size={14} />
                      </button>
                    </form>
                    <form action={deleteCardAction}>
                      <input type="hidden" name="card_id" value={card.id} />
                      <ConfirmSubmit
                        title="Удалить карточку?"
                        description={`«${card.title}» и все связанные выдачи будут удалены. Это действие нельзя отменить.`}
                        confirmLabel="Удалить"
                        className="btn btn-secondary btn-icon h-[34px] w-[34px] text-[#d45160]"
                      >
                        <Trash2 size={14} />
                      </ConfirmSubmit>
                    </form>
                  </div>
                  <form action={toggleCardStatusAction} className="mt-1.5">
                    <input type="hidden" name="card_id" value={card.id} />
                    <button type="submit" className="w-full rounded-lg py-1 text-[10.5px] font-semibold text-[#9aa4b8] transition hover:bg-[#f7f9fd] hover:text-[#2f80ed]">
                      {card.status === "published" ? "Снять с публикации" : "Опубликовать"}
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
