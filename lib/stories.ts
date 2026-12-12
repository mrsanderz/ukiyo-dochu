import type { ProgressEntry, RouteBadge, SpotTier, Story } from "@/lib/types";
import { routeCompletion } from "@/lib/game";

export const storyReadStorageKey = "ukiyo-dochu-stories-read-v1";

type Context = {
  progress: Record<string, ProgressEntry>;
  badges: RouteBadge[];
};

/** Whether a spot has reached a stage. Later stages include the earlier ones. */
export function tierDone(entry: ProgressEntry | undefined, tier: SpotTier) {
  if (tier === "photo") return Boolean(entry?.photographed);
  if (tier === "collect") return Boolean(entry?.collected || entry?.photographed);
  return Boolean(entry?.viewed || entry?.collected || entry?.photographed);
}

export const SPOT_TIERS: SpotTier[] = ["view", "collect", "photo"];

/** The three stories of a spot, in stage order (pending ones included, as slots). */
export function spotStories(stories: Story[], spotId: string) {
  return SPOT_TIERS.map((tier) =>
    stories.find((story) => story.unlock.kind === "spot" && story.unlock.spotId === spotId && (story.unlock.tier ?? "collect") === tier)
  );
}

export function isStoryUnlocked(story: Story, { progress, badges }: Context) {
  if (story.pending) return false;
  const unlock = story.unlock;
  if (unlock.kind === "spot") return tierDone(progress[unlock.spotId], unlock.tier ?? "collect");
  if (unlock.kind === "badge") {
    const badge = badges.find((item) => item.id === unlock.badgeId);
    return badge ? routeCompletion(badge, progress).done : false;
  }
  const collected = Object.values(progress).filter((entry) => entry?.collected).length;
  return collected >= unlock.count;
}

/** Stories that become available when progress moves from `before` to `after`. */
export function newlyUnlockedStories(stories: Story[], badges: RouteBadge[], before: Record<string, ProgressEntry>, after: Record<string, ProgressEntry>) {
  return stories.filter((story) => !isStoryUnlocked(story, { progress: before, badges }) && isStoryUnlocked(story, { progress: after, badges }));
}

export function loadReadStories(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    return new Set(JSON.parse(window.localStorage.getItem(storyReadStorageKey) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function saveReadStories(ids: Set<string>) {
  window.localStorage.setItem(storyReadStorageKey, JSON.stringify([...ids]));
}
