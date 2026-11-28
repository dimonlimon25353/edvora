"use client";

import { useState } from "react";
import { initials } from "@/lib/utils";

const palettes = [
  ["#dbeafe", "#1d4ed8"],
  ["#dcfce7", "#15803d"],
  ["#fef3c7", "#b45309"],
  ["#f3e8ff", "#7e22ce"],
  ["#ffe4e6", "#be123c"],
  ["#cffafe", "#0e7490"],
];

function palette(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return palettes[Math.abs(hash) % palettes.length];
}

export function Avatar({
  name,
  src,
  size = 38,
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const [background, color] = palette(name || "EDVORA");

  if (src && !imgError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-full object-cover ring-2 ring-white ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ring-white ${className}`}
      style={{
        width: size,
        height: size,
        background,
        color,
        fontSize: Math.max(11, Math.round(size * 0.35)),
      }}
      aria-label={name}
    >
      {initials(name || "?")}
    </span>
  );
}
