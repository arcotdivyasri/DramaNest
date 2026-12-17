import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="border-t border-lavender/15 bg-[#0C0C1A] py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-base font-bold text-soft-white">DramaNest</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Discover dramas. Explore stories. Ask AI.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs">
          <Link to="/" className="text-muted-foreground hover:text-soft-white transition-colors">
            Home
          </Link>
          <Link
            to="/explore"
            className="text-muted-foreground hover:text-soft-white transition-colors"
          >
            Explore
          </Link>
          <Link
            to="/companion"
            className="text-muted-foreground hover:text-soft-white transition-colors"
          >
            AI Drama Companion
          </Link>
          <Link
            to="/about"
            className="text-muted-foreground hover:text-soft-white transition-colors"
          >
            About
          </Link>
        </nav>

        <p className="text-xs text-muted-foreground">
          Curated 50-title discovery guide · Metadata &amp; AI guidance only
        </p>
      </div>
    </footer>
  );
}
