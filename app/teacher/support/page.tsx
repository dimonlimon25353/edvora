import { getCurrentUser } from "@/lib/auth";
import { isSupportEmail } from "@/lib/types";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TeacherSupportRedirect() {
  const user = await getCurrentUser();

  // Если это аккаунт службы поддержки — перенаправляем в изолированную панель админа
  if (user && isSupportEmail(user.email)) {
    redirect("/admin/support");
  }

  // Обычные учителя НЕ имеют доступа к панели поддержки и остаются в своем кабинете
  redirect("/teacher");
}
