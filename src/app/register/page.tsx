import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main className="auth-shell">
      <Link className="brand auth-brand" href="/">
        <span className="brand-mark">a</span>
        <span>AFT ToDo</span>
      </Link>
      <section className="auth-card">
        <p className="eyebrow">A FRESH START</p>
        <h1>Create your space.</h1>
        <p className="auth-intro">
          One account for all the things you want to get done.
        </p>
        <AuthForm mode="register" />
        <p className="auth-switch">
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </section>
      <Link className="back-link" href="/">← Back to home</Link>
    </main>
  );
}
