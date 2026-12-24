"use client";

import type { ReactNode } from "react";
import { useOpenAuth } from "./auth-dialog";

export const BUTTON =
  "inline-block cursor-pointer rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-transform active:scale-95";

export const FIELD =
  "mt-1.5 block w-full rounded-xl border border-line bg-background px-4 py-3 transition-colors focus:border-accent";

export function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="animate-rise rounded-3xl border border-line bg-surface px-6 py-14 text-center">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-muted">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function LoginMessage({ title, text }: { title: string; text: string }) {
  const openAuth = useOpenAuth();
  return (
    <Message title={title} text={text}>
      <button onClick={() => openAuth("login")} className={BUTTON}>
        Log in
      </button>
    </Message>
  );
}
