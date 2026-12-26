import Link from "next/link";
import { headers } from "next/headers";
import { SignOutButton } from "@/components/sign-out-button";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const previewTasks = [
  { title: "Plan the week ahead", done: true },
  { title: "Finish the project proposal", done: false },
  { title: "Review outstanding tasks", done: false },
];

export default async function HomePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return (
    <main className="page-shell">
      <nav className="topbar" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="AFT ToDo home">
          <span className="brand-mark">a</span>
          <span>AFT ToDo</span>
        </Link>
        {session ? (
          <div className="nav-actions home-account">
            <div className="home-account-details">
              <strong>{session.user.name || session.user.email}</strong>
              <span>{session.user.email}</span>
            </div>
            <Link className="button button-small" href="/dashboard">
              My workspace
            </Link>
            <SignOutButton />
          </div>
        ) : (
          <div className="nav-actions">
            <Link className="text-link" href="/login">Log in</Link>
            <Link className="button button-small" href="/register">
              Get started
            </Link>
          </div>
        )}
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">A little more focus. A lot less noise.</p>
          <h1>Make room for <span>what matters.</span></h1>
          <p className="hero-description">
            Keep your tasks clear, your lists organised, and your attention
            on the work that moves you forward.
          </p>
          <div className="hero-actions">
            {session ? (
              <Link className="button" href="/dashboard">
                Open your workspace
              </Link>
            ) : (
              <>
                <Link className="button" href="/register">
                  Create your account
                </Link>
                <Link className="text-link" href="/login">
                  I already have an account
                </Link>
              </>
            )}
          </div>
          <div className="trust-note">
            <span className="status-dot" aria-hidden="true" />
            Your tasks. Your space. Always in sync.
          </div>
        </div>

        <div className="preview-wrap" aria-label="Example task list preview">
          <div className="preview-card">
            <div className="preview-heading">
              <div>
                <p className="preview-kicker">YOUR SPACE</p>
                <h2>Today&apos;s focus</h2>
              </div>
              <span className="date-chip">MY LIST</span>
            </div>
            <div className="progress-row">
              <span>Daily progress</span>
              <strong>1 of 3 done</strong>
            </div>
            <div className="progress-track">
              <span />
            </div>
            <ul className="task-preview">
              {previewTasks.map((task) => (
                <li className={task.done ? "task done" : "task"} key={task.title}>
                  <span className="task-check" aria-hidden="true">
                    {task.done ? "✓" : ""}
                  </span>
                  <span>{task.title}</span>
                </li>
              ))}
            </ul>
            <div className="preview-footer">
              <span className="avatar-dot">A</span>
              <span>A fresh start, one task at a time.</span>
            </div>
          </div>
          <div className="floating-note">
            <span className="sparkle">✳</span>
            Small steps add up.
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} AFT ToDo</span>
        <span>Simple by design.</span>
      </footer>
    </main>
  );
}
