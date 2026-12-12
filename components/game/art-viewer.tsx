"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { Spot } from "@/lib/types";
import { POINTS_VIEW } from "@/lib/game";
import { useI18n } from "@/lib/i18n/context";
import { IconClose } from "@/components/game/icons";

/**
 * The 観 stage: a guided look at the print that needs no visit.
 * The Hundred Views push something large into the foreground and shrink the distance,
 * so the guide walks the eye from near to far.
 */
export function ArtViewer({
  spot,
  imageUrl,
  viewed,
  onComplete,
  onClose
}: {
  spot: Spot;
  imageUrl: string | null;
  viewed: boolean;
  onComplete: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const steps = [
    { label: t("view.introLabel"), text: spot.summary },
    { label: t("view.foreLabel"), text: t("view.fore") },
    { label: t("view.middleLabel"), text: t("view.middle") },
    { label: t("view.farLabel"), text: t("view.far") }
  ];
  const last = step === steps.length - 1;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setStep((value) => Math.min(steps.length - 1, value + 1));
      if (event.key === "ArrowLeft") setStep((value) => Math.max(0, value - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, steps.length]);

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={t("view.label")}>
      <div className="viewer-top">
        <span className="viewer-kicker">
          {t("view.label")} · {t("stories.viewLabel", { number: Number(spot.number), title: spot.title })}
        </span>
        <button type="button" className="icon-btn icon-btn--plain viewer-close" onClick={onClose} aria-label={t("common.close")}>
          <IconClose />
        </button>
      </div>

      <div className="viewer-art">
        {imageUrl ? <img src={imageUrl} alt={spot.title} draggable={false} /> : <span className="viewer-noart">{spot.titleJa}</span>}
      </div>

      <div className="viewer-card">
        <div className="viewer-steps" aria-hidden="true">
          {steps.map((item, index) => (
            <button key={item.label} type="button" tabIndex={-1} className={clsx("viewer-dot", index === step && "is-on", index < step && "is-past")} onClick={() => setStep(index)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="viewer-text" aria-live="polite">
          {steps[step].text}
        </p>
        {step === 0 ? <p className="viewer-caption">{spot.titleJa}</p> : null}
        <div className="viewer-actions">
          {step > 0 ? (
            <button type="button" className="pill-btn" onClick={() => setStep(step - 1)}>
              {t("view.back")}
            </button>
          ) : null}
          {last ? (
            <button type="button" className="cta cta--collect" onClick={viewed ? onClose : onComplete}>
              {viewed ? t("common.close") : t("view.done")} {viewed ? null : <small>+{POINTS_VIEW}</small>}
            </button>
          ) : (
            <button type="button" className="cta cta--go" onClick={() => setStep(step + 1)}>
              {t("view.next")} <small>{step + 1}/{steps.length}</small>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
