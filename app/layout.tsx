import type { Metadata } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { SupportWidget } from "@/components/support/support-widget";

export const metadata: Metadata = {
  title: {
    default: "EDVORA · образовательная платформа",
    template: "%s · EDVORA",
  },
  description:
    "EDVORA — современная защищённая образовательная платформа для изучения английского языка: интерактивные карточки уроков, домашние задания, тесты и аналитика успеваемости.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="ru">
      <body>
        {children}
        <SupportWidget user={user} />
      </body>
    </html>
  );
}
