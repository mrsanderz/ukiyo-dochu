"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { User } from "@supabase/supabase-js";
import type { Franchise, ProgressEntry, Series } from "@/lib/types";
import type { ArtworkRegistryRecord } from "@/lib/types";
import type { Season } from "@/lib/types";
import { useI18n } from "@/lib/i18n/context";
import { LOCALES } from "@/lib/i18n/locales";
import { ArtCard } from "@/components/game/art-card";
import { IconClose, IconLock } from "@/components/game/icons";

export function PanelShell({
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
  const { t } = useI18n();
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
          <button type="button" className="icon-btn icon-btn--plain" onClick={onClose} aria-label={t("common.close")}>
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
  const { t } = useI18n();
  const [filter, setFilter] = useState<BookFilter>("all");
  const [route, setRoute] = useState("all");
  const [season, setSeason] = useState<"all" | Season>("all");
  const routes = ["all", ...new Set(series.spots.map((spot) => spot.route))];
  const collectedCount = series.spots.filter((spot) => progress[spot.id]?.collected).length;

  const visible = series.spots.filter((spot) => {
    const isCollected = Boolean(progress[spot.id]?.collected);
    if (filter === "collected" && !isCollected) return false;
    if (filter === "missing" && isCollected) return false;
    if (season !== "all" && spot.season !== season) return false;
    return route === "all" || spot.route === route;
  });

  return (
    <PanelShell title={t("book.title")} kicker={`${series.title} · ${collectedCount} / ${series.spots.length}`} onClose={onClose} wide>
      <div className="chip-scroll" role="tablist" aria-label={t("book.status")}>
        {(
          [
            ["all", t("book.all")],
            ["collected", t("book.collected")],
            ["missing", t("book.missing")]
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={filter === value} className={clsx("chip", filter === value && "is-on")} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
        <span className="chip-divider" aria-hidden="true" />
        {(["all", "spring", "summer", "autumn", "winter"] as const).map((value) => (
          <button key={value} type="button" className={clsx("chip", `chip--${value}`, season === value && "is-on")} onClick={() => setSeason(value)}>
            {t(`season.${value}` as const)}
          </button>
        ))}
      </div>
      <div className="chip-scroll" aria-label={t("book.routes")}>
        {routes.map((value) => (
          <button key={value} type="button" className={clsx("chip", route === value && "is-on")} onClick={() => setRoute(value)}>
            {value === "all" ? t("book.allRoutes") : value}
          </button>
        ))}
      </div>

      <div className="book-grid">
        {visible.map((spot) => {
          const entry = progress[spot.id];
          const isCollected = Boolean(entry?.collected);
          const isViewed = isCollected || Boolean(entry?.viewed);
          return (
            <button
              key={spot.id}
              type="button"
              className={clsx("book-card", isCollected && "is-collected", spot.id === selectedSpotId && "is-current")}
              onClick={() => onPick(spot.id)}
            >
              <ArtCard spot={spot} thumbnailUrl={registry[spot.id]?.thumbnailUrl} locked={!isViewed} />
              <span className="book-card-number">{spot.number}</span>
              {entry?.photographed ? <span className="book-card-star" aria-label={t("book.photographed")}>★</span> : null}
              {isViewed && !isCollected ? (
                <span className="book-card-seal" aria-label={t("book.viewed")}>
                  観
                </span>
              ) : null}
              {!isViewed ? (
                <span className="book-card-lock" aria-hidden="true">
                  <IconLock size={16} />
                </span>
              ) : null}
              <span className="book-card-title">{spot.title}</span>
            </button>
          );
        })}
        {visible.length === 0 ? <p className="empty-note">{t("book.empty")}</p> : null}
      </div>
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
  saveCode,
  onImportSave,
  onNotify,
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
  onSignIn: () => void;
  onSignOut: () => void;
  saveCode: string;
  onImportSave: (code: string) => void;
  onNotify: (text: string) => void;
  onDemoLocation: () => void;
  onResetProgress: () => void;
  onShowIntro: () => void;
  onClose: () => void;
}) {
  const { t, locale, setLocale } = useI18n();
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState("");

  return (
    <PanelShell title={t("settings.title")} kicker={t("settings.kicker")} onClose={onClose}>
      <section className="settings-section">
        <h3>{t("settings.language")}</h3>
        <div className="lang-switch lang-switch--panel" role="radiogroup" aria-label={t("settings.language")}>
          {LOCALES.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={locale === item.id} className={locale === item.id ? "is-on" : undefined} onClick={() => setLocale(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h3>{t("settings.series")}</h3>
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
                <em>{enabled ? (item.id === selectedSeriesId ? t("settings.playing") : t("settings.available")) : t("settings.soon")}</em>
              </button>
            );
          })}
        </div>
      </section>

      <section className="settings-section">
        <h3>{t("save.title")}</h3>
        <p className="settings-note">{t("save.note")}</p>
        <textarea className="save-code" readOnly value={saveCode} rows={3} onFocus={(event) => event.currentTarget.select()} aria-label={t("save.title")} />
        <div className="settings-row">
          <button
            type="button"
            className="pill-btn pill-btn--primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(saveCode);
                onNotify(t("save.copied"));
              } catch {
                onNotify(t("save.copyFailed"));
              }
            }}
          >
            {t("save.copy")}
          </button>
        </div>
        <form
          className="save-import"
          onSubmit={(event) => {
            event.preventDefault();
            onImportSave(importText);
            setImportText("");
          }}
        >
          <label className="settings-note" htmlFor="save-import-input">
            {t("save.importLabel")}
          </label>
          <div className="settings-row">
            <input
              id="save-import-input"
              className="text-input"
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder="UD1-…"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="pill-btn" disabled={importText.trim() === ""}>
              {t("save.import")}
            </button>
          </div>
        </form>
      </section>

      <section className="settings-section">
        <h3>{t("settings.account")}</h3>
        <p className="settings-note">{authMessage}</p>
        {hasSupabase ? (
          authUser ? (
            <div className="settings-row">
              <span className="tag">{authUser.email}</span>
              <button type="button" className="pill-btn" onClick={onSignOut}>
                {t("settings.signOut")}
              </button>
            </div>
          ) : (
            <div className="settings-row">
              <button type="button" className="pill-btn pill-btn--primary" onClick={onSignIn}>
                {t("settings.google")}
              </button>
            </div>
          )
        ) : null}
        {hasSupabase ? <p className="settings-note">{t("settings.privacy")}</p> : null}
      </section>

      <section className="settings-section">
        <h3>{t("settings.other")}</h3>
        <div className="settings-stack">
          <button type="button" className="pill-btn" onClick={onShowIntro}>
            {t("settings.intro")}
          </button>
          <button type="button" className="pill-btn" onClick={onDemoLocation}>
            {t("settings.demo")}
          </button>
          {confirmReset ? (
            <div className="settings-row">
              <span className="settings-note">{t("settings.resetConfirm")}</span>
              <button
                type="button"
                className="pill-btn pill-btn--danger"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
              >
                {t("settings.resetYes")}
              </button>
              <button type="button" className="pill-btn" onClick={() => setConfirmReset(false)}>
                {t("settings.cancel")}
              </button>
            </div>
          ) : (
            <button type="button" className="pill-btn" onClick={() => setConfirmReset(true)}>
              {t("settings.reset")}
            </button>
          )}
        </div>
        <p className="settings-credit">
          {t("settings.credit")} {t("settings.openSource")}
        </p>
      </section>
    </PanelShell>
  );
}
