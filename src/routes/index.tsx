import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Compass,
  Camera,
  ArrowRight,
} from "lucide-react";
import { DRAMAS, DRAMA_CATEGORIES, type DramaEntry } from "@/data/dramas";
import { HERO_BACKDROP_SRC } from "@/lib/poster-assets";
import { DramaCard } from "@/components/DramaCard";
import { DramaPoster } from "@/components/DramaPoster";
import { DramaDetailsModal } from "@/components/DramaDetailsModal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DramaNest — Discover dramas. Explore stories. Ask AI." },
      {
        name: "description",
        content:
          "Explore 50 verified Asian and international dramas, inspect cast and Indian platforms, and chat with the AI Drama Companion.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDrama, setSelectedDrama] = useState<DramaEntry | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const featuredDramas = DRAMAS.filter((d) => d.isFeatured);
  const trendingDramas = DRAMAS.filter((d) => d.isTrending).slice(0, 10);

  const activeFeatured = featuredDramas[carouselIndex] ?? featuredDramas[0]!;

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    void navigate({
      to: "/explore",
      search: trimmed ? { q: trimmed } : {},
    });
  };

  const prevSlide = () => {
    setCarouselIndex((i) => (i - 1 + featuredDramas.length) % featuredDramas.length);
  };

  const nextSlide = () => {
    setCarouselIndex((i) => (i + 1) % featuredDramas.length);
  };

  return (
    <div className="pb-16">
      {/* 1. Cinematic Welcome Hero */}
      <section className="relative overflow-hidden border-b border-lavender/15">
        <div className="absolute inset-0">
          <img
            src={HERO_BACKDROP_SRC}
            alt="Atmospheric rainy Seoul night skyline"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101020] via-[#101020]/88 to-[#30204D]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101020] via-transparent to-[#101020]/50" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-soft-pink">
              Curated 50-Title Drama Discovery Hub
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-soft-white sm:text-5xl lg:text-6xl">
              Discover dramas. Explore stories. Ask AI.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-soft-white/80 sm:text-lg">
              Browse 50 verified Korean, Chinese, and global favourites with spoiler-safe guides,
              cast details, Indian streaming names, and a real AI Drama Companion.
            </p>

            {/* Quick Search Entry Point */}
            <form onSubmit={handleHeroSearch} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search a drama title or actor (e.g. Cha Eun-woo, Goblin)..."
                  aria-label="Search drama titles or actors"
                  className="h-12 w-full rounded-xl border border-lavender/30 bg-[#101020]/85 pr-4 pl-10 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-lavender px-6 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-soft-pink"
              >
                <Compass className="h-4 w-4" />
                <span>Explore 50 Titles</span>
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/companion"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-soft-pink/40 bg-deep-purple/75 px-4 py-2 font-medium text-soft-white transition-colors hover:border-soft-pink hover:bg-deep-purple"
              >
                <Sparkles className="h-4 w-4 text-soft-pink" />
                <span>Open AI Drama Companion</span>
              </Link>
              <span className="text-xs text-muted-foreground tabular-nums">
                50 verified entries · 9 story categories · Spoiler-safe by default
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Drama Carousel */}
      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl">
              Featured Spotlight
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Signature series and franchises handpicked across the DramaNest catalogue.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous featured drama"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-lavender/25 bg-deep-purple/60 text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next featured drama"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-lavender/25 bg-deep-purple/60 text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-lavender/20 bg-gradient-to-br from-deep-purple/75 via-[#21183B] to-midnight p-5 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[210px_1fr] lg:grid-cols-[240px_1fr]">
            <button
              type="button"
              onClick={() => setSelectedDrama(activeFeatured)}
              className="group mx-auto w-full max-w-[210px] text-left md:mx-0 md:max-w-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender rounded-xl"
            >
              <DramaPoster drama={activeFeatured} size="lg" />
            </button>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-soft-pink tabular-nums">
                <span>{activeFeatured.yearDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>{activeFeatured.country}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeFeatured.installmentLabel ??
                    (activeFeatured.episodes != null
                      ? `${activeFeatured.episodes} episodes`
                      : activeFeatured.mediaType)}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-soft-white sm:text-3xl">
                {activeFeatured.title}
              </h3>

              <p className="text-sm text-muted-foreground">{activeFeatured.genres.join(" · ")}</p>

              <p className="max-w-2xl text-sm leading-relaxed text-soft-white/90 sm:text-base">
                {activeFeatured.synopsis}
              </p>

              <p className="text-xs text-muted-foreground">
                Starring{" "}
                <span className="text-soft-white/90">
                  {activeFeatured.mainCast.map((c) => c.actor).join(", ")}
                </span>
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDrama(activeFeatured)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender px-5 py-2.5 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink"
                >
                  <span>View Details</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/companion"
                  search={{
                    ask: `Give me a spoiler-free guide to ${activeFeatured.title} and why viewers love it.`,
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-lavender/30 bg-midnight/60 px-4 py-2.5 text-sm font-medium text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple/60"
                >
                  <Sparkles className="h-4 w-4 text-soft-pink" />
                  <span>Ask AI About This</span>
                </Link>
              </div>

              <div
                className="mt-2 flex items-center gap-2"
                role="tablist"
                aria-label="Featured slides"
              >
                {featuredDramas.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === carouselIndex}
                    aria-label={`Show ${item.title}`}
                    onClick={() => setCarouselIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === carouselIndex
                        ? "w-7 bg-lavender"
                        : "w-2 bg-lavender/30 hover:bg-lavender/60"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Trending & Popular */}
      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl">
              Trending &amp; Popular
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Click any poster to inspect cast, episodes, and Indian streaming availability.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-lavender hover:text-soft-pink transition-colors whitespace-nowrap shrink-0"
          >
            View all 50 →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {trendingDramas.map((drama) => (
            <DramaCard key={drama.id} drama={drama} onSelect={setSelectedDrama} />
          ))}
        </div>
      </section>

      {/* 4. Category Shortcuts */}
      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl">
            Browse by Story Category
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Jump directly into the 50-title Explore grid filtered by your mood.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {DRAMA_CATEGORIES.map((category) => {
            const count = DRAMAS.filter((d) => d.genres.includes(category)).length;
            return (
              <Link
                key={category}
                to="/explore"
                search={{ genre: category }}
                className="group flex flex-col justify-between rounded-2xl border border-lavender/15 bg-deep-purple/45 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-lavender/45 hover:bg-deep-purple/75"
              >
                <span className="font-display text-sm font-semibold text-soft-white group-hover:text-soft-pink transition-colors">
                  {category}
                </span>
                <span className="mt-2 text-xs text-muted-foreground tabular-nums">
                  {count} titles →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. AI Drama Companion Entry Banner */}
      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-lavender/30 bg-gradient-to-br from-deep-purple via-[#271A42] to-midnight p-6 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="text-xs font-semibold tracking-wider text-soft-pink">
                Powered by Gemini AI + Grounded Search
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-soft-white sm:text-3xl">
                Meet Your AI Drama Companion
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-soft-white/85 sm:text-base">
                Ask in English or typed Tenglish for mood-based recommendations, spoiler-safe plot
                breakdowns, ending explanations, complete actor filmographies and ages, or upload a
                drama poster screenshot for instant visual identification.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/companion"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender px-5 py-2.5 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Start Chatting</span>
                </Link>
                <Link
                  to="/about"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-lavender/30 bg-midnight/50 px-5 py-2.5 text-sm font-medium text-soft-white transition-colors hover:bg-deep-purple"
                >
                  <span>How DramaNest Works</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex items-start gap-3 rounded-xl border border-lavender/15 bg-midnight/60 p-3.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-lavender" />
                <div>
                  <p className="text-sm font-semibold text-soft-white">English &amp; Tenglish</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Matches your language naturally while keeping spoilers locked unless requested.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-lavender/15 bg-midnight/60 p-3.5">
                <Camera className="mt-0.5 h-5 w-5 shrink-0 text-soft-pink" />
                <div>
                  <p className="text-sm font-semibold text-soft-white">Poster &amp; Scene Vision</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Upload PNG, JPG, or JPEG images to identify posters or analyse scenes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DramaDetailsModal drama={selectedDrama} onClose={() => setSelectedDrama(null)} />
    </div>
  );
}
