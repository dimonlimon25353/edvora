import { ResetPasswordForm } from "@/components/auth-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Сброс пароля" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string; code?: string; sig?: string; exp?: string }>;
}) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";
  const email = params.email?.trim() ?? "";
  const code = params.code?.trim() ?? "";
  const sig = params.sig?.trim() ?? "";
  const exp = params.exp?.trim() ?? "";

  return <ResetPasswordForm token={token} initialEmail={email} initialCode={code} sig={sig} exp={exp} />;
}
