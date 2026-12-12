"use client";

import { useRef } from "react";
import clsx from "clsx";
import type { SpotTier, Spot, Story } from "@/lib/types";
import { formatDistance, getDirectionsUrl, POINTS_COLLECT, POINTS_PHOTO, POINTS_VIEW, type SpotState } from "@/lib/game";
import { SPOT_TIERS } from "@/lib/stories";
import { useI18n } from "@/lib/i18n/context";
import { ArtCard } from "@/components/game/art-card";
import {
  IconCamera,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconFrame,
  IconLock,
  IconWalk
} from "@/components/game/icons";

const TIER_SEAL: Record<SpotTier, string> = { view: "観", collect: "収", photo: "写" };

export function SpotSheet({
  spot,
  index,
  total,
  state,
  distanceM,
  hasPosition,
  thumbnailUrl,
  officialUrl,
  expanded,
  onExpandedChange,
  onPrev,
  onNext,
  onCollect,
  onPhoto,
  isUploading,
  shakeKey,
  viewed,
  onView,
  stories,
  readIds,
  onReadStory
}: {
  spot: Spot;
  index: number;
  total: number;
  state: SpotState;
  distanceM: number | null;
  hasPosition: boolean;
  thumbnailUrl: string | null;
  officialUrl: string;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  onCollect: () => void;
  onPhoto: (file: File) => void;
  isUploading: boolean;
  shakeKey: number;
  viewed: boolean;
  onView: () => void;
  /** The spot's three stories in stage order (観, 収, 写). */
  stories: (Story | undefined)[];
  readIds: Set<string>;
  onReadStory: (story: Story) => void;
}) {
  const { t } = useI18n();
  const dragStartY = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const collected = state === "collected" || state === "photographed";
  const photographed = state === "photographed";
  const done: Record<SpotTier, boolean> = { view: viewed || collected, collect: collected, photo: photographed };
  const outOfRange = hasPosition && !collected && state !== "in-range";
  const rangeRatio = distanceM === null ? 0 : Math.min(1, spot.radiusM / Math.max(distanceM, 1));

  function handlePointerDown(event: React.PointerEvent) {
    dragStartY.current = event.clientY;
  }

  function handlePointerUp(event: React.PointerEvent) {
    if (dragStartY.current === null) return;
    const dy = event.clientY - dragStartY.current;
    dragStartY.current = null;
    if (dy < -30) onExpandedChange(true);
    else if (dy > 30) onExpandedChange(false);
    else onExpandedChange(!expanded);
  }

  const photoInput = (
    <input
      ref={fileInputRef}
      className="visually-hidden"
      type="file"
      accept="image/*"
      capture="environment"
      disabled={isUploading}
      onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) onPhoto(file);
        event.currentTarget.value = "";
      }}
    />
  );

  let primary: React.ReactNode;
  if (photographed) {
    primary = (
      <button type="button" className="cta cta--done" onClick={() => onExpandedChange(true)}>
        <IconCheck size={20} /> {t("cta.done")}
      </button>
    );
  } else if (collected) {
    primary = (
      <button type="button" className="cta cta--photo" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
        <IconCamera size={20} /> {isUploading ? t("cta.uploading") : t("cta.photo", { points: POINTS_PHOTO })}
      </button>
    );
  } else if (state !== "in-range" && !done.view) {
    // Anyone, anywhere, can start with the print itself.
    primary = (
      <button type="button" className="cta cta--view" onClick={onView}>
        <IconFrame size={20} /> {t("cta.view")} <small>+{POINTS_VIEW}</small>
      </button>
    );
  } else if (outOfRange) {
    primary = (
      <a className="cta cta--go" href={getDirectionsUrl(spot)} target="_blank" rel="noreferrer">
        <IconWalk size={20} /> {t("cta.go")}
      </a>
    );
  } else {
    primary = (
      <button
        key={shakeKey}
        type="button"
        className={clsx("cta cta--collect", state === "in-range" && "is-ready", shakeKey > 0 && "is-shaking")}
        onClick={onCollect}
      >
        {t("cta.collect")} <small>+{POINTS_COLLECT}</small>
      </button>
    );
  }

  return (
    <section className={clsx("spot-sheet", expanded && "is-expanded", `is-${state}`)} aria-label={t("sheet.label")}>
      {photoInput}
      <div className="sheet-grab" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} role="button" tabIndex={0}
        aria-expanded={expanded}
        aria-label={expanded ? t("sheet.collapse") : t("sheet.expand")}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onExpandedChange(!expanded);
          }
        }}
      >
        <span className="sheet-handle" aria-hidden="true" />
      </div>

      <div className="sheet-head">
        <button type="button" className="nav-btn" onClick={onPrev} aria-label={t("sheet.prev")}>
          <IconChevronLeft />
        </button>
        <div className="sheet-title" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}>
          <span className={clsx("spot-seal", collected && "is-collected")}>{spot.number}</span>
          <div className="sheet-title-text">
            <span className="sheet-kicker">
              {spot.season ? `${t("sheet.seasonView", { season: t(`season.${spot.season}` as const) })} · ` : ""}
              {spot.ward} · {index + 1}/{total}
            </span>
            <h2>{spot.title}</h2>
          </div>
        </div>
        <button type="button" className="nav-btn" onClick={onNext} aria-label={t("sheet.next")}>
          <IconChevronRight />
        </button>
      </div>

      <div className="sheet-action">
        <div className="range-meter">
          <div className="range-meter-top">
            <span>{collected ? t("sheet.collected") : state === "in-range" ? t("sheet.inRange") : hasPosition ? t("sheet.distance") : t("sheet.noLocation")}</span>
            <strong>{collected ? (photographed ? t("sheet.photoDone") : t("sheet.photoBonus")) : formatDistance(distanceM)}</strong>
          </div>
          <div className="range-meter-bar" aria-hidden="true">
            <span style={{ width: `${collected ? 100 : Math.round(rangeRatio * 100)}%` }} />
          </div>
          <span className="range-meter-note">{t("sheet.radius", { m: spot.radiusM, place: spot.modernPlace })}</span>
        </div>
        {primary}
      </div>

      <div className="sheet-detail">
        <figure className="sheet-art">
          <ArtCard spot={spot} thumbnailUrl={thumbnailUrl} />
          <figcaption>
            {t("sheet.caption", { number: Number(spot.number), titleJa: spot.titleJa })}
          </figcaption>
        </figure>

        <h3 className="detail-heading">{t("sheet.quests")}</h3>
        <ol className="quest-list">
          <li className={clsx(done.view && "is-done")}>
            <span className="quest-check">{done.view ? <IconCheck size={16} /> : TIER_SEAL.view}</span>
            <div>
              <strong>{t("quest.view")}</strong>
              <p>{t("quest.viewText")}</p>
              <button type="button" className="quest-action" onClick={onView}>
                {done.view ? t("quest.viewAgain") : t("cta.view")}
              </button>
            </div>
            <span className="quest-points">+{POINTS_VIEW}</span>
          </li>
          <li className={clsx(done.collect && "is-done")}>
            <span className="quest-check">{done.collect ? <IconCheck size={16} /> : TIER_SEAL.collect}</span>
            <div>
              <strong>{t("quest.collect", { m: spot.radiusM })}</strong>
              <p>{spot.summary}</p>
            </div>
            <span className="quest-points">+{POINTS_COLLECT}</span>
          </li>
          <li className={clsx(done.photo && "is-done")}>
            <span className="quest-check">{done.photo ? <IconCheck size={16} /> : TIER_SEAL.photo}</span>
            <div>
              <strong>{t("quest.photo")}</strong>
              <p>{spot.modernPrompt}</p>
            </div>
            <span className="quest-points">+{POINTS_PHOTO}</span>
          </li>
        </ol>

        <h3 className="detail-heading">{t("story.spot")}</h3>
        <div className="story-slots">
          {SPOT_TIERS.map((tier, index) => {
            const story = stories[index];
            if (!story) return null;
            const label = t("story.part", { n: index + 1, tier: t(`tier.${tier}` as const) });
            if (story.pending) {
              return (
                <div key={story.id} className="story-teaser is-locked is-pending">
                  <span className="story-teaser-label">{label}</span>
                  <strong>{t("story.pendingTitle")}</strong>
                  <span className="story-teaser-text">{t("story.pendingText")}</span>
                </div>
              );
            }
            if (!done[tier]) {
              return (
                <div key={story.id} className="story-teaser is-locked">
                  <span className="story-teaser-label">
                    <IconLock size={12} /> {label}
                  </span>
                  <strong>{t(`story.lock.${tier}` as const)}</strong>
                </div>
              );
            }
            return (
              <button key={story.id} type="button" className="story-teaser" onClick={() => onReadStory(story)}>
                <span className="story-teaser-label">
                  {label}
                  {!readIds.has(story.id) ? <span className="new-tag">NEW</span> : null}
                </span>
                <strong>{story.title}</strong>
                <span className="story-teaser-text">{story.body[0]}</span>
                <span className="story-teaser-more">{t("story.readMore")}</span>
              </button>
            );
          })}
        </div>

        <div className="tip-card">
          <span className="tip-label">{t("sheet.tip")}</span>
          <p>{spot.observationTip}</p>
        </div>

        <div className="detail-actions">
          <a className="pill-btn" href={getDirectionsUrl(spot)} target="_blank" rel="noreferrer">
            <IconWalk size={18} /> {t("action.walk")}
          </a>
          <a className="pill-btn" href={officialUrl} target="_blank" rel="noreferrer">
            <IconFrame size={18} /> {t("action.museum")}
          </a>
          {collected || state === "in-range" ? (
            <button type="button" className="pill-btn" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
              <IconCamera size={18} /> {t("action.upload")}
            </button>
          ) : null}
        </div>

        <p className="detail-footnote">
          <span className="tag">{spot.route}</span>
          <span className="tag">{t(`confidence.${spot.confidence}` as const)}</span>
          {spot.locationNote}
        </p>
      </div>
    </section>
  );
}
