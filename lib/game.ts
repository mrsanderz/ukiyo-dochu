import { seriesCollection } from "@/lib/data";
import type { ConfidenceLevel, ProgressEntry, ProgressState, RouteBadge, Spot } from "@/lib/types";

export const progressStorageKey = "ukiyo-dochu-progress-v2";
export const metOpenAccessHubUrl = "https://www.metmuseum.org/hubs/open-access";

export const POINTS_COLLECT = 100;
export const POINTS_PHOTO = 50;

export type UserPosition = { lat: number; lng: number };

export type SpotState = "locked" | "in-range" | "collected" | "photographed";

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

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(progressStorageKey) ?? "{}") as ProgressState;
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
