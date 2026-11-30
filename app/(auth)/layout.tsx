import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf7f2] text-[#1a1917]">
      <header className="border-b border-[#e5dfd3] bg-[#faf7f2]">
        <div className="mx-auto flex h-[70px] w-full max-w-[1120px] items-center justify-between px-4 sm:px-6">
          <Logo href="/" />
          <Link
            href="/"
            className="text-[13.5px] font-medium text-[#5c564e] transition hover:text-[#1b4332]"
          >
            ← На главную
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[460px] rounded-xl border border-[#e5dfd3] bg-white p-7 shadow-xs sm:p-9">
          {children}
        </div>
      </main>

      <footer className="border-t border-[#e5dfd3] py-5 text-center text-[12px] text-[#7a7369]">
        © {new Date().getFullYear()} Edvora · образовательная платформа
      </footer>
    </div>
  );
}
