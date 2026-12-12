import { seriesCollection } from "@/lib/data";
import type { ConfidenceLevel, ProgressEntry, ProgressState, RouteBadge, Spot } from "@/lib/types";

export const progressStorageKey = "ukiyo-dochu-progress-v2";
export const metOpenAccessHubUrl = "https://www.metmuseum.org/hubs/open-access";

export const POINTS_COLLECT = 100;
export const POINTS_PHOTO = 50;

export type UserPosition = { lat: number; lng: number };

export type SpotState = "locked" | "in-range" | "collected" | "photographed";

export const SEASON_LABEL = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" } as const;

export function confidenceLabel(level: ConfidenceLevel) {
  return {
    exact: "位置確定",
    estimated: "位置推測",
    multi_candidate: "多個候選點"
  }[level];
}

export function getSeries(seriesId: string) {
  return seriesCollection.find((item) => item.id === seriesId) ?? seriesCollection[0];
}

/**
 * The first prototype used ids edo-001..edo-024 with wrong print numbers.
 * Map them to the corrected per-print ids so earlier progress carries over.
 */
const LEGACY_SPOT_IDS: Record<string, number> = {
  "edo-001": 1, "edo-002": 58, "edo-003": 30, "edo-004": 99, "edo-005": 64, "edo-006": 98,
  "edo-007": 107, "edo-008": 84, "edo-009": 112, "edo-010": 21, "edo-011": 88, "edo-012": 76,
  "edo-013": 6, "edo-014": 55, "edo-015": 31, "edo-016": 56, "edo-017": 48, "edo-018": 108,
  "edo-019": 28, "edo-020": 65, "edo-021": 75, "edo-022": 103, "edo-023": 118, "edo-024": 81
};

export function normalizeSpotId(spotId: string) {
  const legacy = LEGACY_SPOT_IDS[spotId];
  return legacy ? `edo-v${String(legacy).padStart(3, "0")}` : spotId;
}

function migrateProgress(state: ProgressState): ProgressState {
  const next: ProgressState = {};
  for (const [seriesId, entries] of Object.entries(state)) {
    next[seriesId] = {};
    for (const [spotId, entry] of Object.entries(entries ?? {})) {
      const id = normalizeSpotId(spotId);
      const existing = next[seriesId][id];
      next[seriesId][id] = existing
        ? { ...existing, collected: existing.collected || entry.collected, photographed: existing.photographed || entry.photographed }
        : entry;
    }
  }
  return next;
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return {};
  try {
    return migrateProgress(JSON.parse(window.localStorage.getItem(progressStorageKey) ?? "{}") as ProgressState);
  } catch {
    return {};
  }
}

export function saveProgress(progress: ProgressState) {
  window.localStorage.setItem(progressStorageKey, JSON.stringify(progress));
}

export function routeCompletion(badge: RouteBadge, entries: Record<string, ProgressEntry> | undefined) {
  const collected = badge.requiredSpotIds.filter((id) => entries?.[id]?.collected).length;
  const total = badge.requiredSpotIds.length;
  return { collected, total, ratio: total === 0 ? 0 : collected / total, done: total > 0 && collected === total };
}

export function getSpotState(entry: ProgressEntry | undefined, distanceM: number | null, radiusM: number): SpotState {
  if (entry?.photographed) return "photographed";
  if (entry?.collected) return "collected";
  if (distanceM !== null && distanceM <= radiusM) return "in-range";
  return "locked";
}

export function formatDistance(meters: number | null) {
  if (meters === null) return "--";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

export function getMetSearchUrl(spot: Spot) {
  const query = spot.artworkQuery ?? `Utagawa Hiroshige ${spot.titleJa || spot.title}`;
  return `https://www.metmuseum.org/art/collection/search?q=${encodeURIComponent(query)}`;
}

export function getDirectionsUrl(spot: Spot) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${spot.lat},${spot.lng}`)}&travelmode=walking`;
}
