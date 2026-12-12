"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { User } from "@supabase/supabase-js";
import type { Franchise, ProgressEntry, RouteBadge, Series } from "@/lib/types";
import type { ArtworkRegistryRecord } from "@/lib/types";
import { routeCompletion } from "@/lib/game";
import { ArtCard } from "@/components/game/art-card";
import { IconClose, IconLock } from "@/components/game/icons";

function PanelShell({
  title,
  kicker,
  onClose,
  children,
  wide = false
}: {
  title: string;
  kicker: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="panel-backdrop" onClick={onClose}>
      <div
        className={clsx("panel", wide && "panel--wide")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="panel-head">
          <div>
            <span className="panel-kicker">{kicker}</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn icon-btn--plain" onClick={onClose} aria-label="關閉">
            <IconClose />
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </div>
    </div>
  );
}

type BookFilter = "all" | "collected" | "missing";

export function CollectionBook({
  series,
  progress,
  registry,
  selectedSpotId,
  onPick,
  onClose
}: {
  series: Series;
  progress: Record<string, ProgressEntry>;
  registry: Record<string, ArtworkRegistryRecord>;
  selectedSpotId?: string;
  onPick: (spotId: string) => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<BookFilter>("all");
  const [route, setRoute] = useState("all");
  const routes = ["all", ...new Set(series.spots.map((spot) => spot.route))];
  const collectedCount = series.spots.filter((spot) => progress[spot.id]?.collected).length;

  const visible = series.spots.filter((spot) => {
    const isCollected = Boolean(progress[spot.id]?.collected);
    if (filter === "collected" && !isCollected) return false;
    if (filter === "missing" && isCollected) return false;
    return route === "all" || spot.route === route;
  });

  return (
    <PanelShell title="收藏冊" kicker={`${series.title} · ${collectedCount} / ${series.spots.length}`} onClose={onClose} wide>
      <div className="chip-scroll" role="tablist" aria-label="收藏狀態">
        {(
          [
            ["all", "全部"],
            ["collected", "已收藏"],
            ["missing", "未收藏"]
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={filter === value} className={clsx("chip", filter === value && "is-on")} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
        <span className="chip-divider" aria-hidden="true" />
        {routes.map((value) => (
          <button key={value} type="button" className={clsx("chip", route === value && "is-on")} onClick={() => setRoute(value)}>
            {value === "all" ? "所有路線" : value}
          </button>
        ))}
      </div>

      <div className="book-grid">
        {visible.map((spot) => {
          const entry = progress[spot.id];
          const isCollected = Boolean(entry?.collected);
          return (
            <button
              key={spot.id}
              type="button"
              className={clsx("book-card", isCollected && "is-collected", spot.id === selectedSpotId && "is-current")}
              onClick={() => onPick(spot.id)}
            >
              <ArtCard spot={spot} thumbnailUrl={registry[spot.id]?.thumbnailUrl} locked={!isCollected} />
              <span className="book-card-number">{spot.number}</span>
              {entry?.photographed ? <span className="book-card-star" aria-label="已拍照">★</span> : null}
              {!isCollected ? (
                <span className="book-card-lock" aria-hidden="true">
                  <IconLock size={16} />
                </span>
              ) : null}
              <span className="book-card-title">{spot.title}</span>
            </button>
          );
        })}
        {visible.length === 0 ? <p className="empty-note">這個分類還沒有景點。</p> : null}
      </div>
    </PanelShell>
  );
}

export function BadgesPanel({
  badges,
  progress,
  onClose
}: {
  badges: RouteBadge[];
  progress: Record<string, ProgressEntry>;
  onClose: () => void;
}) {
  const doneCount = badges.filter((badge) => routeCompletion(badge, progress).done).length;
  return (
    <PanelShell title="路線徽章" kicker={`已獲得 ${doneCount} / ${badges.length}`} onClose={onClose}>
      <ul className="badge-list">
        {badges.map((badge) => {
          const completion = routeCompletion(badge, progress);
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
              </div>
              <span className="badge-count">
                {completion.collected}/{completion.total}
              </span>
            </li>
          );
        })}
      </ul>
    </PanelShell>
  );
}

export function SettingsPanel({
  franchises,
  enabledSeriesIds,
  selectedSeriesId,
  onSeriesChange,
  hasSupabase,
  authUser,
  authMessage,
  onSignIn,
  onSignOut,
  onDemoLocation,
  onResetProgress,
  onShowIntro,
  onClose
}: {
  franchises: Franchise[];
  enabledSeriesIds: string[];
  selectedSeriesId: string;
  onSeriesChange: (seriesId: string) => void;
  hasSupabase: boolean;
  authUser: User | null;
  authMessage: string;
  onSignIn: (email: string) => void;
  onSignOut: () => void;
  onDemoLocation: () => void;
  onResetProgress: () => void;
  onShowIntro: () => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <PanelShell title="設定" kicker="旅程與帳號" onClose={onClose}>
      <section className="settings-section">
        <h3>系列</h3>
        <div className="series-list">
          {franchises.map((item) => {
            const enabled = enabledSeriesIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={!enabled}
                className={clsx("series-card", item.id === selectedSeriesId && "is-on")}
                onClick={() => onSeriesChange(item.id)}
              >
                <strong>{item.title}</strong>
                <span>
                  {item.artist} · {item.period}
                </span>
                <em>{enabled ? (item.id === selectedSeriesId ? "遊玩中" : "可遊玩") : "即將推出"}</em>
              </button>
            );
          })}
        </div>
      </section>

      <section className="settings-section">
        <h3>帳號</h3>
        <p className="settings-note">{authMessage}</p>
        {hasSupabase ? (
          authUser ? (
            <div className="settings-row">
              <span className="tag">{authUser.email}</span>
              <button type="button" className="pill-btn" onClick={onSignOut}>
                登出
              </button>
            </div>
          ) : (
            <form
              className="settings-row"
              onSubmit={(event) => {
                event.preventDefault();
                onSignIn(email);
              }}
            >
              <input className="text-input" type="email" required placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
              <button type="submit" className="pill-btn pill-btn--primary">
                寄送登入連結
              </button>
            </form>
          )
        ) : null}
      </section>

      <section className="settings-section">
        <h3>其他</h3>
        <div className="settings-stack">
          <button type="button" className="pill-btn" onClick={onShowIntro}>
            再看一次玩法說明
          </button>
          <button type="button" className="pill-btn" onClick={onDemoLocation}>
            示範位置：東京站
          </button>
          {confirmReset ? (
            <div className="settings-row">
              <span className="settings-note">確定清除本系列的本機進度？</span>
              <button
                type="button"
                className="pill-btn pill-btn--danger"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
              >
                清除
              </button>
              <button type="button" className="pill-btn" onClick={() => setConfirmReset(false)}>
                取消
              </button>
            </div>
          ) : (
            <button type="button" className="pill-btn" onClick={() => setConfirmReset(true)}>
              清除本系列進度
            </button>
          )}
        </div>
        <p className="settings-credit">
          圖版來源：The Metropolitan Museum of Art Open Access（CC0）。底圖：OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors。
        </p>
      </section>
    </PanelShell>
  );
}
