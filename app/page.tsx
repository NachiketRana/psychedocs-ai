import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getAuthSession();

  if (!session) {
    redirect("/login");
  }

  const { role, doctor_status } = session.profile;

  if (role === "admin") {
    redirect("/admin");
  }

  if (role === "doctor") {
    redirect(doctor_status === "approved" ? "/clinician" : "/clinician/pending");
  }

  redirect("/dashboard");
}
