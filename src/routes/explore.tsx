import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";
import { DRAMAS, DRAMA_CATEGORIES, type DramaEntry } from "@/data/dramas";
import { DramaCard } from "@/components/DramaCard";
import { DramaDetailsModal } from "@/components/DramaDetailsModal";

type ExploreSearch = {
  q?: string;
  genre?: string;
};

type YearBucket = "all" | "2025-2026" | "2022-2024" | "2019-2021" | "2015-2018" | "before-2015";
type EpisodeBucket = "all" | "short" | "standard" | "long" | "other";
type SortOption = "featured" | "title-asc" | "title-desc" | "year-desc" | "year-asc";

export const Route = createFileRoute("/explore")({
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    ...(typeof search["q"] === "string" && search["q"].trim() ? { q: search["q"] } : {}),
    ...(typeof search["genre"] === "string" && search["genre"].trim()
      ? { genre: search["genre"] }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Explore 50 Titles — DramaNest" },
      {
        name: "description",
        content:
          "Browse all 50 verified DramaNest dramas and franchises with search by title or actor, genre, country, language, year, and episode filters.",
      },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const initialSearch = Route.useSearch();

  const [query, setQuery] = useState(initialSearch.q ?? "");
  const [genre, setGenre] = useState<string>(initialSearch.genre ?? "all");
  const [country, setCountry] = useState<string>("all");
  const [language, setLanguage] = useState<string>("all");
  const [yearBucket, setYearBucket] = useState<YearBucket>("all");
  const [episodeBucket, setEpisodeBucket] = useState<EpisodeBucket>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [selectedDrama, setSelectedDrama] = useState<DramaEntry | null>(null);

  const countries = useMemo(() => Array.from(new Set(DRAMAS.map((d) => d.country))).sort(), []);

  const languages = useMemo(
    () => Array.from(new Set(DRAMAS.flatMap((d) => d.languages))).sort(),
    [],
  );

  const filteredDramas = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = DRAMAS.filter((drama) => {
      if (q) {
        const matchesTitle =
          drama.title.toLowerCase().includes(q) ||
          drama.alternateTitle.toLowerCase().includes(q) ||
          drama.nativeTitle.toLowerCase().includes(q);
        const matchesActor = drama.mainCast.some(
          (c) => c.actor.toLowerCase().includes(q) || c.character.toLowerCase().includes(q),
        );
        if (!matchesTitle && !matchesActor) return false;
      }

      if (genre !== "all" && !drama.genres.some((g) => g === genre)) {
        return false;
      }

      if (country !== "all" && drama.country !== country) {
        return false;
      }

      if (language !== "all" && !drama.languages.includes(language)) {
        return false;
      }

      if (yearBucket !== "all") {
        const y = drama.releaseYear;
        if (yearBucket === "2025-2026" && (y < 2025 || y > 2026)) return false;
        if (yearBucket === "2022-2024" && (y < 2022 || y > 2024)) return false;
        if (yearBucket === "2019-2021" && (y < 2019 || y > 2021)) return false;
        if (yearBucket === "2015-2018" && (y < 2015 || y > 2018)) return false;
        if (yearBucket === "before-2015" && y >= 2015) return false;
      }

      if (episodeBucket !== "all") {
        if (episodeBucket === "short" && (drama.episodes == null || drama.episodes > 12)) {
          return false;
        }
        if (
          episodeBucket === "standard" &&
          (drama.episodes == null || drama.episodes < 13 || drama.episodes > 20)
        ) {
          return false;
        }
        if (episodeBucket === "long" && (drama.episodes == null || drama.episodes < 21)) {
          return false;
        }
        if (episodeBucket === "other" && drama.episodes != null) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "title-asc":
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "title-desc":
        sorted.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "year-desc":
        sorted.sort((a, b) => b.releaseYear - a.releaseYear || a.title.localeCompare(b.title));
        break;
      case "year-asc":
        sorted.sort((a, b) => a.releaseYear - b.releaseYear || a.title.localeCompare(b.title));
        break;
      case "featured":
      default:
        break;
    }

    return sorted;
  }, [query, genre, country, language, yearBucket, episodeBucket, sortBy]);

  const hasActiveFilters =
    query.trim() !== "" ||
    genre !== "all" ||
    country !== "all" ||
    language !== "all" ||
    yearBucket !== "all" ||
    episodeBucket !== "all" ||
    sortBy !== "featured";

  const resetFilters = () => {
    setQuery("");
    setGenre("all");
    setCountry("all");
    setLanguage("all");
    setYearBucket("all");
    setEpisodeBucket("all");
    setSortBy("featured");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-soft-pink">
            Verified 50-Title Collection
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-soft-white sm:text-4xl">
            Explore Dramas &amp; Stories
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Search by title or actor, refine by category, country, language, year, or episode
            length, and tap any poster for full details.
          </p>
        </div>

        <p className="text-sm font-medium text-lavender tabular-nums">
          Showing {filteredDramas.length} of {DRAMAS.length} titles
        </p>
      </div>

      {/* Search & Filter Panel */}
      <section
        aria-label="Catalogue search and filters"
        className="mt-6 rounded-2xl border border-lavender/20 bg-deep-purple/40 p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by drama title or actor name (e.g. Park Eun-bin, Goblin)..."
              aria-label="Search by title or actor"
              className="h-11 w-full rounded-xl border border-lavender/25 bg-midnight/80 pr-4 pl-10 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-lavender/25 bg-midnight/75 px-4 text-sm font-medium text-soft-white md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-lavender" />
              <span>Filters</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-soft-pink/35 bg-midnight/75 px-4 text-sm font-medium text-soft-pink transition-colors hover:bg-deep-purple"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Buttons */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGenre("all")}
            className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              genre === "all"
                ? "bg-lavender text-midnight font-semibold"
                : "border border-lavender/20 bg-midnight/60 text-muted-foreground hover:text-soft-white"
            }`}
          >
            All Categories
          </button>
          {DRAMA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setGenre(cat)}
              className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                genre === cat
                  ? "bg-lavender text-midnight font-semibold"
                  : "border border-lavender/20 bg-midnight/60 text-muted-foreground hover:text-soft-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Secondary Filter Selects */}
        <div
          className={`mt-4 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 ${
            showFiltersMobile ? "grid" : "hidden md:grid"
          }`}
        >
          <div>
            <label htmlFor="filter-country" className="block text-xs text-muted-foreground mb-1">
              Country
            </label>
            <select
              id="filter-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-10 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3 text-sm text-soft-white focus:border-lavender focus:outline-none"
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-language" className="block text-xs text-muted-foreground mb-1">
              Language
            </label>
            <select
              id="filter-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="h-10 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3 text-sm text-soft-white focus:border-lavender focus:outline-none"
            >
              <option value="all">All Languages</option>
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-year" className="block text-xs text-muted-foreground mb-1">
              Release Year
            </label>
            <select
              id="filter-year"
              value={yearBucket}
              onChange={(e) => setYearBucket(e.target.value as YearBucket)}
              className="h-10 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3 text-sm text-soft-white focus:border-lavender focus:outline-none"
            >
              <option value="all">All Years</option>
              <option value="2025-2026">2025 – 2026</option>
              <option value="2022-2024">2022 – 2024</option>
              <option value="2019-2021">2019 – 2021</option>
              <option value="2015-2018">2015 – 2018</option>
              <option value="before-2015">Before 2015</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-episodes" className="block text-xs text-muted-foreground mb-1">
                Episodes
              </label>
              <select
                id="filter-episodes"
                value={episodeBucket}
                onChange={(e) => setEpisodeBucket(e.target.value as EpisodeBucket)}
                className="h-10 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-2.5 text-sm text-soft-white focus:border-lavender focus:outline-none"
              >
                <option value="all">Any</option>
                <option value="short">Up to 12 eps</option>
                <option value="standard">13 – 20 eps</option>
                <option value="long">21+ eps</option>
                <option value="other">Film / TBA</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs text-muted-foreground mb-1">
                Sort By
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-2.5 text-sm text-soft-white focus:border-lavender focus:outline-none"
              >
                <option value="featured">Curated</option>
                <option value="title-asc">Title (A–Z)</option>
                <option value="title-desc">Title (Z–A)</option>
                <option value="year-desc">Newest First</option>
                <option value="year-asc">Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Poster Grid or Empty State */}
      {filteredDramas.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredDramas.map((drama) => (
            <DramaCard key={drama.id} drama={drama} onSelect={setSelectedDrama} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-lavender/20 bg-deep-purple/35 px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-soft-white">
            No matching dramas found
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try clearing one or more filters, or ask the AI Drama Companion to search actors and
            titles beyond the 50-title collection.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender px-5 py-2.5 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset All Filters</span>
          </button>
        </div>
      )}

      <DramaDetailsModal drama={selectedDrama} onClose={() => setSelectedDrama(null)} />
    </div>
  );
}
