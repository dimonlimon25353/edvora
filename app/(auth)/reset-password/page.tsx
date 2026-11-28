import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Новый пароль" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";
  if (!token) {
    return (
      <div className="text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ffedef] text-[#e04c5c]">
          !
        </div>
        <h1 className="mt-4 text-[26px] font-extrabold text-[#1e253a]">Ссылка недействительна</h1>
        <p className="mt-2 text-[13.5px] leading-6 text-[#818ba3]">
          Запросите новую ссылку для восстановления пароля.
        </p>
        <Link href="/forgot-password" className="btn btn-primary mt-5">
          Запросить ссылку
        </Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}
