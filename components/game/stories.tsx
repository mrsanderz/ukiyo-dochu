"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { ArtworkRegistryRecord, ProgressEntry, Series, Spot, Story, StoryCategory } from "@/lib/types";
import { routeCompletion } from "@/lib/game";
import { isStoryUnlocked, unlockHint } from "@/lib/stories";
import { PanelShell } from "@/components/game/panels";
import { ArtCard } from "@/components/game/art-card";
import { IconClose, IconLock, IconScroll } from "@/components/game/icons";

const CATEGORY_LABEL: Record<StoryCategory, string> = {
  spot: "景點故事",
  route: "路線傳說",
  artist: "廣重生平"
};

export function storyKicker(story: Story, spotsById: Record<string, Spot>) {
  if (story.category === "spot" && story.unlock.kind === "spot") {
    const spot = spotsById[story.unlock.spotId];
    return spot ? `景點故事 · 第 ${Number(spot.number)} 景 ${spot.title}` : "景點故事";
  }
  if (story.unlock.kind === "progress") return `廣重生平 · 收集 ${story.unlock.count} 景`;
  return CATEGORY_LABEL[story.category];
}

export function StoriesPanel({
  series,
  progress,
  registry,
  readIds,
  onOpen,
  onClose
}: {
  series: Series;
  progress: Record<string, ProgressEntry>;
  registry: Record<string, ArtworkRegistryRecord>;
  readIds: Set<string>;
  onOpen: (story: Story) => void;
  onClose: () => void;
}) {
  const stories = series.stories ?? [];
  const [tab, setTab] = useState<StoryCategory>("spot");
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const context = { progress, badges: series.routeBadges };
  const spotsById = Object.fromEntries(series.spots.map((spot) => [spot.id, spot]));
  const spotTitle = (spotId: string) => spotsById[spotId]?.title ?? "景點";
  const unlockedCount = stories.filter((story) => isStoryUnlocked(story, context)).length;
  const collectedCount = Object.values(progress).filter((entry) => entry?.collected).length;

  const unreadIn = (category: StoryCategory) =>
    stories.filter((story) => story.category === category && isStoryUnlocked(story, context) && !readIds.has(story.id)).length;

  const visible = stories.filter((story) => story.category === tab && (!onlyUnlocked || isStoryUnlocked(story, context)));

  return (
    <PanelShell title="故事" kicker={`已解鎖 ${unlockedCount} / ${stories.length} 則`} onClose={onClose} wide>
      <div className="story-tabs" role="tablist">
        {(["spot", "route", "artist"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={clsx("story-tab", tab === value && "is-on")} onClick={() => setTab(value)}>
            {CATEGORY_LABEL[value]}
            {unreadIn(value) > 0 ? <span className="new-dot">{unreadIn(value)}</span> : null}
          </button>
        ))}
      </div>

      {tab === "spot" ? (
        <>
          <label className="story-filter">
            <input type="checkbox" checked={onlyUnlocked} onChange={(event) => setOnlyUnlocked(event.target.checked)} /> 只看已解鎖
          </label>
          <ul className="story-list">
            {visible.map((story) => {
              const unlocked = isStoryUnlocked(story, context);
              const spot = story.imageSpotId ? spotsById[story.imageSpotId] : undefined;
              return (
                <li key={story.id}>
                  <button type="button" className={clsx("story-item", !unlocked && "is-locked")} disabled={!unlocked} onClick={() => onOpen(story)}>
                    <span className="story-item-art">
                      {spot ? <ArtCard spot={spot} thumbnailUrl={registry[spot.id]?.thumbnailUrl} locked={!unlocked} /> : null}
                    </span>
                    <span className="story-item-text">
                      <small>{spot ? `第 ${Number(spot.number)} 景 · ${spot.title}` : CATEGORY_LABEL[story.category]}</small>
                      <strong>{unlocked ? story.title : "？？？"}</strong>
                      <em>{unlocked ? story.body[0] : unlockHint(story, series.routeBadges, spotTitle)}</em>
                    </span>
                    {unlocked && !readIds.has(story.id) ? <span className="new-tag">NEW</span> : null}
                    {!unlocked ? <IconLock size={16} className="story-item-lock" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {tab === "route" ? (
        <ul className="badge-list">
          {series.routeBadges.map((badge) => {
            const completion = routeCompletion(badge, progress);
            const story = stories.find((item) => item.unlock.kind === "badge" && item.unlock.badgeId === badge.id);
            return (
              <li key={badge.id} className={clsx("badge-row", completion.done && "is-done")}>
                <div className="badge-emblem" aria-hidden="true">
                  <span>{badge.title.slice(0, 2)}</span>
                </div>
                <div className="badge-info">
                  <strong>{badge.title}</strong>
                  <p>{badge.description}</p>
                  <div className="badge-bar" aria-hidden="true">
                    <span style={{ width: `${completion.ratio * 100}%` }} />
                  </div>
                  {story ? (
                    <button type="button" className="badge-story" disabled={!completion.done} onClick={() => onOpen(story)}>
                      {completion.done ? <IconScroll size={16} /> : <IconLock size={16} />}
                      {completion.done ? `閱讀《${story.title}》` : `集滿 ${completion.total} 景解鎖故事`}
                      {completion.done && !readIds.has(story.id) ? <span className="new-tag">NEW</span> : null}
                    </button>
                  ) : null}
                </div>
                <span className="badge-count">
                  {completion.collected}/{completion.total}
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}

      {tab === "artist" ? (
        <ol className="timeline">
          {visible.map((story) => {
            const unlocked = isStoryUnlocked(story, context);
            const need = story.unlock.kind === "progress" ? story.unlock.count : 0;
            return (
              <li key={story.id} className={clsx("timeline-item", unlocked && "is-unlocked")}>
                <span className="timeline-dot">{need}</span>
                <button type="button" className="timeline-card" disabled={!unlocked} onClick={() => onOpen(story)}>
                  <small>收集 {need} 景</small>
                  <strong>{unlocked ? story.title : "？？？"}</strong>
                  {unlocked ? (
                    <em>{story.body[0]}</em>
                  ) : (
                    <span className="timeline-progress">
                      <span style={{ width: `${Math.min(100, (collectedCount / need) * 100)}%` }} />
                    </span>
                  )}
                  {unlocked && !readIds.has(story.id) ? <span className="new-tag">NEW</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}
    </PanelShell>
  );
}

export function StoryReader({
  story,
  spot,
  imageUrl,
  kicker,
  onClose
}: {
  story: Story;
  spot?: Spot;
  imageUrl: string | null;
  kicker: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="reader-backdrop" onClick={onClose}>
      <article className="reader" role="dialog" aria-modal="true" aria-label={story.title} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="icon-btn icon-btn--plain reader-close" onClick={onClose} aria-label="關閉">
          <IconClose />
        </button>
        {spot ? (
          <div className="reader-art">
            <ArtCard spot={spot} thumbnailUrl={imageUrl} />
          </div>
        ) : null}
        <p className="reader-kicker">{kicker}</p>
        <h2 className="reader-title">{story.title}</h2>
        <div className="reader-body">
          {story.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <button type="button" className="cta cta--collect reader-done" onClick={onClose}>
          讀完了
        </button>
      </article>
    </div>
  );
}
