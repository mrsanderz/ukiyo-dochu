"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { ArtworkRegistryRecord, ProgressEntry, Series, Spot, Story, StoryCategory } from "@/lib/types";
import { routeCompletion } from "@/lib/game";
import { isStoryUnlocked, SPOT_TIERS } from "@/lib/stories";
import { useI18n, type Translate } from "@/lib/i18n/context";
import { PanelShell } from "@/components/game/panels";
import { ArtCard } from "@/components/game/art-card";
import { IconClose, IconLock, IconScroll } from "@/components/game/icons";

const CATEGORY_ORDER: StoryCategory[] = ["spot", "route", "artist"];

export function storyKicker(story: Story, spotsById: Record<string, Spot>, t: Translate) {
  if (story.unlock.kind === "spot") {
    const spot = spotsById[story.unlock.spotId];
    const tier = story.unlock.tier ?? "collect";
    const part = t("story.part", { n: SPOT_TIERS.indexOf(tier) + 1, tier: t(`tier.${tier}` as const) });
    return spot ? `${t("reader.kickerSpot", { number: Number(spot.number), title: spot.title })} · ${part}` : t("stories.tab.spot");
  }
  if (story.unlock.kind === "progress") return t("reader.kickerArtist", { n: story.unlock.count });
  return t("reader.kickerRoute");
}

function unlockHint(story: Story, series: Series, t: Translate) {
  const unlock = story.unlock;
  if (unlock.kind === "spot") return t(`story.lock.${unlock.tier ?? "collect"}` as const);
  if (unlock.kind === "badge") return t("stories.hintBadge", { title: series.routeBadges.find((badge) => badge.id === unlock.badgeId)?.title ?? "" });
  return t("stories.hintProgress", { n: unlock.count });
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
  const { t } = useI18n();
  // Stories still being written stay out of the list; spot stories read in spot order, then stage order.
  const tierOrder = (story: Story) => (story.unlock.kind === "spot" ? SPOT_TIERS.indexOf(story.unlock.tier ?? "collect") : 0);
  const spotOrder = (story: Story) => (story.unlock.kind === "spot" ? story.unlock.spotId : "");
  const stories = (series.stories ?? [])
    .filter((story) => !story.pending)
    .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || spotOrder(a).localeCompare(spotOrder(b)) || tierOrder(a) - tierOrder(b));
  const [tab, setTab] = useState<StoryCategory>("spot");
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const context = { progress, badges: series.routeBadges };
  const spotsById = Object.fromEntries(series.spots.map((spot) => [spot.id, spot]));
  const unlockedCount = stories.filter((story) => isStoryUnlocked(story, context)).length;
  const collectedCount = Object.values(progress).filter((entry) => entry?.collected).length;

  const unreadIn = (category: StoryCategory) =>
    stories.filter((story) => story.category === category && isStoryUnlocked(story, context) && !readIds.has(story.id)).length;

  const visible = stories.filter((story) => story.category === tab && (!onlyUnlocked || isStoryUnlocked(story, context)));

  return (
    <PanelShell title={t("stories.title")} kicker={t("stories.kicker", { n: unlockedCount, total: stories.length })} onClose={onClose} wide>
      <div className="story-tabs" role="tablist">
        {(["spot", "route", "artist"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={clsx("story-tab", tab === value && "is-on")} onClick={() => setTab(value)}>
            {t(`stories.tab.${value}` as const)}
            {unreadIn(value) > 0 ? <span className="new-dot">{unreadIn(value)}</span> : null}
          </button>
        ))}
      </div>

      {tab === "spot" ? (
        <>
          <label className="story-filter">
            <input type="checkbox" checked={onlyUnlocked} onChange={(event) => setOnlyUnlocked(event.target.checked)} /> {t("stories.onlyUnlocked")}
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
                      <small>
                        {spot ? t("stories.viewLabel", { number: Number(spot.number), title: spot.title }) : t(`stories.tab.${story.category}` as const)}
                        {story.unlock.kind === "spot"
                          ? ` · ${t("story.part", { n: tierOrder(story) + 1, tier: t(`tier.${story.unlock.tier ?? "collect"}` as const) })}`
                          : null}
                      </small>
                      <strong>{unlocked ? story.title : "？？？"}</strong>
                      <em>{unlocked ? story.body[0] : unlockHint(story, series, t)}</em>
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
                      {completion.done ? t("stories.readRoute", { title: story.title }) : t("stories.routeLocked", { n: completion.total })}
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
                  <small>{t("stories.milestone", { n: need })}</small>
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
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="reader-backdrop" onClick={onClose}>
      <article className="reader" role="dialog" aria-modal="true" aria-label={story.title} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="icon-btn icon-btn--plain reader-close" onClick={onClose} aria-label={t("common.close")}>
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
          {t("reader.done")}
        </button>
      </article>
    </div>
  );
}
