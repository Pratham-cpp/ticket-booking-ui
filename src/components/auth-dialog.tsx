"use client";

import { CalendarPlus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { posterBackground } from "@/lib/event-style";
import { getRole, login } from "@/lib/session";
import { BUTTON, FIELD } from "./message";

type Mode = "login" | "signup" | "organizer";

const TEXT = {
  login: { heading: "Welcome back", button: "Log in", busy: "Logging in…", question: "New here?", other: "Sign up" },
  signup: {
    heading: "Create your account",
    button: "Sign up",
    busy: "Signing up…",
    question: "Already have an account?",
    other: "Log in",
  },
  organizer: {
    heading: "Organizer login",
    button: "Log in",
    busy: "Logging in…",
    question: "Just here to book?",
    other: "Log in as a visitor",
  },
} as const;

const AuthContext = createContext<(mode: Mode) => void>(() => {});

/** Returns a function that opens the login, signup or organizer popup, from anywhere in the app. */
export const useOpenAuth = () => useContext(AuthContext);

/** Holds the popup. Closing it leaves the visitor on the page they were looking at. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const isOpen = mode !== null;

  // showModal also keeps the keyboard inside the popup, and closes it with Escape.
  useEffect(() => {
    if (isOpen) dialog.current?.showModal();
  }, [isOpen]);

  const close = () => {
    dialog.current?.close();
    setMode(null);
  };

  return (
    <AuthContext value={setMode}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="auth-heading"
        // For Escape. This event can arrive late, when the popup is already open again.
        onClose={(event) => !event.currentTarget.open && setMode(null)}
        // The popup's content covers the dialog, so a click on the dialog itself is outside it.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="m-auto w-[calc(100%-2rem)] max-w-3xl animate-rise overflow-hidden rounded-3xl border border-line bg-surface text-foreground backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        {/* Removed when closed, so no password stays behind. The key also clears it between the two forms. */}
        {mode && <AuthPanel key={mode} mode={mode} onSwitch={setMode} onClose={close} />}
      </dialog>
    </AuthContext>
  );
}

function AuthPanel({ mode, onSwitch, onClose }: { mode: Mode; onSwitch: (mode: Mode) => void; onClose: () => void }) {
  const text = TEXT[mode];
  const router = useRouter();
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
      if (mode === "organizer") {
        // Same login for everyone. This only decides where to go next: the API checks the role itself.
        if ((await getRole()) !== "ADMIN") return setDenied(true);
        router.push("/my-events");
      }
      onClose();
    } catch (cause) {
      const invalid = cause instanceof ApiError && cause.status === 400;
      setError(invalid ? "Check your email address and password." : (cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="relative grid md:grid-cols-2">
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
        <p className="relative font-display text-4xl leading-[1.05] font-bold tracking-tight">
          {mode === "organizer" ? "Bring your event to life." : "Your seat is waiting."}
        </p>
      </div>
      {denied ? (
        <div className="p-6 sm:p-10">
          <h2 id="auth-heading" className="pr-10 font-display text-3xl font-bold tracking-tight">
            You can&apos;t host events yet
          </h2>
          <p role="status" className="mt-4 text-muted">
            You&apos;re logged in and can book seats. To host events, ask the owner of this site to make your account an
            organizer. Then log out and in again.
          </p>
          <button autoFocus onClick={onClose} className={`${BUTTON} mt-6`}>
            Continue browsing
          </button>
        </div>
      ) : (
        <div className="p-6 sm:p-10">
          <h2 id="auth-heading" className="pr-10 font-display text-3xl font-bold tracking-tight">
            {text.heading}
          </h2>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                autoFocus
                required
                maxLength={254}
                className={FIELD}
              />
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
                className={FIELD}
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
            <button
              onClick={() => onSwitch(mode === "login" ? "signup" : "login")}
              className="cursor-pointer font-medium text-accent underline"
            >
              {text.other}
            </button>
          </p>
          {mode !== "organizer" && (
            <button
              onClick={() => onSwitch("organizer")}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-line px-4 py-3 text-sm font-medium transition-colors hover:border-foreground"
            >
              <CalendarPlus aria-hidden size={16} />
              I&apos;m an event organizer
            </button>
          )}
        </div>
      )}
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-5 right-5 cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-background hover:text-foreground"
      >
        <X aria-hidden size={20} />
      </button>
    </div>
  );
}
