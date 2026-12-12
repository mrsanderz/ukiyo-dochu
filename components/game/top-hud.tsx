"use client";

import { IconBook, IconGear, IconScroll } from "@/components/game/icons";
import { useI18n } from "@/lib/i18n/context";

export type PanelId = "book" | "stories" | "settings";

export function TopHud({
  seriesTitle,
  collected,
  total,
  score,
  unreadStories,
  onOpen
}: {
  seriesTitle: string;
  collected: number;
  total: number;
  score: number;
  unreadStories: number;
  onOpen: (panel: PanelId) => void;
}) {
  const { t } = useI18n();
  const ratio = total === 0 ? 0 : collected / total;
  const circumference = 2 * Math.PI * 16;

  return (
    <header className="top-hud">
      <div className="hud-progress" aria-label={t("hud.progress", { series: seriesTitle, n: collected, total, score })}>
        <div className="hud-seal" aria-hidden="true">
          浮世
          <br />
          道中
        </div>
        <div className="hud-ring" aria-hidden="true">
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="16" className="hud-ring-track" />
            <circle
              cx="20"
              cy="20"
              r="16"
              className="hud-ring-fill"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - ratio)}
            />
          </svg>
          <span>{collected}</span>
        </div>
        <div className="hud-text">
          <span className="hud-series">{seriesTitle}</span>
          <strong className="hud-count">
            {collected}
            <small> / {total}</small>
            <span className="hud-score">{score.toLocaleString()} pt</span>
          </strong>
        </div>
      </div>

      <nav className="hud-actions" aria-label={t("hud.menu")}>
        <button type="button" className="icon-btn" onClick={() => onOpen("book")} aria-label={t("hud.book")}>
          <IconBook />
          <span className="icon-btn-label">{t("hud.book")}</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => onOpen("stories")} aria-label={unreadStories > 0 ? t("hud.storiesUnread", { n: unreadStories }) : t("hud.stories")}>
          <IconScroll />
          {unreadStories > 0 ? <span className="icon-btn-badge">{unreadStories}</span> : null}
          <span className="icon-btn-label">{t("hud.stories")}</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => onOpen("settings")} aria-label={t("hud.settings")}>
          <IconGear />
          <span className="icon-btn-label">{t("hud.settings")}</span>
        </button>
      </nav>
    </header>
  );
}
