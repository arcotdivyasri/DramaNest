import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { to: "/" as const, label: "Home" },
  { to: "/explore" as const, label: "Explore" },
  { to: "/companion" as const, label: "AI Companion" },
  { to: "/about" as const, label: "About" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-40 border-b border-lavender/15 bg-midnight/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-soft-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender rounded-md"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="text-lavender shrink-0"
            aria-hidden="true"
          >
            <rect
              x="2.5"
              y="4"
              width="19"
              height="16"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path d="M10 9.2L15.5 12L10 14.8V9.2Z" fill="#E6B8D7" />
          </svg>
          <span>DramaNest</span>
        </Link>

        {/* Zone 2: Four main page links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender rounded-sm ${
                  active ? "text-soft-white" : "text-muted-foreground hover:text-soft-white"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-lavender"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA + Mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/companion"
            className="hidden sm:inline-flex items-center justify-center rounded-xl bg-lavender px-4 py-2 text-xs font-semibold text-midnight transition-colors hover:bg-soft-pink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-soft-pink"
          >
            Ask AI
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-deep-purple/40 text-soft-white md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-lavender/15 bg-midnight px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-deep-purple text-soft-white border border-lavender/30"
                      : "text-muted-foreground hover:bg-deep-purple/40 hover:text-soft-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
