import Link from "next/link";
import { Logo } from "@/components/logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#e5dfd3] bg-[#f4efe6]">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3.5 max-w-xs text-[13px] leading-6 text-[#6e685f]">
            Академическая платформа для преподавания английского языка: авторские уроки, проверка заданий и прозрачный прогресс.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8d867b]">
            Платформа
          </p>
          <div className="mt-3 space-y-2 text-[13px] font-medium text-[#4f4a43]">
            <Link href="/#features" className="block hover:text-[#1b4332]">Возможности</Link>
            <Link href="/levels" className="block hover:text-[#1b4332]">Уровни</Link>
            <Link href="/register" className="block hover:text-[#1b4332]">Регистрация</Link>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8d867b]">
            Для учителей
          </p>
          <div className="mt-3 space-y-2 text-[13px] font-medium text-[#4f4a43]">
            <Link href="/register?role=teacher" className="block hover:text-[#1b4332]">Создать карточку</Link>
            <Link href="/register?role=teacher" className="block hover:text-[#1b4332]">Мои ученики</Link>
            <Link href="/register?role=teacher" className="block hover:text-[#1b4332]">Проверка работ</Link>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8d867b]">
            Для учеников
          </p>
          <div className="mt-3 space-y-2 text-[13px] font-medium text-[#4f4a43]">
            <Link href="/register" className="block hover:text-[#1b4332]">Уроки</Link>
            <Link href="/register" className="block hover:text-[#1b4332]">Домашние задания</Link>
            <Link href="/register" className="block hover:text-[#1b4332]">Прогресс</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-[#e5dfd3]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-[12px] text-[#7a7369] sm:px-6">
          <p>© {new Date().getFullYear()} Edvora · образовательная платформа.</p>
          <p>Создано для преподавателей и студентов</p>
        </div>
      </div>
    </footer>
  );
}
