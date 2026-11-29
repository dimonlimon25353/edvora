"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  FileQuestion,
  FileText,
  FolderOpen,
  GraduationCap,
  Headphones,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import type { AppUser } from "@/lib/types";
import { isSupportEmail } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  accent?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

function navFor(
  role: "teacher" | "student",
  counts: { review: number; unread: number },
  email?: string,
  isLocked?: boolean,
): NavGroup[] {
  if (role === "teacher") {
    if (isLocked) {
      return [
        {
          title: "Требуется проверка",
          items: [
            {
              href: "/teacher/verification",
              label: "Пройти тест (C2)",
              icon: ShieldCheck,
              accent: true,
            },
          ],
        },
      ];
    }

    const groups: NavGroup[] = [
      {
        title: "Обзор",
        items: [
          { href: "/teacher", label: "Главная", icon: LayoutDashboard },
          { href: "/teacher/students", label: "Мои ученики", icon: Users },
          { href: "/teacher/groups", label: "Мои группы", icon: UsersRound },
        ],
      },
      {
        title: "Контент",
        items: [
          { href: "/teacher/cards", label: "Мои карточки", icon: LibraryBig },
          { href: "/teacher/cards/new", label: "Создать карточку", icon: Plus, accent: true },
          {
            href: "/teacher/review",
            label: "Проверка работ",
            icon: ClipboardCheck,
            badge: counts.review,
          },
        ],
      },
      {
        title: "Библиотека",
        items: [
          { href: "/teacher/cards?type=lesson", label: "Уроки", icon: BookOpen },
          { href: "/teacher/cards?type=homework", label: "Домашние задания", icon: FileText },
          { href: "/teacher/cards?type=test", label: "Тесты", icon: FileQuestion },
          { href: "/teacher/cards?type=material", label: "Материалы", icon: FolderOpen },
        ],
      },
      {
        title: "Аналитика",
        items: [
          { href: "/teacher/statistics", label: "Статистика", icon: BarChart3 },
          { href: "/teacher/schedule", label: "Расписание", icon: CalendarDays },
          { href: "/teacher/verification", label: "Верификация (C2)", icon: ShieldCheck },
          { href: "/teacher/settings", label: "Настройки", icon: Settings },
        ],
      },
    ];

    return groups;
  }
  return [
    {
      title: "Обучение",
      items: [
        { href: "/student", label: "Главная", icon: LayoutDashboard },
        { href: "/student/lessons", label: "Мои уроки", icon: BookOpen },
        { href: "/student/homework", label: "Домашние задания", icon: FileText },
        { href: "/student/tests", label: "Тесты", icon: FileQuestion },
        { href: "/student/materials", label: "Материалы", icon: FolderOpen },
      ],
    },
    {
      title: "Прогресс",
      items: [
        { href: "/student/results", label: "Мой прогресс", icon: BarChart3 },
        { href: "/student/schedule", label: "Расписание", icon: CalendarDays },
        { href: "/levels", label: "Уровни английского", icon: GraduationCap },
      ],
    },
    {
      title: "Аккаунт",
      items: [
        {
          href: "/student/notifications",
          label: "Уведомления",
          icon: Bell,
          badge: counts.unread,
        },
        { href: "/student/profile", label: "Профиль", icon: User },
      ],
    },
  ];
}

