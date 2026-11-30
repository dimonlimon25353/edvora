import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileQuestion,
  Layers3,
  Play,
  ShieldCheck,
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
    <div className="min-h-screen bg-[#faf7f2] text-[#1a1917]">
      <PublicHeader user={user} />

      <main>
        {/* Центрированный editorial Hero */}
        <section className="border-b border-[#e5dfd3] px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-[820px] text-center">
            <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#b84a27]">
              Платформа для преподавания английского
            </p>
            <h1 className="mt-4 font-serif text-[42px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#1a1917] sm:text-[58px]">
              Уроки английского, собранные{" "}
              <span className="italic text-[#1b4332]">как хорошая книга</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[600px] text-[16px] leading-7 text-[#5c564e]">
              Конструктор интерактивных карточек, домашних заданий и тестов. Без бесконечных таблиц, разрозненных файлов и ручной рутины.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href={user ? (user.role === "teacher" ? "/teacher" : "/student") : "/register"}
                className="btn btn-primary btn-lg"
              >
                {user ? "Открыть кабинет" : "Начать работу"} <ArrowRight size={16} />
              </Link>
              <Link href="#how" className="btn btn-secondary btn-lg">
                <Play size={14} /> Как это устроено
              </Link>
            </div>
          </div>

          {/* Широкий журнальный превью-блок урока */}
          <div className="mx-auto mt-14 max-w-[1060px] overflow-hidden rounded-xl border border-[#dcd4c6] bg-white shadow-[0_20px_50px_rgba(26,25,23,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efeae0] bg-[#f6f3ec] px-5 py-3 text-[12px]">
              <div className="flex items-center gap-2.5">
                <span className="font-serif font-bold italic text-[#1b4332]">Edvora</span>
                <span className="text-[#c5bdb0]">/</span>
                <span className="font-medium text-[#5c564e]">Unit 01 · Introductions & Daily Routine</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11.5px]">
                <span className="rounded bg-[#e9f2ed] px-2 py-0.5 font-semibold text-[#1b4332]">Уровень A1</span>
                <span className="text-[#6e685f]">Прогресс 65%</span>
              </div>
            </div>

            <div className="grid divide-y divide-[#efeae0] md:grid-cols-[1.4fr_0.6fr] md:divide-x md:divide-y-0">
              <div className="p-6 sm:p-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#b84a27]">
                  Секция 01 · Grammar & Vocabulary
                </p>
                <h2 className="mt-2 font-serif text-[26px] font-semibold text-[#1a1917]">
                  Introductions & Greetings
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-[#5c564e]">
                  Научитесь уверенно представлять себя, задавать базовые вопросы собеседнику и говорить о повседневных делах.
                </p>

                <div className="mt-6 rounded-lg border border-[#e5dfd3] bg-[#faf7f2] p-4">
                  <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a7369]">
                    Ключевые выражения урока
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[
                      "Hello, my name is Alex",
                      "Where are you from?",
                      "Nice to meet you!",
                    ].map((phrase) => (
                      <span
                        key={phrase}
                        className="rounded-md border border-[#dcd4c6] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#1a1917]"
                      >
                        {phrase}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#fcfaf6] p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#857e73]">
                  План занятия
                </p>
                <div className="mt-4 space-y-3 text-[13px]">
                  {[
                    "01. Welcome & Presentation",
                    "02. Choose the greeting",
                    "03. Complete the blanks",
                    "04. Match the pairs",
                  ].map((item, idx) => (
                    <div
                      key={item}
                      className={`flex items-center gap-2.5 ${
                        idx === 0 ? "font-semibold text-[#1b4332]" : "text-[#6e685f]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          idx === 0 ? "bg-[#1b4332]" : "bg-[#d4ccc0]"
                        }`}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 border-t border-[#e5dfd3] pt-4 font-mono text-[11.5px] text-[#1b6b46]">
                  ✓ Автопроверка включена
                </div>
              </div>
            </div>
          </div>

          {/* Лаконичная полоса цифр */}
          <div className="mx-auto mt-12 grid max-w-[960px] grid-cols-2 gap-y-6 border-t border-[#e5dfd3] pt-8 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-[#e5dfd3]">
            {[
              ["6", "уровней CEFR"],
              ["23", "формата заданий"],
              ["100%", "разделение доступа"],
              ["0 ₽", "старт для работы"],
            ].map(([val, label]) => (
              <div key={label} className="text-center">
                <p className="font-serif text-[28px] font-semibold text-[#1a1917]">{val}</p>
                <p className="mt-1 text-[12px] text-[#6e685f]">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Секция возможностей — чистая сетка с тонкими разделителями */}
        <section id="features" className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6">
          <div className="max-w-[560px]">
            <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#b84a27]">
              Возможности
            </p>
            <h2 className="mt-3 font-serif text-[34px] font-semibold leading-tight tracking-[-0.02em] text-[#1a1917] sm:text-[40px]">
              Всё нужное для урока — без визуального шума
            </h2>
          </div>

          <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Layers3,
                title: "Карточки уроков",
                text: "Секции, объяснения и упражнения собираются в единый структурированный урок.",
              },
              {
                icon: FileQuestion,
                title: "23 типа заданий",
                text: "Тесты, пропуски, сопоставления, аудио, Speaking и Writing в одном месте.",
              },
              {
                icon: ClipboardCheck,
                title: "Проверка и оценки",
                text: "Автопроверка тестов плюс удобная ручная проверка открытых ответов.",
              },
              {
                icon: Users,
                title: "Группы и ученики",
                text: "Приглашайте студентов по ссылке, объединяйте в группы и выдавайте задания.",
              },
              {
                icon: BarChart3,
                title: "Аналитика прогресса",
                text: "Прозрачная статистика по каждому ученику, среднему баллу и срокам сдачи.",
              },
              {
                icon: ShieldCheck,
                title: "Строгий доступ",
                text: "Ученики видят только назначенные им материалы и никогда — чужие ответы.",
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="border-t border-[#e5dfd3] pt-5">
                  <div className="flex items-center gap-2.5 text-[#1b4332]">
                    <Icon size={18} strokeWidth={1.9} />
                    <h3 className="text-[16px] font-bold text-[#1a1917]">{feature.title}</h3>
                  </div>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-[#5c564e]">
                    {feature.text}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Контрастная изумрудно-зелёная полоса "Как это работает" */}
        <section id="how" className="bg-[#122e22] py-20 text-[#faf7f2]">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
            <div className="max-w-[540px]">
              <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#a7d7be]">
                Процесс работы
              </p>
              <h2 className="mt-3 font-serif text-[34px] font-semibold leading-tight sm:text-[40px]">
                От идеи до результата — четыре шага
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-4">
              {[
                { num: "01", title: "Соберите карточку", text: "Выберите тип урока и добавьте секции с упражнениями." },
                { num: "02", title: "Назначьте группе", text: "Выдайте материал одному ученику или целому классу." },
                { num: "03", title: "Ученик решает", text: "Ответы сохраняются по мере заполнения без потери данных." },
                { num: "04", title: "Проверьте работу", text: "Поставьте оценку, оставьте комментарий и проследите прогресс." },
              ].map((step) => (
                <div key={step.num} className="border-t border-[#2c5743] pt-5">
                  <span className="font-serif text-[26px] italic text-[#95c9ae]">{step.num}</span>
                  <h3 className="mt-3 text-[16px] font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#c6dad0]">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Секция уровней A1–C2 */}
        <section className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div>
              <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#b84a27]">
                Система CEFR
              </p>
              <h2 className="mt-3 font-serif text-[34px] font-semibold leading-tight text-[#1a1917] sm:text-[40px]">
                Путь от A1 до C2
              </h2>
              <p className="mt-3.5 text-[14.5px] leading-7 text-[#5c564e]">
                Преподаватель сам задаёт уровень каждой карточки, выстраивая понятную учебную траекторию для студентов.
              </p>
              <Link href="/levels" className="btn btn-secondary mt-6">
                Подробнее об уровнях <ArrowRight size={15} />
              </Link>
            </div>

            <div className="divide-y divide-[#e5dfd3] border-y border-[#e5dfd3] bg-white">
              {LEVELS.map((level) => (
                <Link
                  key={level.value}
                  href="/levels"
                  className="group flex items-center gap-4 px-5 py-4 transition hover:bg-[#f7f3eb]"
                >
                  <span className="font-mono text-[15px] font-bold text-[#1b4332]">
                    {level.value}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#1a1917]">{level.label}</p>
                    <p className="mt-0.5 truncate text-[12.5px] text-[#6e685f]">{level.description}</p>
                  </div>
                  <ArrowRight size={15} className="text-[#a39b8e] transition group-hover:translate-x-1 group-hover:text-[#1b4332]" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Финальный призыв */}
        <section className="mx-auto w-full max-w-[1200px] px-4 pb-20 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-[#dcd4c6] bg-[#f2ede4] px-7 py-10 sm:px-10">
            <div className="max-w-[580px]">
              <h2 className="font-serif text-[28px] font-semibold leading-tight text-[#1a1917] sm:text-[34px]">
                Попробуйте собрать свой первый урок
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#5c564e]">
                Зарегистрируйтесь как преподаватель или ученик — и начните работу без лишних настроек.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={user ? "/app" : "/register?role=teacher"} className="btn btn-primary btn-lg">
                {user ? "Перейти в кабинет" : "Я учитель"} <ArrowRight size={16} />
              </Link>
              <Link href={user ? "/app" : "/register"} className="btn btn-secondary btn-lg">
                {user ? "Открыть обучение" : "Я ученик"}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
