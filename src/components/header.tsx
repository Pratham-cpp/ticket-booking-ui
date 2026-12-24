"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { logout, useLoggedIn } from "@/lib/session";
import { useOpenAuth } from "./auth-dialog";

export function Header() {
  const loggedIn = useLoggedIn();
  const openAuth = useOpenAuth();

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
              {/* Smaller screens have no room for it. The login popup has the same button. */}
              <button
                onClick={() => openAuth("organizer")}
                className="hidden cursor-pointer rounded-full px-3 py-2 text-muted transition-colors hover:text-foreground lg:block"
              >
                I&apos;m an event organizer
              </button>
              <button
                onClick={() => openAuth("login")}
                className="cursor-pointer rounded-full px-3 py-2 text-muted transition-colors hover:text-foreground"
              >
                Log in
              </button>
              <button
                onClick={() => openAuth("signup")}
                className="cursor-pointer rounded-full bg-accent px-4 py-2 text-on-accent transition-transform active:scale-95"
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
