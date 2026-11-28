import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Layers3,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LEVELS } from "@/lib/types";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Шкала уровней английского CEFR" };

const levelDetails = [
  {
    level: "A1",
    title: "Beginner / Starter",
    rus: "Начальный",
    words: "500 – 1 000 слов",
    color: "from-[#2f80ed] to-[#56ccf2]",
    badgeBg: "bg-[#eaf3ff] text-[#2f80ed]",
    summary:
      "Понимание и использование базовых повседневных фраз: приветствия, рассказ о себе, заказ в кафе, простые вопросы собеседнику.",
    skills: [
      "Умение поздороваться, представиться и назвать свою профессию",
      "Счёт, дни недели, время, простые покупки",
      "Понимание коротких объявлений и вывесок",
      "Простые грамматические структуры: to be, Present Simple",
    ],
    sampleSentence: "Hello! My name is Alex, I am from London and I work as a designer.",
  },
  {
    level: "A2",
    title: "Elementary",
    rus: "Элементарный",
    words: "1 000 – 2 000 слов",
    color: "from-[#10b981] to-[#34d399]",
    badgeBg: "bg-[#e8f8f1] text-[#159b6c]",
    summary:
      "Общение на знакомые бытовые темы: семья, хобби, покупки, путешествия, ориентирование в городе и описание прошлого опыта.",
    skills: [
      "Обсуждение планов на выходные и рассказ о недавних событиях",
      "Заказ билетов, бронирование отеля, заказ еды в ресторане",
      "Чтение простых писем, коротких историй и инструкций",
      "Времена: Past Simple, Future Simple, Present Continuous, модальные can/must",
    ],
    sampleSentence: "Yesterday we visited a wonderful museum and then had dinner by the river.",
  },
  {
    level: "B1",
    title: "Intermediate",
    rus: "Средний",
    words: "2 000 – 3 500 слов",
    color: "from-[#8b5cf6] to-[#a78bfa]",
    badgeBg: "bg-[#f0eeff] text-[#6f5ce8]",
    summary:
      "Уверенное общение в поездках, обсуждение абстрактных тем, изложение собственного мнения, понимание радиопередач и фильмов с субтитрами.",
    skills: [
      "Поддержание диалога с носителем языка на повседневные темы",
      "Аргументация своей точки зрения, сравнение вариантов",
      "Написание личных писем, эссе и отзывов",
      "Времена: Present Perfect, Past Continuous, Conditionals (0, 1, 2)",
    ],
    sampleSentence: "If I have more free time next month, I would definitely start learning a second language.",
  },
  {
    level: "B2",
    title: "Upper-Intermediate",
    rus: "Выше среднего",
    words: "3 500 – 5 000 слов",
    color: "from-[#f59e0b] to-[#fbbf24]",
    badgeBg: "bg-[#fff7ea] text-[#d98214]",
    summary:
      "Свободная спонтанная речь, понимание сложных текстов по специальности, просмотр фильмов в оригинале, участие в дискуссиях.",
    skills: [
      "Беглая речь без заметных пауз на поиск слов",
      "Понимание идиом, фразовых глаголов и юмора",
      "Написание официальных писем, отчетов и аналитических текстов",
      "Времена: Past Perfect, Passive Voice, Conditionals (3, Mixed), Reported Speech",
    ],
    sampleSentence: "Despite facing significant difficulties, the team managed to deliver the project on schedule.",
  },
  {
    level: "C1",
    title: "Advanced",
    rus: "Продвинутый",
    words: "5 000 – 8 000 слов",
    color: "from-[#ec4899] to-[#f472b6]",
    badgeBg: "bg-[#fdf2f8] text-[#db2777]",
    summary:
      "Понимание скрытых смыслов, нюансов стилистики, свободное владение профессиональным и академическим языком на конференциях и переговорах.",
    skills: [
      "Гибкое использование языка для социальных, научных и деловых целей",
      "Чтение сложной неадаптированной литературы и научных статей",
      "Чёткое, хорошо структурированное изложение сложных тем",
      "Инверсия, сложные причастные обороты, богатая лексическая вариативность",
    ],
    sampleSentence: "Seldom does an opportunity arise that combines rigorous academic research with tangible societal impact.",
  },
  {
    level: "C2",
    title: "Proficiency",
    rus: "В совершенстве",
    words: "8 000+ слов",
    color: "from-[#6366f1] to-[#818cf8]",
    badgeBg: "bg-[#eef2ff] text-[#4f46e5]",
    summary:
      "Уровень образованного носителя языка: лёгкое понимание любой устной и письменной речи, владение сарказмом, каламбурами и тончайшими оттенками смысла.",
    skills: [
      "Мгновенное перефразирование мыслей любой сложности",
      "Понимание диалектов, акцентов и культурных отсылок",
      "Абсолютная беглость и точность формулировок",
      "Написание научных монографий и публицистики",
    ],
    sampleSentence: "His nuanced discourse shed light on subtleties hitherto overlooked by contemporary scholars.",
  },
];

