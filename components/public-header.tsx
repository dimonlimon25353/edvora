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
    <header className="sticky top-0 z-40 border-b border-[#e5dfd3] bg-[#faf7f2]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[70px] w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Logo href="/" />
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[13.5px] font-medium text-[#5c564e] transition hover:text-[#1a1917]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <Link
              href={user.role === "teacher" ? "/teacher" : "/student"}
              className="btn btn-primary btn-sm"
            >
              <Avatar name={user.name} src={user.avatar_url} size={22} />
              В кабинет
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm text-[#3c3832]">
                Войти
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Начать работу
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
        <div className="border-t border-[#e5dfd3] bg-[#faf7f2] px-4 py-4 md:hidden">
          <div className="space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-[14px] font-medium text-[#4a453e] hover:bg-[#f2ede4]"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-[#e5dfd3] pt-3">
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
