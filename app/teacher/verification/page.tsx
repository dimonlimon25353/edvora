import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth";
import { getTeacherVerification } from "@/lib/teacher-verification";
import { TeacherVerificationTest } from "@/components/teacher-verification-test";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Верификация квалификации преподавателя · EDVORA",
};

export default async function TeacherVerificationPage() {
  const user = await requireTeacher();
  const verification = getTeacherVerification(user.id);

  return (
    <div className="py-4">
      <Suspense fallback={<div className="p-8 text-center text-slate-500">Загрузка...</div>}>
        <TeacherVerificationTest
          initialState={verification}
          userName={user.name}
        />
      </Suspense>
    </div>
  );
}
