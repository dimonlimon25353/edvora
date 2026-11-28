import Link from "next/link";

export function Logo({
  href = "/",
  size = "md",
  subtitle,
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}) {
  const dims = size === "lg" ? 42 : size === "sm" ? 30 : 36;
  const text = size === "lg" ? "text-[26px]" : size === "sm" ? "text-[18px]" : "text-[22px]";
  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <svg
        width={dims}
        height={dims}
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(47,128,237,0.22)]"
      >
        <defs>
          <linearGradient id="logo-grad" x1="8" y1="10" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#55b7ff" />
            <stop offset="1" stopColor="#2f80ed" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#logo-grad)" />
        <path
          d="M22 17h14.5c7.5 0 12 4.1 12 10.3 0 3.7-1.6 6.6-4.5 8.4 3.9 1.5 6.2 4.6 6.2 8.7C50.2 51 45.1 55 37 55H22V17Zm12.8 15.4c2.9 0 4.5-1.2 4.5-3.7 0-2.3-1.6-3.5-4.6-3.5h-4.9v7.2h5Zm.8 15.4c3.3 0 5-1.2 5-3.8 0-2.5-1.8-3.8-5.1-3.8h-5.7v7.6h5.8Z"
          fill="white"
          opacity=".96"
        />
        <circle cx="49" cy="15" r="6" fill="#FFB55B" />
      </svg>
      <span className="leading-none">
        <span className={`${text} font-black tracking-[-0.03em] text-[#1e253a]`}>
          EDVORA
        </span>
        {subtitle ? (
          <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#2f80ed]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
