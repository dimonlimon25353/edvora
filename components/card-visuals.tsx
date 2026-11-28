"use client";

import { useState } from "react";
import {
  BookOpen,
  FileQuestion,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Headphones,
  ImageIcon,
  Languages,
  Layers3,
  MessageCircle,
  PenTool,
  Sparkles,
} from "lucide-react";
import type { CardType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const PRESET_COVERS = [
  {
    id: "cover-travel",
    title: "Путешествия и диалоги",
    gradient: "from-[#2f80ed] to-[#56ccf2]",
    textColor: "#ffffff",
    icon: Globe,
    accent: "Travel & Culture",
  },
  {
    id: "cover-grammar",
    title: "Грамматика и правила",
    gradient: "from-[#6f5ce8] to-[#9b8cf4]",
    textColor: "#ffffff",
    icon: PenTool,
    accent: "English Grammar",
  },
  {
    id: "cover-vocab",
    title: "Лексика и слова",
    gradient: "from-[#10b981] to-[#34d399]",
    textColor: "#ffffff",
    icon: Languages,
    accent: "Vocabulary Builder",
  },
  {
    id: "cover-speaking",
    title: "Разговорная речь",
    gradient: "from-[#f59e0b] to-[#fbbf24]",
    textColor: "#ffffff",
    icon: MessageCircle,
    accent: "Speaking Club",
  },
  {
    id: "cover-listening",
    title: "Аудирование и подкасты",
    gradient: "from-[#ec4899] to-[#f472b6]",
    textColor: "#ffffff",
    icon: Headphones,
    accent: "Listening Skills",
  },
  {
    id: "cover-exam",
    title: "Подготовка к тестам",
    gradient: "from-[#3b82f6] to-[#1d4ed8]",
    textColor: "#ffffff",
    icon: GraduationCap,
    accent: "Exam Preparation",
  },
];

export function cardTypeIcon(type: string) {
  switch (type) {
    case "lesson":
      return BookOpen;
    case "homework":
      return FileText;
    case "test":
      return FileQuestion;
    case "material":
      return FolderOpen;
    default:
      return Layers3;
  }
}

export function cardTypeTone(type: string) {
  switch (type) {
    case "lesson":
      return "bg-[#eaf3ff] text-[#2f80ed]";
    case "homework":
      return "bg-[#e8f8f1] text-[#159b6c]";
    case "test":
      return "bg-[#f0eeff] text-[#6f5ce8]";
    case "material":
      return "bg-[#fff5e6] text-[#d88a1c]";
    default:
      return "bg-[#f0f3f9] text-[#6f7a92]";
  }
}

export function CardTypeIcon({
  type,
  size = 18,
  className,
}: {
  type: string;
  size?: number;
  className?: string;
}) {
  const Icon = cardTypeIcon(type);
  return <Icon size={size} className={className} strokeWidth={1.9} />;
}

export function CardCover({
  cover,
  type,
  level,
  className,
  iconSize = 28,
}: {
  cover?: string | null;
  type: string;
  level?: string;
  className?: string;
  iconSize?: number;
}) {
  const [imgError, setImgError] = useState(false);

  // Check if cover matches one of the preset covers
  const preset = PRESET_COVERS.find((p) => p.id === cover);
  if (preset) {
    const PresetIcon = preset.icon;
    return (
      <div
        className={cn(
          "relative flex flex-col justify-between overflow-hidden bg-gradient-to-br p-4 text-white",
          preset.gradient,
          className,
        )}
      >
        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/20 blur-xl" />
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider backdrop-blur">
            {level || "A1"}
          </span>
          <PresetIcon size={18} className="text-white/80" />
        </div>
        <div className="relative z-10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
            {preset.accent}
          </p>
          <p className="font-extrabold text-[13px] leading-snug drop-shadow-sm">
            {preset.title}
          </p>
        </div>
      </div>
    );
  }

  if (cover && !imgError) {
    return (
      <div className={cn("relative overflow-hidden bg-[#edf3fb]", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt=""
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
        {level ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[9.5px] font-extrabold text-white backdrop-blur">
            {level}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br",
        type === "lesson" && "from-[#e7f2ff] via-[#f3f8ff] to-[#dceeff] text-[#2f80ed]",
        type === "homework" && "from-[#e9fbf4] via-[#f5fdf9] to-[#d9f7e9] text-[#159b6c]",
        type === "test" && "from-[#f0edff] via-[#f8f6ff] to-[#e6e0ff] text-[#6f5ce8]",
        type === "material" && "from-[#fff5e3] via-[#fffbf2] to-[#ffefd4] text-[#d88a1c]",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-5 -top-6 h-24 w-24 rounded-full bg-white/40" />
      <div className="pointer-events-none absolute -bottom-8 -left-5 h-24 w-24 rounded-full bg-white/35" />
      <div className="relative flex flex-col items-center gap-2">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/80 shadow-sm backdrop-blur">
          <CardTypeIcon type={type} size={iconSize} />
        </span>
        {level ? (
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold tracking-wide backdrop-blur">
            {level}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function LevelBadge({ level, className }: { level: string; className?: string }) {
  const tone =
    level === "A1"
      ? "bg-[#e8f8f1] text-[#15805d]"
      : level === "A2"
        ? "bg-[#eaf3ff] text-[#2470cf]"
        : level === "B1"
          ? "bg-[#f0eeff] text-[#6656db]"
          : level === "B2"
            ? "bg-[#fff5e6] text-[#b9740f]"
            : level === "C1"
              ? "bg-[#ffeef5] text-[#c2417d]"
              : "bg-[#e7f9fc] text-[#138fa3]";
  return <span className={cn("badge", tone, className)}>{level}</span>;
}
