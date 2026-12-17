import type { DramaEntry } from "@/data/dramas";
import { DramaPoster } from "./DramaPoster";

interface DramaCardProps {
  drama: DramaEntry;
  onSelect: (drama: DramaEntry) => void;
}

export function DramaCard({ drama, onSelect }: DramaCardProps) {
  const formatMetric =
    drama.episodes != null
      ? `${drama.episodes} eps`
      : drama.mediaType === "Film Franchise"
        ? "8 films"
        : drama.mediaType;

  return (
    <button
      type="button"
      onClick={() => onSelect(drama)}
      className="group flex w-full flex-col rounded-2xl border border-lavender/15 bg-deep-purple/45 p-2.5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-lavender/45 hover:bg-deep-purple/75 hover:shadow-[0_12px_30px_-10px_rgba(155,126,202,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
    >
      <DramaPoster drama={drama} />
      <div className="mt-2.5 flex flex-col gap-1 px-1 pb-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-display text-sm font-semibold text-soft-white group-hover:text-soft-pink transition-colors">
            {drama.title}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
          <span>{drama.genres[0]}</span>
          <span aria-hidden="true">·</span>
          <span>{formatMetric}</span>
        </div>
      </div>
    </button>
  );
}
