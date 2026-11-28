import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/auth-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Регистрация" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "teacher" ? "/teacher" : "/student");
  const params = await searchParams;
  const initialRole = params.role === "teacher" ? "teacher" : "student";
  return <RegisterForm initialRole={initialRole} />;
}
