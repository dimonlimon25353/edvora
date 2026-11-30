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
  const dims = size === "lg" ? 40 : size === "sm" ? 28 : 34;
  const text = size === "lg" ? "text-[24px]" : size === "sm" ? "text-[17px]" : "text-[20px]";
  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <span
        style={{ width: dims, height: dims }}
        className="grid shrink-0 place-items-center rounded-lg bg-[#1b4332] font-serif text-[16px] font-bold italic text-[#faf7f2]"
      >
        E
      </span>
      <span className="leading-none">
        <span className={`${text} font-serif font-bold tracking-[-0.02em] text-[#1a1917]`}>
          Edvora
        </span>
        {subtitle ? (
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b84a27]">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
