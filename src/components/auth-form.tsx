"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { login, useLoggedIn } from "@/lib/session";

const TEXT = {
  login: { title: "Log in", busy: "Logging in…", question: "New here?", other: "Sign up", href: "/signup" },
  signup: { title: "Sign up", busy: "Signing up…", question: "Already have an account?", other: "Log in", href: "/login" },
} as const;

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const text = TEXT[mode];
  const router = useRouter();
  const loggedIn = useLoggedIn();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Runs after a successful login, and when someone who is already logged in opens this page.
  useEffect(() => {
    if (loggedIn) router.replace("/");
  }, [loggedIn, router]);

  // Next.js keeps a page in memory after the user leaves it. Don't leave a password in there.
  useEffect(() => {
    const form = formRef.current;
    return () => {
      form?.reset();
      setError("");
    };
  }, []);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") await api("/auth/signup", { method: "POST", body: { email, password } });
      await login(email, password);
    } catch (cause) {
      const invalid = cause instanceof ApiError && cause.status === 400;
      setError(invalid ? "Check your email address and password." : (cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 block w-full rounded-md border border-line bg-background px-3 py-2";

  return (
    <div className="mx-auto max-w-sm rounded-lg border border-line bg-surface p-6">
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <form ref={formRef} onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="email" required maxLength={254} className={field} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? 8 : undefined}
            maxLength={72}
            aria-describedby={mode === "signup" ? "password-hint" : undefined}
            className={field}
          />
        </label>
        {mode === "signup" && (
          <p id="password-hint" className="text-sm text-muted">
            At least 8 characters.
          </p>
        )}
        <p role="alert" className="text-sm text-danger empty:hidden">
          {error}
        </p>
        <button
          disabled={busy}
          className="w-full cursor-pointer rounded-md bg-accent px-4 py-2 font-medium text-on-accent disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? text.busy : text.title}
        </button>
      </form>
      <p className="mt-6 text-sm text-muted">
        {text.question}{" "}
        <Link href={text.href} className="font-medium text-accent underline">
          {text.other}
        </Link>
      </p>
    </div>
  );
}
