import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "EDVORA · образовательная платформа",
    template: "%s · EDVORA",
  },
  description:
    "EDVORA — современная защищённая образовательная платформа для изучения английского языка: интерактивные карточки уроков, домашние задания, тесты и аналитика успеваемости.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
