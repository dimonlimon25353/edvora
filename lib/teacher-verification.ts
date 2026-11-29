import { get, run } from "./db";
import { nowIso } from "./utils";

export interface NativeQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClientQuestion {
  id: number;
  question: string;
  options: string[];
}

export interface TeacherVerificationRecord {
  user_id: string;
  status: "pending" | "passed" | "failed";
  score: number;
  total_questions: number;
  test_started_at: string | null;
  passed_at: string | null;
  last_attempt_at: string | null;
  cooldown_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface VerificationState {
  status: "pending" | "passed" | "failed";
  score: number;
  totalQuestions: number;
  passedAt: string | null;
  lastAttemptAt: string | null;
  cooldownUntil: string | null;
  isOnCooldown: boolean;
  cooldownRemainingHours: number;
  cooldownRemainingDays: number;
  cooldownRemainingFormatted: string;
  canTakeTest: boolean;
  passingScore: number;
}

export const PASSING_SCORE = 16; // 80% (16 of 20)
export const TEST_DURATION_SECONDS = 600; // 10 minutes (600 seconds)
export const COOLDOWN_DAYS = 7; // 7 days cooldown on fail

export const NATIVE_QUESTIONS: NativeQuestion[] = [
  {
    id: 1,
    question: "The spokesperson’s off-the-record comments were completely _______ and did not reflect the agreed cabinet policy.",
    options: ["in the offing", "off the cuff", "at a pinch", "on the blink"],
    correctIndex: 1,
    explanation: "'Off the cuff' means spoken spontaneously or impromptu without prior preparation.",
  },
  {
    id: 2,
    question: "Scarcely _______ the conference hall when the sudden fire alarm began to sound.",
    options: ["did the delegates enter", "the delegates entered", "had the delegates entered", "were the delegates entering"],
    correctIndex: 2,
    explanation: "Negative adverbials such as 'Scarcely' trigger inversion of auxiliary verb and subject: 'Scarcely had the delegates entered...'",
  },
  {
    id: 3,
    question: "The economic downturn’s negative impact was partially _______ by robust domestic consumer spending.",
    options: ["mitigated", "alleviated", "diluted", "appeased"],
    correctIndex: 0,
    explanation: "'Mitigate' is the precise natural collocation used for reducing the severity of economic losses, damages, or risks.",
  },
  {
    id: 4,
    question: "His explanation was so convoluted and full of digressions that it merely _______ the core issue.",
    options: ["corroborated", "elucidated", "reiterated", "obfuscated"],
    correctIndex: 3,
    explanation: "'Obfuscate' means to make obscure, unclear, or bewildering.",
  },
  {
    id: 5,
    question: "After five arduous years of scientific research, his groundbreaking thesis finally came to _______.",
    options: ["zenith", "fruition", "culmination", "blossom"],
    correctIndex: 1,
    explanation: "'Come to fruition' is an established English idiom meaning to achieve success or realization.",
  },
  {
    id: 6,
    question: "The university charter strictly stipulates that each faculty dean _______ present at the annual convocation.",
    options: ["be", "is", "was", "will be"],
    correctIndex: 0,
    explanation: "Verbs expressing command or requirement ('stipulate that') take the subjunctive mood with base verb ('be').",
  },
  {
    id: 7,
    question: "The two coalition partners have been at _______ ever since the controversial tax reform was introduced.",
    options: ["crossroads", "the eleventh hour", "loggerheads", "sixes and sevens"],
    correctIndex: 2,
    explanation: "'At loggerheads' means in violent dispute or stubborn disagreement.",
  },
  {
    id: 8,
    question: "The government sought to _______ the escalating public anxiety by ordering a transparent independent inquiry.",
    options: ["quell", "quash", "snub", "stifle"],
    correctIndex: 0,
    explanation: "'Quell' is the standard high-register verb for putting an end to public disorder, unrest, fears, or doubts.",
  },
  {
    id: 9,
    question: "Given his notorious penchant for exaggeration, you ought to take his financial advice with a _______ of salt.",
    options: ["spoon", "pinch", "handful", "lump"],
    correctIndex: 1,
    explanation: "'Take with a pinch of salt' is the native idiom meaning to view something with skepticism.",
  },
  {
    id: 10,
    question: "His sudden decision to step down from the directorship came completely out of the _______.",
    options: ["mist", "dark", "blue", "fog"],
    correctIndex: 2,
    explanation: "'Out of the blue' means totally unexpectedly or without warning.",
  },
  {
    id: 11,
    question: "No sooner _______ the podium than a burst of enthusiastic applause swept through the auditorium.",
    options: ["the keynote speaker had taken", "had the keynote speaker taken", "did the keynote speaker take", "took the keynote speaker"],
    correctIndex: 1,
    explanation: "Inversion after 'No sooner': 'No sooner had [subject] [past participle] than...'",
  },
  {
    id: 12,
    question: "Despite the relentlessly hostile interrogation by journalists, the secretary never once ruffled his _______.",
    options: ["feathers", "collars", "sleeves", "wings"],
    correctIndex: 0,
    explanation: "'Ruffle someone's feathers' means to upset, irritate, or disconcert someone.",
  },
  {
    id: 13,
    question: "The audit revealed that the discrepancies were due to an _______ oversight rather than fraudulent intent.",
    options: ["insouciant", "impetuous", "imperious", "inadvertent"],
    correctIndex: 3,
    explanation: "'Inadvertent oversight' is the precise formal collocation meaning unintentional neglect or mistake.",
  },
  {
    id: 14,
    question: "The diplomat provided an _______ account of the negotiations, concealing none of the awkward disagreements.",
    options: ["unscathed", "unvarnished", "unhinged", "unwavering"],
    correctIndex: 1,
    explanation: "'Unvarnished account / truth' means plain and straightforward without superficial embellishment.",
  },
  {
    id: 15,
    question: "The substantial tax incentive provided a much-needed shot in the _______ for the domestic manufacturing sector.",
    options: ["foot", "arm", "chest", "leg"],
    correctIndex: 1,
    explanation: "'A shot in the arm' is a well-known native idiom meaning a stimulus or encouragement.",
  },
  {
    id: 16,
    question: "Had the company conducted comprehensive due diligence earlier, it _______ into such severe liabilities.",
    options: ["had not run", "would not run", "would not have run", "did not run"],
    correctIndex: 2,
    explanation: "Inverted third conditional: 'Had [subject] done X, [subject] would not have done Y'.",
  },
  {
    id: 17,
    question: "By repeatedly ignoring regulatory compliance standards, the fintech venture was skating on thin _______.",
    options: ["ice", "glass", "wire", "ground"],
    correctIndex: 0,
    explanation: "'Skating on thin ice' means putting oneself in a precarious, highly risky situation.",
  },
  {
    id: 18,
    question: "Her touching documentary on displaced families struck a _______ with audiences across the world.",
    options: ["note", "bell", "chord", "tone"],
    correctIndex: 2,
    explanation: "'Strike a chord' means to evoke a heartfelt emotional resonance or sympathy.",
  },
  {
    id: 19,
    question: "Far from being an isolated curiosity, algorithmic machine learning is now _______ across modern industries.",
    options: ["ephemeral", "superfluous", "ostentatious", "ubiquitous"],
    correctIndex: 3,
    explanation: "'Ubiquitous' means present, appearing, or found everywhere.",
  },
  {
    id: 20,
    question: "The legal board recommended that we _______ making any public announcement until the investigation concludes.",
    options: ["defer", "deter", "defy", "debunk"],
    correctIndex: 0,
    explanation: "'Defer making an announcement' means to postpone or delay it until a later time.",
  },
];

export function getTeacherVerification(userId: string): VerificationState {
  try {
    const row = get<TeacherVerificationRecord>(
      "SELECT * FROM teacher_verifications WHERE user_id = ?",
      [userId]
    );

    if (!row) {
      return {
        status: "pending",
        score: 0,
        totalQuestions: 20,
        passedAt: null,
        lastAttemptAt: null,
        cooldownUntil: null,
        isOnCooldown: false,
        cooldownRemainingHours: 0,
        cooldownRemainingDays: 0,
        cooldownRemainingFormatted: "",
        canTakeTest: true,
        passingScore: PASSING_SCORE,
      };
    }

    const now = Date.now();
    let isOnCooldown = false;
    let cooldownRemainingHours = 0;
    let cooldownRemainingDays = 0;
    let cooldownRemainingFormatted = "";

    if (row.cooldown_until) {
      const cooldownTime = new Date(row.cooldown_until).getTime();
      if (cooldownTime > now) {
        isOnCooldown = true;
        const diffMs = cooldownTime - now;
        const days = Math.floor(diffMs / (24 * 3600 * 1000));
        const hours = Math.floor((diffMs % (24 * 3600 * 1000)) / (3600 * 1000));
        const minutes = Math.floor((diffMs % (3600 * 1000)) / (60 * 1000));
        cooldownRemainingDays = days;
        cooldownRemainingHours = hours;
        cooldownRemainingFormatted = days > 0
          ? `${days} дн. ${hours} ч.`
          : `${hours} ч. ${minutes} мин.`;
      }
    }

    const canTakeTest = row.status !== "passed" && !isOnCooldown;

    return {
      status: row.status,
      score: row.score,
      totalQuestions: row.total_questions || 20,
      passedAt: row.passed_at,
      lastAttemptAt: row.last_attempt_at,
      cooldownUntil: row.cooldown_until,
      isOnCooldown,
      cooldownRemainingHours,
      cooldownRemainingDays,
      cooldownRemainingFormatted,
      canTakeTest,
      passingScore: PASSING_SCORE,
    };
  } catch (err) {
    console.error("[getTeacherVerification error]", err);
    return {
      status: "pending",
      score: 0,
      totalQuestions: 20,
      passedAt: null,
      lastAttemptAt: null,
      cooldownUntil: null,
      isOnCooldown: false,
      cooldownRemainingHours: 0,
      cooldownRemainingDays: 0,
      cooldownRemainingFormatted: "",
      canTakeTest: true,
      passingScore: PASSING_SCORE,
    };
  }
}

export function isTeacherVerified(userId: string): boolean {
  const v = getTeacherVerification(userId);
  return v.status === "passed";
}

export function getClientQuestions(): ClientQuestion[] {
  return NATIVE_QUESTIONS.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options,
  }));
}
