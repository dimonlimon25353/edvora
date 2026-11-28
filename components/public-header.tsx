"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import type { AppUser } from "@/lib/types";

export function PublicHeader({ user }: { user: AppUser | null }) {
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/#features", label: "Возможности" },
    { href: "/levels", label: "Уровни" },
    { href: "/#how", label: "Как это работает" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#e9eef7]/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between px-4 sm:px-6">
        <Logo href="/" />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-[13px] font-semibold text-[#65718a] transition hover:bg-[#f5f8fd] hover:text-[#29324a]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                href={user.role === "teacher" ? "/teacher" : "/student"}
                className="btn btn-primary btn-sm"
              >
                <Avatar name={user.name} src={user.avatar_url} size={24} />
                В кабинет
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Войти
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Начать бесплатно
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-icon md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Меню"
        >
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>
      {open ? (
        <div className="animate-fade-up border-t border-[#eef2f8] bg-white px-4 py-4 md:hidden">
          <div className="space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-[13.5px] font-semibold text-[#5d6982] hover:bg-[#f5f8fd]"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-[#eef2f8] pt-3">
            {user ? (
              <Link href={user.role === "teacher" ? "/teacher" : "/student"} className="btn btn-primary flex-1">
                В кабинет
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-secondary flex-1">
                  Войти
                </Link>
                <Link href="/register" className="btn btn-primary flex-1">
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
