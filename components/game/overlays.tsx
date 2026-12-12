"use client";

import { useEffect } from "react";
import type { RouteBadge, Spot } from "@/lib/types";
import { ArtCard } from "@/components/game/art-card";

export function SplashScreen({
  heroUrl,
  collected,
  total,
  onStart
}: {
  heroUrl: string | null;
  collected: number;
  total: number;
  onStart: () => void;
}) {
  return (
    <div className="splash" role="dialog" aria-modal="true" aria-label="浮世道中">
      {heroUrl ? <div className="splash-hero" style={{ backgroundImage: `url(${heroUrl})` }} aria-hidden="true" /> : null}
      <div className="splash-inner">
        <p className="splash-kicker">UKIYO DOCHU · 歌川廣重《名所江戶百景》</p>
        <h1 className="splash-title">
          浮世<span>道中</span>
        </h1>
        <p className="splash-lead">帶著 170 年前的浮世繪，在現代東京找回江戶的風景。</p>
        <ol className="splash-steps">
          <li>
            <b>一</b>
            <span>
              在地圖上挑一個<strong>景點</strong>
            </span>
          </li>
          <li>
            <b>二</b>
            <span>
              走進<strong>收集圈</strong>，收下這幅畫
            </span>
          </li>
          <li>
            <b>三</b>
            <span>
              拍下現在的風景，集滿<strong>路線徽章</strong>
            </span>
          </li>
        </ol>
        <button type="button" className="cta cta--collect splash-cta" onClick={onStart} autoFocus>
          {collected > 0 ? `繼續旅程（${collected} / ${total}）` : "開始旅程"}
        </button>
      </div>
    </div>
  );
}

export type Celebration = {
  spot: Spot;
  thumbnailUrl: string | null;
  points: number;
  kind: "collect" | "photo";
  badge?: RouteBadge;
};

export function CelebrationOverlay({ celebration, onClose }: { celebration: Celebration; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => (event.key === "Escape" || event.key === "Enter") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-label="收集成功" onClick={onClose}>
      <div className="celebrate-burst" aria-hidden="true" />
      <div className="celebrate-card" onClick={(event) => event.stopPropagation()}>
        <div className="celebrate-art">
          <ArtCard spot={celebration.spot} thumbnailUrl={celebration.thumbnailUrl} />
          <span className="celebrate-stamp" aria-hidden="true">
            {celebration.kind === "photo" ? "写" : "収"}
          </span>
        </div>
        <p className="celebrate-kicker">{celebration.kind === "photo" ? "現地照片已記錄" : "收集成功"}</p>
        <h2>{celebration.spot.title}</h2>
        <p className="celebrate-points">+{celebration.points} pt</p>
        {celebration.badge ? (
          <div className="celebrate-badge">
            <span className="badge-emblem is-small" aria-hidden="true">
              <span>{celebration.badge.title.slice(0, 2)}</span>
            </span>
            <span>
              獲得徽章 <strong>{celebration.badge.title}</strong>
            </span>
          </div>
        ) : null}
        <button type="button" className="cta cta--collect" onClick={onClose}>
          繼續探索
        </button>
      </div>
    </div>
  );
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(timer);
  }, [message, onDone]);

  return (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
