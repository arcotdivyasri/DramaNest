import { useEffect, useState } from "react";
import type { DramaEntry, PosterMotif } from "@/data/dramas";
import { GENERATED_POSTER_BY_ID } from "@/lib/poster-assets";

interface DramaPosterProps {
  drama: DramaEntry;
  className?: string;
  size?: "sm" | "md" | "lg";
}

function MotifArtwork({
  drama,
  motif,
  accent,
}: {
  drama: DramaEntry;
  motif: PosterMotif;
  accent: string;
}) {
  const uid = drama.id;

  return (
    <svg viewBox="0 0 240 320" className="h-full w-full opacity-95" aria-hidden="true">
      <defs>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="30%" r="60%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.4" />
          <stop offset="55%" stopColor="#9B7ECA" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#101020" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`aura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.38" />
          <stop offset="60%" stopColor={accent} stopOpacity="0.2" />
          <stop offset="100%" stopColor="#101020" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`horizon-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.26" />
          <stop offset="55%" stopColor="#30204D" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#101020" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`beam-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.34" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.03" />
        </linearGradient>
      </defs>

      {/* Atmospheric starry dusk backdrop matching True Beauty & Twinkling Watermelon mood */}
      <rect x="0" y="0" width="240" height="320" fill={`url(#glow-${uid})`} />
      <ellipse cx="64" cy="64" rx="54" ry="20" fill="#9B7ECA" fillOpacity="0.12" />
      <ellipse cx="176" cy="54" rx="52" ry="18" fill="#E6B8D7" fillOpacity="0.1" />
      <circle cx="38" cy="44" r="1.6" fill="#F5F1FA" fillOpacity="0.82" />
      <circle cx="88" cy="34" r="1.3" fill="#F5F1FA" fillOpacity="0.66" />
      <circle cx="148" cy="42" r="1.8" fill="#E6B8D7" fillOpacity="0.76" />
      <circle cx="198" cy="54" r="1.4" fill="#F5F1FA" fillOpacity="0.68" />
      <circle cx="62" cy="70" r="1.2" fill="#FDE68A" fillOpacity="0.74" />
      <circle cx="186" cy="94" r="1.5" fill="#F5F1FA" fillOpacity="0.58" />
      <circle cx="32" cy="126" r="1.4" fill="#E6B8D7" fillOpacity="0.58" />
      <circle cx="210" cy="138" r="1.3" fill="#FDE68A" fillOpacity="0.58" />

      {motif === "moon" && <circle cx="162" cy="84" r="36" fill={accent} fillOpacity="0.25" />}
      {motif === "blossom" && <circle cx="145" cy="140" r="34" fill={accent} fillOpacity="0.24" />}
      {motif === "starlight" && (
        <circle cx="120" cy="120" r="46" fill={accent} fillOpacity="0.24" />
      )}
    </svg>
  );
}

export function DramaPoster({ drama, className = "", size = "md" }: DramaPosterProps) {
  const generatedSrc = GENERATED_POSTER_BY_ID[drama.id];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [generatedSrc]);

  const showGeneratedImg = Boolean(generatedSrc) && !imgFailed;

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-lavender/20 bg-midnight select-none ${className}`}
      style={{
        background: `linear-gradient(155deg, ${drama.posterTheme.bgFrom} 0%, ${drama.posterTheme.bgTo} 100%)`,
      }}
    >
      {showGeneratedImg ? (
        <>
          <img
            src={generatedSrc}
            alt={`${drama.title} illustrated drama poster`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101020]/90 via-[#101020]/25 to-transparent" />
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0">
            <MotifArtwork
              drama={drama}
              motif={drama.posterTheme.motif}
              accent={drama.posterTheme.accent}
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101020]/92 via-[#101020]/25 to-transparent" />
        </>
      )}

      {/* Editorial poster typography overlay */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3.5">
        {drama.nativeTitle && drama.nativeTitle !== drama.title && (
          <span
            className="truncate text-[11px] font-medium tracking-wide"
            style={{ color: drama.posterTheme.accent }}
          >
            {drama.nativeTitle}
          </span>
        )}
        <h4
          className={`font-display font-bold leading-tight text-[#F5F1FA] ${
            size === "lg" ? "text-xl sm:text-2xl" : size === "sm" ? "text-sm" : "text-base"
          } line-clamp-2`}
        >
          {drama.title}
        </h4>
        <div className="flex items-center gap-1.5 text-[11px] text-[#F5F1FA]/75 tabular-nums">
          <span>{drama.releaseYear}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{drama.country}</span>
        </div>
      </div>
    </div>
  );
}
