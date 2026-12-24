"use client";

import Link from "next/link";
import { logout, useLoggedIn } from "@/lib/session";

export function Header() {
  const loggedIn = useLoggedIn();

  return (
    <header className="border-b border-line bg-surface">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-semibold">
          Ticket Booking
        </Link>
        <div className="flex items-center gap-2 text-sm">
          {loggedIn === true && (
            <button onClick={logout} className="cursor-pointer rounded-md px-3 py-2 hover:bg-background">
              Log out
            </button>
          )}
          {loggedIn === false && (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 hover:bg-background">
                Log in
              </Link>
              <Link href="/signup" className="rounded-md bg-accent px-3 py-2 font-medium text-on-accent">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
