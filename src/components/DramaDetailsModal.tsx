import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X, Calendar, Globe2, Film, Clock, Languages, Tv, Sparkles, Users } from "lucide-react";
import type { DramaEntry, IndianPlatform } from "@/data/dramas";
import { DramaPoster } from "./DramaPoster";

interface DramaDetailsModalProps {
  drama: DramaEntry | null;
  onClose: () => void;
}

const PLATFORM_MONOGRAM: Record<IndianPlatform, { short: string; colorClass: string }> = {
  Netflix: { short: "N", colorClass: "bg-[#E50914]/20 text-[#FF7B82] border-[#E50914]/35" },
  "Rakuten Viki": {
    short: "V",
    colorClass: "bg-[#1496FF]/20 text-[#7CC4FF] border-[#1496FF]/35",
  },
  "Amazon Prime Video": {
    short: "P",
    colorClass: "bg-[#00A8E1]/20 text-[#7AD8FF] border-[#00A8E1]/35",
  },
  "Amazon MX Player": {
    short: "MX",
    colorClass: "bg-[#3B82F6]/20 text-[#93C5FD] border-[#3B82F6]/35",
  },
  JioHotstar: {
    short: "JH",
    colorClass: "bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/35",
  },
  SonyLIV: {
    short: "SL",
    colorClass: "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/35",
  },
  ZEE5: {
    short: "Z5",
    colorClass: "bg-[#A855F7]/20 text-[#D8B4FE] border-[#A855F7]/35",
  },
};

export function DramaDetailsModal({ drama, onClose }: DramaDetailsModalProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!drama) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drama, onClose]);

  if (!drama) return null;

  const handleAskAi = () => {
    const targetTitle = drama.title;
    onClose();
    void navigate({
      to: "/companion",
      search: {
        ask: `Tell me about ${targetTitle} without spoilers, including cast and similar recommendations.`,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drama-modal-title"
    >
      <div
        className="animate-modal-backdrop fixed inset-0 bg-[#080814]/82 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-modal-enter relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-lavender/30 bg-[#18142E] shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close drama details"
          className="absolute top-3.5 right-3.5 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-lavender/30 bg-[#101020]/85 text-soft-white transition-colors hover:border-soft-pink/60 hover:bg-deep-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_1fr] md:items-start">
            <div className="mx-auto w-full max-w-[230px] md:mx-0 md:max-w-none">
              <DramaPoster drama={drama} size="lg" />
            </div>

            <div className="flex flex-col gap-4 pr-0 md:pr-8">
              <div>
                <h2
                  id="drama-modal-title"
                  className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl"
                >
                  {drama.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {drama.alternateTitle}
                  {drama.nativeTitle && drama.nativeTitle !== drama.title
                    ? ` · ${drama.nativeTitle}`
                    : ""}
                </p>
              </div>

              {/* Structured metadata row */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-lavender/15 bg-deep-purple/40 p-3.5 text-sm sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Release Year</dt>
                    <dd className="font-medium text-soft-white tabular-nums">
                      {drama.yearDisplay}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Country</dt>
                    <dd className="font-medium text-soft-white">{drama.country}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Film className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Media Type</dt>
                    <dd className="font-medium text-soft-white">{drama.mediaType}</dd>
                  </div>
                </div>

                {(drama.episodes != null || drama.installmentLabel) && (
                  <div className="flex items-start gap-2">
                    <Tv className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                    <div>
                      <dt className="text-[11px] text-muted-foreground">Format</dt>
                      <dd className="font-medium text-soft-white tabular-nums">
                        {drama.installmentLabel ?? `${drama.episodes} episodes`}
                      </dd>
                    </div>
                  </div>
                )}

                {drama.episodeDuration && (
                  <div className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                    <div>
                      <dt className="text-[11px] text-muted-foreground">Duration</dt>
                      <dd className="font-medium text-soft-white tabular-nums">
                        {drama.episodeDuration}
                      </dd>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <Languages className="mt-0.5 h-4 w-4 shrink-0 text-lavender" />
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Languages</dt>
                    <dd className="font-medium text-soft-white">{drama.languages.join(", ")}</dd>
                  </div>
                </div>
              </dl>

              {/* Genre tags as clean unboxed typographic metadata */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-soft-pink">
                {drama.genres.map((genre, idx) => (
                  <span key={genre} className="inline-flex items-center gap-2">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-lavender/50">
                        ·
                      </span>
                    )}
                    <span>{genre}</span>
                  </span>
                ))}
              </div>

              {/* Synopsis */}
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-lavender">Synopsis</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-soft-white/90">
                  {drama.synopsis}
                </p>
              </div>

              {/* Main Cast */}
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-lavender">
                  <Users className="h-3.5 w-3.5" />
                  <span>Main Cast</span>
                </h3>
                <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {drama.mainCast.map((member) => (
                    <li
                      key={`${member.actor}-${member.character}`}
                      className="flex flex-col rounded-lg border border-lavender/15 bg-midnight/60 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-soft-white">{member.actor}</span>
                      <span className="text-xs text-muted-foreground">as {member.character}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Verified Available Languages (labels only, verified per entry) */}
              {drama.availableLanguages.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-lavender">
                    <Languages className="h-3.5 w-3.5" />
                    <span>Available Languages</span>
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {drama.availableLanguages.map((lang) => (
                      <span
                        key={lang}
                        className="inline-flex items-center rounded-lg border border-lavender/20 bg-deep-purple/45 px-2.5 py-1 text-xs font-medium text-soft-white"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Verified Indian Streaming Platforms — omitted completely when empty; no URLs or negative messages */}
              {drama.indianPlatforms.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-lavender">
                    Verified Streaming Platforms in India
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {drama.indianPlatforms.map((platform) => {
                      const emblem = PLATFORM_MONOGRAM[platform];
                      return (
                        <div
                          key={platform}
                          className="inline-flex items-center gap-2 rounded-lg border border-lavender/20 bg-deep-purple/50 px-3 py-1.5 text-sm text-soft-white"
                        >
                          <span
                            className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1 text-[11px] font-bold border ${emblem.colorClass}`}
                            aria-hidden="true"
                          >
                            {emblem.short}
                          </span>
                          <span>{platform}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleAskAi}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender px-5 py-2.5 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-soft-pink"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Ask AI Companion about {drama.title}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
