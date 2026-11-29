import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Служба поддержки скоро появится · EDVORA" };

export default function SupportUnderConstruction() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-4">
      <div className="max-w-md w-full text-center bg-white border border-[#e2e8f0] rounded-2xl p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-4">
          <Clock size={28} />
        </div>
        <h1 className="text-xl font-bold text-[#1e253a]">Раздел временно недоступен</h1>
        <p className="mt-2 text-sm text-[#64748b]">
          Служба поддержки находится на обновлении и скоро будет запущена.
        </p>
        <Link
          href="/teacher"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2f80ed] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1d61c7] transition"
        >
          <ArrowLeft size={14} /> Вернуться в кабинет
        </Link>
      </div>
    </div>
  );
}
