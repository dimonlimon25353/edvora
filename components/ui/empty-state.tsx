import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state animate-fade-up">
      <span className="empty-icon">
        <Icon size={25} strokeWidth={1.8} />
      </span>
      <h3 className="text-[16px] font-bold text-[#29324a]">{title}</h3>
      <p className="mt-1.5 max-w-md text-[13.5px] leading-6 text-[#818ba3]">
        {description}
      </p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="btn btn-primary btn-sm mt-5">
          {actionLabel}
        </Link>
      ) : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}
