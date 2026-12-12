import type { ProgressEntry, RouteBadge, Story } from "@/lib/types";
import { routeCompletion } from "@/lib/game";

export const storyReadStorageKey = "ukiyo-dochu-stories-read-v1";

type Context = {
  progress: Record<string, ProgressEntry>;
  badges: RouteBadge[];
};

export function isStoryUnlocked(story: Story, { progress, badges }: Context) {
  const unlock = story.unlock;
  if (unlock.kind === "spot") return Boolean(progress[unlock.spotId]?.collected);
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

export function unlockHint(story: Story, badges: RouteBadge[], spotTitle: (spotId: string) => string) {
  const unlock = story.unlock;
  if (unlock.kind === "spot") return `收集「${spotTitle(unlock.spotId)}」後解鎖`;
  if (unlock.kind === "badge") return `集滿「${badges.find((badge) => badge.id === unlock.badgeId)?.title ?? "路線"}」後解鎖`;
  return `收集 ${unlock.count} 景後解鎖`;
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
