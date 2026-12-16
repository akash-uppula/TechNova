import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import DashboardActions from "./dashboard-actions";

export const instant = false;

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-blue-700">TestNova</h1>
            <p className="mt-2 text-slate-600">
              Your learning journey starts here.
            </p>
          </div>

          <DashboardActions />
        </header>

        <section className="mt-10 rounded-xl bg-white p-8 shadow">
          <h2 className="text-2xl font-semibold text-slate-900">
            Welcome, {session.user.name}!
          </h2>

          <p className="mt-2 text-slate-600">{session.user.email}</p>

          <p className="mt-6 text-slate-500">
            Your TestNova academic workspace will appear here.
          </p>
        </section>
      </div>
    </main>
  );
}