function isActive(pathname: string, href: string) {
  const path = href.split("?")[0];
  if (path === "/teacher" || path === "/student") return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function AppShell({
  user,
  reviewCount = 0,
  unreadCount = 0,
  isTeacherLocked = false,
  children,
}: {
  user: AppUser;
  reviewCount?: number;
  unreadCount?: number;
  isTeacherLocked?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const nav = navFor(
    user.role,
    { review: reviewCount, unread: unreadCount },
    user.email,
    isTeacherLocked,
  );

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const flat = nav.flatMap((group) => group.items);
  const activeItem = [...flat]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => isActive(pathname, item.href));
  const title = activeItem?.label ?? (user.role === "teacher" ? "Кабинет учителя" : "Кабинет ученика");

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] shrink-0 items-center justify-between px-5">
        <Logo href={user.role === "teacher" ? "/teacher" : "/student"} size="sm" />
        <button
          type="button"
          className="btn btn-ghost btn-icon lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Закрыть меню"
        >
          <X size={19} />
        </button>
      </div>

      <nav className="hide-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {nav.map((group) => (
          <div key={group.title} className="mb-4">
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a6aec0]">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex h-[40px] items-center gap-2.5 rounded-[11px] px-3 text-[13px] font-semibold transition",
                      active
                        ? "bg-[#eaf3ff] text-[#2470cf]"
                        : item.accent
                          ? "text-[#2f80ed] hover:bg-[#f4f9ff]"
                          : "text-[#66728b] hover:bg-[#f5f8fd] hover:text-[#29324a]",
                    )}
                  >
                    <Icon
                      size={17}
                      strokeWidth={active ? 2.2 : 1.8}
                      className={active ? "text-[#2f80ed]" : "text-[#8b96ac] group-hover:text-[#5d6a83]"}
                    />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="grid min-w-[20px] place-items-center rounded-full bg-[#2f80ed] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-[#2f80ed]" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-[#edf1f8] p-3">
        <div className="rounded-[14px] bg-gradient-to-br from-[#f2f8ff] to-[#f8fbff] p-3.5">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#31527f]">
            <Sparkles size={15} className="text-[#2f80ed]" />
            {user.role === "teacher" ? "Всё под контролем" : "Продолжайте учиться"}
          </div>
          <p className="mt-1 text-[11px] leading-4 text-[#8491a8]">
            {user.role === "teacher"
              ? "Создавайте карточки и назначайте их ученикам."
              : "Выполняйте задания, следите за прогрессом и дедлайнами."}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          <Avatar name={user.name} src={user.avatar_url} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-bold text-[#29324a]">{user.name}</p>
            <p className="truncate text-[10.5px] text-[#939db1]">
              {user.role === "teacher" ? "Учитель" : "Ученик"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f8fd]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] border-r border-[#e9eef7] bg-white lg:block">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#1a2438]/35 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] animate-scale-in bg-white shadow-2xl">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[256px]">
        <header className="sticky top-0 z-30 flex h-[66px] items-center justify-between gap-3 border-b border-[#e9eef7] bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="btn btn-secondary btn-icon lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Открыть меню"
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
                {user.role === "teacher" ? "Кабинет учителя" : "Кабинет ученика"}
              </p>
              <h2 className="truncate text-[15px] font-bold text-[#273048]">{title}</h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              href={user.role === "teacher" ? "/teacher/review" : "/student/notifications"}
              className="btn btn-ghost btn-icon relative text-[#6f7b94]"
              aria-label="Уведомления"
            >
              <Bell size={19} />
              {unreadCount > 0 ? (
                <span className="absolute right-1 top-1 grid min-w-[16px] place-items-center rounded-full bg-[#ef5b68] px-1 text-[9px] font-bold leading-4 text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-1 transition hover:bg-[#f4f7fc] sm:pr-2"
                aria-expanded={profileOpen}
              >
                <Avatar name={user.name} src={user.avatar_url} size={34} />
                <span className="hidden max-w-[120px] truncate text-[12.5px] font-semibold text-[#3a455f] sm:block">
                  {user.name}
                </span>
                <ChevronDown size={14} className="hidden text-[#9aa4b8] sm:block" />
              </button>
              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+10px)] w-[230px] animate-scale-in rounded-2xl border border-[#e8edf6] bg-white p-2 shadow-[0_18px_50px_rgba(36,63,110,0.16)]">
                  <div className="border-b border-[#f0f3f9] px-3 py-2.5">
                    <p className="truncate text-[13px] font-bold text-[#29324a]">{user.name}</p>
                    <p className="truncate text-[11px] text-[#939db1]">{user.email}</p>
                  </div>
                  <Link
                    href={user.role === "teacher" ? "/teacher/settings" : "/student/profile"}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-[#5d6982] hover:bg-[#f5f8fd]"
                  >
                    <User size={15} /> Профиль и настройки
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-[#d45160] hover:bg-[#fff4f5]"
                    >
                      <LogOut size={15} /> Выйти
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
