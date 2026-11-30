import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileQuestion,
  FolderOpen,
  GraduationCap,
  Layers3,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LEVELS } from "@/lib/types";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader user={user} />

      <main>
        <section className="relative border-b border-slate-200/80 bg-white">
          <div className="bg-subtle-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
          <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1fr_0.98fr] lg:pb-20 lg:pt-16">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-blue-600">
                Образовательная платформа для преподавания английского
              </p>
              <h1 className="mt-4 max-w-[580px] text-[38px] font-extrabold leading-[1.08] tracking-[-0.035em] text-slate-900 sm:text-[48px] lg:text-[54px]">
                Английский{" "}
                <span className="text-blue-600">без хаоса и таблиц</span>
              </h1>
              <p className="mt-5 max-w-[500px] text-[15.5px] leading-7 text-slate-600">
                Создавайте интерактивные карточки уроков, домашние задания и тесты, назначайте их ученикам и отслеживайте прогресс в одном рабочем пространстве.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={user ? (user.role === "teacher" ? "/teacher" : "/student") : "/register"} className="btn btn-primary btn-lg">
                  {user ? "Открыть кабинет" : "Начать работу"} <ArrowRight size={16} />
                </Link>
                <Link href="#how" className="btn btn-secondary btn-lg">
                  <Play size={14} /> Как это работает
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[12.5px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" /> Работает в браузере</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" /> Автосохранение ответов</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" /> Разделение ролей</span>
              </div>
            </div>

            <div className="relative animate-fade-up lg:pl-4" style={{ animationDelay: "120ms" }}>
              <div className="absolute -left-6 top-12 hidden rounded-2xl border border-[#e5edf8] bg-white p-3.5 shadow-[0_18px_40px_rgba(39,73,126,0.12)] sm:block">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f8f1] text-[#22b07d]"><Check size={16} /></span>
                  <div>
                    <p className="text-[11px] font-bold text-[#29324a]">Домашка проверена</p>
                    <p className="text-[9.5px] text-[#98a2b5]">Unit 1 · 5/5</p>
                  </div>
                </div>
              </div>
              <div className="absolute -right-4 bottom-12 z-10 hidden rounded-2xl border border-[#e5edf8] bg-white p-3.5 shadow-[0_18px_40px_rgba(39,73,126,0.12)] sm:block">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf3ff] text-[#2f80ed]"><Users size={16} /></span>
                  <div>
                    <p className="text-[11px] font-bold text-[#29324a]">Группа B1</p>
                    <p className="text-[9.5px] text-[#98a2b5]">12 учеников</p>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-[26px] border border-[#dfe9f6] bg-white shadow-[0_30px_80px_rgba(35,67,117,0.15)]">
                <div className="flex items-center justify-between border-b border-[#edf1f8] px-4 py-3 bg-[#fafcff]">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[#55b7ff] to-[#2f80ed] text-[11px] font-black text-white shadow-xs">E</span>
                    <span className="text-[12px] font-extrabold text-[#29324a]">EDVORA</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full bg-[#eaf3ff] px-2.5 py-0.5 text-[10px] font-bold text-[#2f80ed]">
                      Урок A1 · Активен
                    </span>
                    <span className="text-[10px] font-bold text-[#159b6c]">65% пройдено</span>
                  </div>
                </div>
                <div className="grid gap-3 bg-[#f7faff] p-3 sm:grid-cols-[1fr_0.58fr]">
                  <div className="flex min-h-[330px] flex-col rounded-2xl bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-[#eaf3ff] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#2f80ed]">Секция 01</span>
                      <span className="text-[10px] font-bold text-[#8c98af]">Grammar & Vocabulary</span>
                    </div>
                    <h2 className="mt-2 text-[22px] font-extrabold tracking-[-0.04em] text-[#273048]">Introductions & Greetings</h2>
                    <p className="mt-1 text-[11px] font-semibold text-[#2f80ed]">Personal Information & Daily Routine</p>
                    <p className="mt-2 text-[11px] leading-5 text-[#7f8aa0]">
                      Today we are going to learn how to introduce ourselves,
                      ask simple questions and talk about personal information.
                    </p>
                    <div className="mt-4 rounded-xl border border-[#e8f1fc] bg-[#f8fbff] p-3">
                      <p className="text-[10px] font-bold text-[#47536d]">Полезные фразы урока</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {["Hello, my name is Alex", "Where are you from?", "Nice to meet you!"].map((phrase) => (
                          <span key={phrase} className="rounded-md border border-[#dbe7f7] bg-white px-2 py-1 text-[9.5px] font-semibold text-[#3d4b68] shadow-2xs">{phrase}</span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-5 border-t border-[#f2f5fb]">
                      <span className="flex h-7 items-center gap-1 rounded-lg bg-[#f4f7fc] px-2.5 text-[9.5px] font-semibold text-[#8994aa]">← Назад</span>
                      <span className="text-[10px] font-bold text-[#7f8aa0]">1 из 4 заданий</span>
                      <span className="flex h-7 items-center gap-1 rounded-lg bg-[#2f80ed] px-2.5 text-[9.5px] font-bold text-white shadow-xs">Далее →</span>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white p-3.5 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="h-16 rounded-xl bg-gradient-to-r from-[#2f80ed] to-[#56ccf2] p-2.5 text-white flex flex-col justify-between shadow-xs">
                        <span className="text-[8.5px] font-bold uppercase tracking-wider text-white/80">Unit 1 · A1 Starter</span>
                        <p className="text-[11px] font-extrabold leading-tight">Introductions & Routine</p>
                      </div>
                      <div className="mt-3 h-px bg-[#edf1f8]" />
                      <p className="mt-2.5 text-[9.5px] font-bold text-[#5c6881]">Разделы урока</p>
                      <div className="mt-2 space-y-2">
                        {["1. Welcome & Presentation", "2. Choose the greeting", "3. Complete the blanks", "4. Match the pairs"].map((section, index) => (
                          <div key={section} className={`flex items-start gap-2 text-[9px] leading-3.5 ${index === 0 ? "font-bold text-[#2f80ed]" : "text-[#7f8c9f]"}`}>
                            <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${index === 0 ? "bg-[#2f80ed]" : "bg-[#d5ddeb]"}`} />
                            {section}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 rounded-lg bg-[#e8f8f1] p-2 text-center text-[9px] font-bold text-[#159b6c]">
                      ✓ Автопроверка активна
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[1200px] px-4 pb-12 sm:px-6">
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-y-0">
              {[
                ["6", "уровней CEFR"],
                ["23", "типа заданий"],
                ["100%", "контроль доступа"],
                ["0 ₽", "быстрый старт"],
              ].map(([value, label]) => (
                <div key={label} className="px-5 py-4 text-center">
                  <p className="font-mono text-[22px] font-bold tracking-tight text-slate-900">{value}</p>
                  <p className="mt-0.5 text-[11.5px] font-medium text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto w-full max-w-[1240px] px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-[650px] text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2f80ed]">Возможности</span>
            <h2 className="mt-3 text-[32px] font-extrabold tracking-[-0.045em] text-[#18203a] sm:text-[38px]">
              Всё, что нужно для современного урока
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[#7c879f]">
              От конструктора карточек до проверки домашних работ и статистики.
              Учитель управляет обучением, ученик видит только своё.
            </p>
          </div>
          <div className="stagger mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Layers3, title: "Карточки уроков", text: "Секции, задания и материалы собираются в удобный конструктор.", tone: "bg-[#eaf3ff] text-[#2f80ed]" },
              { icon: FileQuestion, title: "23 типа заданий", text: "Тесты, пропуски, пары, аудио, Speaking, Writing и другие форматы.", tone: "bg-[#f0eeff] text-[#6f5ce8]" },
              { icon: ClipboardCheck, title: "Проверка работ", text: "Баллы, комментарии, возврат на исправление и готовые оценки.", tone: "bg-[#e8f8f1] text-[#159b6c]" },
              { icon: Users, title: "Группы и ученики", text: "Создавайте группы, приглашайте учеников и назначайте задания.", tone: "bg-[#fff5e6] text-[#d88a1c]" },
              { icon: BarChart3, title: "Прозрачный прогресс", text: "Статистика по ученикам, группам, срокам и средним результатам.", tone: "bg-[#e7f9fc] text-[#1597aa]" },
              { icon: ShieldCheck, title: "Безопасный доступ", text: "Ученик не увидит чужие ответы или невыданные карточки.", tone: "bg-[#ffedef] text-[#e04c5c]" },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card card-hover p-5">
                  <span className={`grid h-11 w-11 place-items-center rounded-[14px] ${feature.tone}`}>
                    <Icon size={21} strokeWidth={1.9} />
                  </span>
                  <h3 className="mt-4 text-[15px] font-bold text-[#29324a]">{feature.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-6 text-[#818ba3]">{feature.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="how" className="border-y border-[#edf1f8] bg-[#f8fbff] py-20">
          <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
            <div className="mx-auto max-w-[600px] text-center">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2f80ed]">Как это работает</span>
              <h2 className="mt-3 text-[32px] font-extrabold tracking-[-0.045em] text-[#18203a] sm:text-[38px]">
                От идеи до результата — 4 шага
              </h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-4">
              {[
                { number: "01", icon: BookOpen, title: "Создайте карточку", text: "Выберите тип и добавьте секции с заданиями." },
                { number: "02", icon: Users, title: "Назначьте ученикам", text: "Одному ученику, нескольким или целой группе." },
                { number: "03", icon: GraduationCap, title: "Ученик выполняет", text: "Ответы сохраняются автоматически, прогресс виден." },
                { number: "04", icon: ClipboardCheck, title: "Проверьте и оцените", text: "Поставьте баллы, оставьте комментарий и верните при необходимости." },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="relative rounded-2xl border border-[#e7eef9] bg-white p-5">
                    <span className="text-[11px] font-extrabold tracking-[0.12em] text-[#b7c3d6]">{step.number}</span>
                    <span className="mt-4 grid h-10 w-10 place-items-center rounded-xl bg-[#eaf3ff] text-[#2f80ed]">
                      <Icon size={19} />
                    </span>
                    <h3 className="mt-4 text-[14px] font-bold text-[#29324a]">{step.title}</h3>
                    <p className="mt-1.5 text-[12px] leading-5 text-[#8792a8]">{step.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1240px] px-4 py-20 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2f80ed]">Уровни</span>
              <h2 className="mt-3 text-[32px] font-extrabold tracking-[-0.045em] text-[#18203a] sm:text-[38px]">
                Путь от A1 до C2
              </h2>
              <p className="mt-3 max-w-md text-[14px] leading-7 text-[#7c879f]">
                Учитель сам выбирает уровень для каждой карточки. Уровни помогают
                сортировать материалы и выстраивать понятную траекторию.
              </p>
              <Link href="/levels" className="btn btn-secondary mt-5">
                Смотреть уровни <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {LEVELS.map((level, index) => (
                <Link
                  key={level.value}
                  href="/levels"
                  className="group flex items-center gap-3 rounded-2xl border border-[#e9eef7] bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-[#cfe2fb] hover:shadow-[0_12px_30px_rgba(40,78,130,0.08)]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#eaf3ff] to-[#f7fbff] text-[13px] font-extrabold text-[#2f80ed]">
                    {level.value}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-[#29324a]">{level.label}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-[#929cb0]">{level.description}</p>
                  </div>
                  <ArrowRight size={14} className="text-[#c3ccdc] transition group-hover:translate-x-0.5 group-hover:text-[#2f80ed]" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1200px] px-4 pb-20 sm:px-6">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 px-6 py-12 text-white sm:px-12 sm:py-14">
            <div className="flex flex-wrap items-center justify-between gap-8">
              <div className="max-w-[580px]">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-400">
                  Начните работу
                </p>
                <h2 className="mt-3 text-[28px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[36px]">
                  Соберите свой первый урок за пару минут
                </h2>
                <p className="mt-3 text-[14px] leading-7 text-slate-400">
                  Зарегистрируйтесь как учитель или ученик. Вы создаёте только те материалы и задания, которые нужны вашим группам.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={user ? "/app" : "/register?role=teacher"} className="btn btn-lg bg-white text-slate-900 hover:bg-slate-100">
                  {user ? "Перейти в кабинет" : "Я учитель"} <ArrowRight size={16} />
                </Link>
                <Link href={user ? "/app" : "/register"} className="btn btn-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700">
                  {user ? "Открыть обучение" : "Я ученик"}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
