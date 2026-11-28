import Link from "next/link";
import { Logo } from "@/components/logo";
import { BookOpen, CheckCircle2, Sparkles } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f9fe]">
      <div className="grid min-h-screen lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#2f80ed] via-[#2d7be5] to-[#1e5fc4] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-[#66c3ff]/20 blur-3xl" />
          <div className="pointer-events-none absolute right-16 top-1/3 h-24 w-24 rotate-12 rounded-3xl border border-white/15 bg-white/10" />

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-white/15 backdrop-blur">
                <svg width="25" height="25" viewBox="0 0 64 64" aria-hidden="true">
                  <path
                    d="M22 17h14.5c7.5 0 12 4.1 12 10.3 0 3.7-1.6 6.6-4.5 8.4 3.9 1.5 6.2 4.6 6.2 8.7C50.2 51 45.1 55 37 55H22V17Zm12.8 15.4c2.9 0 4.5-1.2 4.5-3.7 0-2.3-1.6-3.5-4.6-3.5h-4.9v7.2h5Zm.8 15.4c3.3 0 5-1.2 5-3.8 0-2.5-1.8-3.8-5.1-3.8h-5.7v7.6h5.8Z"
                    fill="white"
                  />
                  <circle cx="49" cy="15" r="6" fill="#FFB55B" />
                </svg>
              </span>
              <span className="text-[23px] font-extrabold tracking-[-0.04em]">EDVORA</span>
            </Link>
          </div>

          <div className="relative max-w-[480px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11.5px] font-semibold text-white/90 backdrop-blur">
              <Sparkles size={13} /> Образование без хаоса
            </span>
            <h1 className="mt-6 text-[38px] font-extrabold leading-[1.12] tracking-[-0.045em] xl:text-[44px]">
              Уроки, домашка и прогресс — в одном пространстве
            </h1>
            <p className="mt-4 max-w-[420px] text-[14px] leading-7 text-white/75">
              Создавайте интерактивные карточки, назначайте задания и наблюдайте,
              как ученики достигают целей.
            </p>

            <div className="mt-8 space-y-3">
              {[
                "Карточки уроков, тестов и материалов",
                "Автоматическое сохранение ответов",
                "Проверка работ и обратная связь",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-[13px] font-medium text-white/90">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15">
                    <CheckCircle2 size={14} />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="relative rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
                <BookOpen size={19} />
              </span>
              <div>
                <p className="text-[12.5px] font-bold">Unit 1 — Personal Information</p>
                <p className="mt-0.5 text-[11px] text-white/65">Presentation · Vocabulary · Practice</p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-[68%] rounded-full bg-[#8ed0ff]" />
            </div>
            <p className="mt-2 text-[10.5px] text-white/60">Прогресс урока — 68%</p>
          </div>
        </aside>

        <main className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:justify-end">
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link
              href="/"
              className="text-[12.5px] font-semibold text-[#7c879f] transition hover:text-[#2f80ed]"
            >
              На главную
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8">
            <div className="w-full max-w-[440px] animate-fade-up">{children}</div>
          </div>
          <p className="px-5 pb-6 text-center text-[11px] text-[#a4adbe]">
            Edvibe · образовательная платформа
          </p>
        </main>
      </div>
    </div>
  );
}