export default async function LevelsPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#fbfcff]">
      <PublicHeader user={user} />

      <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
        {/* Header Banner */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e8fd] bg-white px-3.5 py-1.5 text-[11.5px] font-bold text-[#2f80ed] shadow-sm">
            <Compass size={14} /> Международный стандарт CEFR
          </span>
          <h1 className="mt-4 text-[34px] font-extrabold tracking-tight text-[#1a233b] sm:text-[44px]">
            Уровни владения английским языком
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-[14.5px] leading-7 text-[#6a7791]">
            Общеевропейская шкала языковых компетенций (CEFR) делит владение языком на 6 ступеней — от начального A1 до свободного C2.
          </p>

          {user && (
            <div className="mx-auto mt-6 inline-flex items-center gap-3 rounded-2xl border border-[#d8e6fa] bg-white p-3.5 shadow-sm">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#2f80ed] font-black text-white">
                {user.level || "A1"}
              </span>
              <div className="text-left">
                <p className="text-[12px] font-bold text-[#242e47]">
                  Ваш уровень в профиле: <span className="text-[#2f80ed]">{user.level || "A1"}</span>
                </p>
                <p className="text-[11px] text-[#8693a8]">
                  {user.role === "student" ? "Выполняйте задания для перехода на следующий уровень" : "Преподаватель EDVORA"}
                </p>
              </div>
              <Link
                href={user.role === "student" ? "/student/results" : "/teacher/cards"}
                className="btn btn-primary btn-sm ml-2"
              >
                {user.role === "student" ? "Мой прогресс" : "Мои карточки"} <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>

        {/* Level Cards Grid */}
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {levelDetails.map((item) => {
            const isUserLevel = user?.level === item.level;
            return (
              <div
                key={item.level}
                className={`relative flex flex-col overflow-hidden rounded-[24px] border bg-white p-6 transition-all duration-200 hover:shadow-lg ${
                  isUserLevel
                    ? "border-[#2f80ed] shadow-[0_12px_36px_rgba(47,128,237,0.14)] ring-2 ring-[#2f80ed]/20"
                    : "border-[#e6ecf6] shadow-sm hover:border-[#ccdcf4]"
                }`}
              >
                {isUserLevel && (
                  <span className="absolute right-4 top-4 rounded-full bg-[#2f80ed] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                    Ваш уровень
                  </span>
                )}

                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${item.color} text-[20px] font-black text-white shadow-md`}
                  >
                    {item.level}
                  </span>
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#202942]">{item.title}</h3>
                    <p className="text-[11.5px] font-semibold text-[#8692a7]">{item.rus} · {item.words}</p>
                  </div>
                </div>

                <p className="mt-4 text-[12.5px] leading-6 text-[#5b6883]">{item.summary}</p>

                <div className="mt-5 space-y-2 border-t border-[#f0f4fb] pt-4">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9aa6bd]">
                    Что вы умеете на этом уровне:
                  </p>
                  {item.skills.map((skill) => (
                    <div key={skill} className="flex items-start gap-2 text-[11.5px] text-[#424e68]">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#22b07d]" />
                      <span>{skill}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-5">
                  <div className="rounded-xl bg-[#f6f9fe] p-3 text-[11px] text-[#4d5973]">
                    <span className="font-bold text-[#2f80ed]">Пример фразы: </span>
                    <span className="italic">«{item.sampleSentence}»</span>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      href={user ? `/student/lessons` : `/register`}
                      className="btn btn-soft btn-sm w-full"
                    >
                      Изучать материалы {item.level}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
