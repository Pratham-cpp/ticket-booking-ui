"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { logout, useLoggedIn } from "@/lib/session";

export function Header() {
  const loggedIn = useLoggedIn();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          Ticket<span className="text-accent">Booking</span>
        </Link>
        <div className="flex items-center gap-1 text-sm font-medium">
          {loggedIn === true && (
            <button
              onClick={logout}
              className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-muted transition-colors hover:text-foreground"
            >
              <LogOut aria-hidden size={16} />
              Log out
            </button>
          )}
          {loggedIn === false && (
            <>
              <Link href="/login" className="rounded-full px-3 py-2 text-muted transition-colors hover:text-foreground">
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-accent px-4 py-2 text-on-accent transition-transform active:scale-95"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
