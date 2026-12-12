import clsx from "clsx";
import type { Spot } from "@/lib/types";

/** The print for a spot, or a woodblock-style title slip when no image is available yet. */
export function ArtCard({
  spot,
  thumbnailUrl,
  locked = false,
  className
}: {
  spot: Spot;
  thumbnailUrl: string | null | undefined;
  locked?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx("art-card", locked && "is-locked", className)}>
      {thumbnailUrl ? (
        <img src={thumbnailUrl} alt={spot.title} loading="lazy" draggable={false} />
      ) : (
        <div className="art-slip">
          <span className="art-slip-number">{spot.number}</span>
          <span className="art-slip-title">{spot.title}</span>
          <span className="art-slip-seal">廣重</span>
        </div>
      )}
    </div>
  );
}
