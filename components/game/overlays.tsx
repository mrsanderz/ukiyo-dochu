"use client";

import { useEffect } from "react";
import type { RouteBadge, Spot, Story } from "@/lib/types";
import { ArtCard } from "@/components/game/art-card";
import { Rich, useI18n } from "@/lib/i18n/context";
import { LOCALES } from "@/lib/i18n/locales";
import { savePhotoToDevice } from "@/lib/photo";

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
  const { t, locale, setLocale } = useI18n();
  return (
    <div className="splash" role="dialog" aria-modal="true" aria-label={t("app.name")}>
      {heroUrl ? <div className="splash-hero" style={{ backgroundImage: `url(${heroUrl})` }} aria-hidden="true" /> : null}
      <div className="splash-inner">
        <div className="lang-switch" role="radiogroup" aria-label={t("settings.language")}>
          {LOCALES.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={locale === item.id} className={locale === item.id ? "is-on" : undefined} onClick={() => setLocale(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="splash-kicker">{t("app.kicker")}</p>
        <h1 className="splash-title">
          浮世<span>道中</span>
        </h1>
        <p className="splash-lead">{t("splash.lead")}</p>
        <ol className="splash-steps">
          <li>
            <b>一</b>
            <span>
              <Rich text={t("splash.step1")} />
            </span>
          </li>
          <li>
            <b>二</b>
            <span>
              <Rich text={t("splash.step2")} />
            </span>
          </li>
          <li>
            <b>三</b>
            <span>
              <Rich text={t("splash.step3")} />
            </span>
          </li>
        </ol>
        <button type="button" className="cta cta--collect splash-cta" onClick={onStart} autoFocus>
          {collected > 0 ? t("splash.continue", { n: collected, total }) : t("splash.start")}
        </button>
      </div>
    </div>
  );
}

export type Celebration = {
  spot: Spot;
  thumbnailUrl: string | null;
  points: number;
  kind: "view" | "collect" | "photo";
  badge?: RouteBadge;
  /** Stories unlocked by this action. */
  stories?: Story[];
  /** The photo the player just took, so they can keep it on their device. */
  photo?: File;
};

export function CelebrationOverlay({
  celebration,
  onClose,
  onReadStory
}: {
  celebration: Celebration;
  onClose: () => void;
  onReadStory: (story: Story) => void;
}) {
  const { t } = useI18n();
  const stories = celebration.stories ?? [];
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => (event.key === "Escape" || event.key === "Enter") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-label={t("celebrate.collected")} onClick={onClose}>
      <div className="celebrate-burst" aria-hidden="true" />
      <div className="celebrate-card" onClick={(event) => event.stopPropagation()}>
        <div className="celebrate-art">
          <ArtCard spot={celebration.spot} thumbnailUrl={celebration.thumbnailUrl} />
          <span className="celebrate-stamp" aria-hidden="true">
            {celebration.kind === "photo" ? "写" : celebration.kind === "view" ? "観" : "収"}
          </span>
        </div>
        <p className="celebrate-kicker">
          {celebration.kind === "photo" ? t("celebrate.photo") : celebration.kind === "view" ? t("celebrate.viewed") : t("celebrate.collected")}
        </p>
        <h2>{celebration.spot.title}</h2>
        <p className="celebrate-points">+{celebration.points} pt</p>
        {celebration.kind === "view" ? <p className="celebrate-next">{t("celebrate.viewedNext")}</p> : null}
        {celebration.badge ? (
          <div className="celebrate-badge">
            <span className="badge-emblem is-small" aria-hidden="true">
              <span>{celebration.badge.title.slice(0, 2)}</span>
            </span>
            <span>
              {t("celebrate.badge")} <strong>{celebration.badge.title}</strong>
            </span>
          </div>
        ) : null}
        {stories.length > 0 ? (
          <div className="celebrate-stories">
            <p className="celebrate-stories-label">{t("celebrate.stories", { n: stories.length })}</p>
            {stories.map((story) => (
              <button key={story.id} type="button" className="celebrate-story" onClick={() => onReadStory(story)}>
                <span className="celebrate-story-seal" aria-hidden="true">
                  {story.category === "spot" ? "景" : story.category === "route" ? "路" : "廣"}
                </span>
                <span>{story.title}</span>
              </button>
            ))}
          </div>
        ) : null}
        {celebration.photo ? (
          <button
            type="button"
            className="pill-btn celebrate-save-photo"
            onClick={() => celebration.photo && void savePhotoToDevice(celebration.photo, `ukiyo-dochu-${celebration.spot.number}`)}
          >
            {t("celebrate.savePhoto")}
          </button>
        ) : null}
        <div className="celebrate-actions">
          {stories.length > 0 ? (
            <button type="button" className="cta cta--collect" onClick={() => onReadStory(stories[0])}>
              {t("celebrate.read")}
            </button>
          ) : null}
          <button type="button" className={stories.length > 0 ? "pill-btn celebrate-skip" : "cta cta--collect"} onClick={onClose}>
            {stories.length > 0 ? t("celebrate.later") : t("celebrate.continue")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Longer messages stay up longer: about 12 characters a second, 3.2–9 s. */
function toastDuration(message: string) {
  return Math.min(9000, Math.max(3200, message.length * 80));
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, toastDuration(message));
    return () => window.clearTimeout(timer);
  }, [message, onDone]);

  return (
    <div
      className="toast"
      role="status"
      aria-live="polite"
      onClick={onDone}
      style={{ "--toast-ms": `${toastDuration(message)}ms` } as React.CSSProperties}
    >
      {message}
    </div>
  );
}
