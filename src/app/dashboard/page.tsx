import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar">
        <a className="brand" href="/">
          <span className="brand-mark">a</span>
          <span>AFT ToDo</span>
        </a>
        <SignOutButton />
      </header>

      <section className="dashboard-welcome">
        <p className="eyebrow">YOUR SPACE</p>
        <h1>Welcome, {session.user.name}.</h1>
        <p className="auth-intro">
          You&apos;re signed in as {session.user.email}.
        </p>
        <div className="empty-state">
          <span className="empty-state-mark">✓</span>
          <h2>Your space is ready.</h2>
          <p>
            Your account and session are connected. Personal lists and tasks
            are the next part of the build.
          </p>
        </div>
      </section>
    </main>
  );
}
