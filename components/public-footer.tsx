import Link from "next/link";
import { Logo } from "@/components/logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#e9eef7] bg-white">
      <div className="mx-auto grid w-full max-w-[1240px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-[12.5px] leading-6 text-[#8792a8]">
            Образовательная платформа для учителей и учеников: карточки уроков,
            домашние задания, тесты и прозрачный прогресс.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
            Платформа
          </p>
          <div className="mt-3 space-y-2 text-[12.5px] font-medium text-[#65718a]">
            <Link href="/#features" className="block hover:text-[#2f80ed]">Возможности</Link>
            <Link href="/levels" className="block hover:text-[#2f80ed]">Уровни</Link>
            <Link href="/register" className="block hover:text-[#2f80ed]">Регистрация</Link>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
            Для учителей
          </p>
          <div className="mt-3 space-y-2 text-[12.5px] font-medium text-[#65718a]">
            <Link href="/register?role=teacher" className="block hover:text-[#2f80ed]">Создать карточку</Link>
            <Link href="/register?role=teacher" className="block hover:text-[#2f80ed]">Мои ученики</Link>
            <Link href="/register?role=teacher" className="block hover:text-[#2f80ed]">Проверка работ</Link>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a2abbd]">
            Для учеников
          </p>
          <div className="mt-3 space-y-2 text-[12.5px] font-medium text-[#65718a]">
            <Link href="/register" className="block hover:text-[#2f80ed]">Уроки</Link>
            <Link href="/register" className="block hover:text-[#2f80ed]">Домашние задания</Link>
            <Link href="/register" className="block hover:text-[#2f80ed]">Прогресс</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-[#eef2f8]">
        <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-[11.5px] text-[#9aa4b8] sm:px-6">
          <p>© {new Date().getFullYear()} EDVORA · образовательная платформа.</p>
          <p>Сделано для учителей и учеников</p>
        </div>
      </div>
    </footer>
  );
}
