"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { posterBackground } from "@/lib/event-style";
import { login, useLoggedIn } from "@/lib/session";

type Mode = "login" | "signup";

const TEXT = {
  login: { heading: "Welcome back", button: "Log in", busy: "Logging in…", question: "New here?", other: "Sign up", href: "/signup" },
  signup: {
    heading: "Create your account",
    button: "Sign up",
    busy: "Signing up…",
    question: "Already have an account?",
    other: "Log in",
    href: "/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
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

  const field =
    "mt-1.5 block w-full rounded-xl border border-line bg-background px-4 py-3 transition-colors focus:border-accent";

  return (
    <div className="mx-auto grid max-w-4xl animate-rise overflow-hidden rounded-3xl border border-line bg-surface md:grid-cols-2">
      <div
        className="relative hidden flex-col justify-end p-8 text-white md:flex"
        style={{ background: posterBackground("MUSIC") }}
      >
        <Image
          src="/icons/music.png"
          alt=""
          width={256}
          height={256}
          loading="eager"
          className="absolute top-10 left-8 w-32 animate-float drop-shadow-2xl"
        />
        <Image
          src="/icons/festival.png"
          alt=""
          width={256}
          height={256}
          loading="eager"
          className="absolute top-36 right-8 w-24 animate-float drop-shadow-2xl [animation-delay:-3s]"
        />
        <p className="relative font-display text-4xl leading-[1.05] font-bold tracking-tight">Your seat is waiting.</p>
      </div>
      <div className="p-6 sm:p-10">
        <h1 className="font-display text-3xl font-bold tracking-tight">{text.heading}</h1>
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
            className="w-full cursor-pointer rounded-full bg-accent px-4 py-3 font-medium text-on-accent transition-transform active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? text.busy : text.button}
          </button>
        </form>
        <p className="mt-6 text-sm text-muted">
          {text.question}{" "}
          <Link href={text.href} className="font-medium text-accent underline">
            {text.other}
          </Link>
        </p>
      </div>
    </div>
  );
}
