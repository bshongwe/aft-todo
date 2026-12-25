import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <Link className="brand auth-brand" href="/">
        <span className="brand-mark">a</span>
        <span>AFT ToDo</span>
      </Link>
      <section className="auth-card">
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Good to see you.</h1>
        <p className="auth-intro">
          Log in to pick up where you left off.
        </p>
        <AuthForm mode="login" />
        <p className="auth-switch">
          New to AFT ToDo? <Link href="/register">Create an account</Link>
        </p>
      </section>
      <Link className="back-link" href="/">← Back to home</Link>
    </main>
  );
}
