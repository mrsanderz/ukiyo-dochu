import { IconBook, IconGear, IconMedal } from "@/components/game/icons";

export type PanelId = "book" | "badges" | "settings";

export function TopHud({
  seriesTitle,
  collected,
  total,
  score,
  badgesDone,
  onOpen
}: {
  seriesTitle: string;
  collected: number;
  total: number;
  score: number;
  badgesDone: number;
  onOpen: (panel: PanelId) => void;
}) {
  const ratio = total === 0 ? 0 : collected / total;
  const circumference = 2 * Math.PI * 16;

  return (
    <header className="top-hud">
      <div className="hud-progress" aria-label={`${seriesTitle}：已收集 ${collected} / ${total}，${score} 分`}>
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

      <nav className="hud-actions" aria-label="選單">
        <button type="button" className="icon-btn" onClick={() => onOpen("book")} aria-label="收藏冊">
          <IconBook />
          <span className="icon-btn-label">收藏冊</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => onOpen("badges")} aria-label="路線徽章">
          <IconMedal />
          {badgesDone > 0 ? <span className="icon-btn-badge">{badgesDone}</span> : null}
          <span className="icon-btn-label">徽章</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => onOpen("settings")} aria-label="設定">
          <IconGear />
          <span className="icon-btn-label">設定</span>
        </button>
      </nav>
    </header>
  );
}
