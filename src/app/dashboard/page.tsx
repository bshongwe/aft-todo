import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { TaskWorkspace } from "@/components/task-workspace";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar">
        <Link className="brand" href="/">
          <span className="brand-mark">a</span>
          <span>AFT ToDo</span>
        </Link>
        <div className="dashboard-user">
          <span>{session.user.name}</span>
          <SignOutButton />
        </div>
      </header>
      <section className="dashboard-content">
        <div className="dashboard-intro">
          <p className="eyebrow">YOUR SPACE</p>
          <h1>Make room for what matters.</h1>
          <p className="auth-intro">
            Organise your tasks, keep your focus, and make progress one step
            at a time.
          </p>
        </div>
        <TaskWorkspace />
      </section>
    </main>
  );
}
