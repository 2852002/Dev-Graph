"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Explore" },
  { href: "/risk", label: "Maintainer Risk" },
  { href: "/path", label: "Path Finder" },
  { href: "/cycles", label: "Circular Deps" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-4">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold text-[var(--color-text)]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-400/15 text-teal-700">
            ◈
          </span>
          SupplyLens
        </Link>
        <nav className="flex items-center gap-1">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-900/5 text-[var(--color-text)]"
                    : "text-[var(--color-text-muted)] hover:bg-slate-900/5 hover:text-[var(--color-text)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
