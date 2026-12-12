"use client";

import { useRef } from "react";
import clsx from "clsx";
import type { Spot, Story } from "@/lib/types";
import {
  confidenceLabel,
  formatDistance,
  getDirectionsUrl,
  POINTS_COLLECT,
  POINTS_PHOTO,
  SEASON_LABEL,
  type SpotState
} from "@/lib/game";
import { ArtCard } from "@/components/game/art-card";
import {
  IconCamera,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconFrame,
  IconWalk
} from "@/components/game/icons";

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
  story,
  storyRead,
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
  story?: Story;
  storyRead: boolean;
  onReadStory: (story: Story) => void;
}) {
  const dragStartY = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const collected = state === "collected" || state === "photographed";
  const photographed = state === "photographed";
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
        <IconCheck size={20} /> 全部完成
      </button>
    );
  } else if (collected) {
    primary = (
      <button type="button" className="cta cta--photo" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
        <IconCamera size={20} /> {isUploading ? "上傳中…" : `拍照 +${POINTS_PHOTO}`}
      </button>
    );
  } else if (outOfRange) {
    primary = (
      <a className="cta cta--go" href={getDirectionsUrl(spot)} target="_blank" rel="noreferrer">
        <IconWalk size={20} /> 前往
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
        收集 <small>+{POINTS_COLLECT}</small>
      </button>
    );
  }

  return (
    <section className={clsx("spot-sheet", expanded && "is-expanded", `is-${state}`)} aria-label="目前景點">
      {photoInput}
      <div className="sheet-grab" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} role="button" tabIndex={0}
        aria-expanded={expanded}
        aria-label={expanded ? "收合景點資訊" : "展開景點資訊"}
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
        <button type="button" className="nav-btn" onClick={onPrev} aria-label="上一個景點">
          <IconChevronLeft />
        </button>
        <div className="sheet-title" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}>
          <span className={clsx("spot-seal", collected && "is-collected")}>{spot.number}</span>
          <div className="sheet-title-text">
            <span className="sheet-kicker">
              {spot.season ? `${SEASON_LABEL[spot.season]}之景 · ` : ""}
              {spot.ward} · {index + 1}/{total}
            </span>
            <h2>{spot.title}</h2>
          </div>
        </div>
        <button type="button" className="nav-btn" onClick={onNext} aria-label="下一個景點">
          <IconChevronRight />
        </button>
      </div>

      <div className="sheet-action">
        <div className="range-meter">
          <div className="range-meter-top">
            <span>{collected ? "已收藏" : state === "in-range" ? "已進入收集圈！" : hasPosition ? "距離" : "尚未定位"}</span>
            <strong>{collected ? (photographed ? "★ 拍照完成" : "還可拍照加分") : formatDistance(distanceM)}</strong>
          </div>
          <div className="range-meter-bar" aria-hidden="true">
            <span style={{ width: `${collected ? 100 : Math.round(rangeRatio * 100)}%` }} />
          </div>
          <span className="range-meter-note">收集圈 {spot.radiusM} m · {spot.modernPlace}</span>
        </div>
        {primary}
      </div>

      <div className="sheet-detail">
        <figure className="sheet-art">
          <ArtCard spot={spot} thumbnailUrl={thumbnailUrl} />
          <figcaption>
            歌川廣重《名所江戶百景》第 {spot.number} 景 · {spot.titleJa}
          </figcaption>
        </figure>

        <h3 className="detail-heading">任務</h3>
        <ol className="quest-list">
          <li className={clsx(collected && "is-done")}>
            <span className="quest-check">{collected ? <IconCheck size={16} /> : "1"}</span>
            <div>
              <strong>走進 {spot.radiusM} m 收集圈</strong>
              <p>{spot.summary}</p>
            </div>
            <span className="quest-points">+{POINTS_COLLECT}</span>
          </li>
          <li className={clsx(photographed && "is-done")}>
            <span className="quest-check">{photographed ? <IconCheck size={16} /> : "2"}</span>
            <div>
              <strong>拍一張現地對照照片</strong>
              <p>{spot.modernPrompt}</p>
            </div>
            <span className="quest-points">+{POINTS_PHOTO}</span>
          </li>
        </ol>

        {story ? (
          collected ? (
            <button type="button" className="story-teaser" onClick={() => onReadStory(story)}>
              <span className="story-teaser-label">
                景點故事{!storyRead ? <span className="new-tag">NEW</span> : null}
              </span>
              <strong>{story.title}</strong>
              <span className="story-teaser-text">{story.body[0]}</span>
              <span className="story-teaser-more">閱讀全文 →</span>
            </button>
          ) : (
            <div className="story-teaser is-locked">
              <span className="story-teaser-label">景點故事</span>
              <strong>收集這一景後解鎖</strong>
              <span className="story-teaser-text">走進收集圈，聽聽這個地方的故事。</span>
            </div>
          )
        ) : null}

        <div className="tip-card">
          <span className="tip-label">觀察提示</span>
          <p>{spot.observationTip}</p>
        </div>

        <div className="detail-actions">
          <a className="pill-btn" href={getDirectionsUrl(spot)} target="_blank" rel="noreferrer">
            <IconWalk size={18} /> 步行導航
          </a>
          <a className="pill-btn" href={officialUrl} target="_blank" rel="noreferrer">
            <IconFrame size={18} /> 館藏原圖
          </a>
          <button type="button" className="pill-btn" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
            <IconCamera size={18} /> 上傳照片
          </button>
        </div>

        <p className="detail-footnote">
          <span className="tag">{spot.route}</span>
          <span className="tag">{confidenceLabel(spot.confidence)}</span>
          {spot.locationNote}
        </p>
      </div>
    </section>
  );
}
