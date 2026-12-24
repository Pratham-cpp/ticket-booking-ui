"use client";

import { Compass, Ticket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const TABS = [
  { href: "/", label: "Explore", Icon: Compass },
  { href: "/my-events", label: "My events", Icon: Ticket },
];

/** In the middle of the header on a computer, and within reach of the thumb on a phone. */
export function Tabs() {
  // The address of a page such as /events/5 isn't known when it is built, so no tab is marked until it is.
  return (
    <Suspense fallback={<TabBar path="" />}>
      <CurrentTabBar />
    </Suspense>
  );
}

const CurrentTabBar = () => <TabBar path={usePathname()} />;

function TabBar({ path }: { path: string }) {
  const active = TABS.findIndex(({ href }) => path === href || path.startsWith(`${href}/`));

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 rounded-full border border-line bg-surface/90 p-1 shadow-lg backdrop-blur-md sm:top-2.5 sm:bottom-auto sm:shadow-none"
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-32 rounded-full bg-foreground transition duration-300 ease-out"
        style={{ transform: `translateX(${Math.max(active, 0) * 100}%)`, opacity: active < 0 ? 0 : 1 }}
      />
      {TABS.map(({ href, label, Icon }, index) => (
        <Link
          key={href}
          href={href}
          aria-current={index === active ? "page" : undefined}
          className={`relative flex h-9 w-32 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors duration-300 ${
            index === active ? "text-background" : "text-muted hover:text-foreground"
          }`}
        >
          <Icon aria-hidden size={16} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
