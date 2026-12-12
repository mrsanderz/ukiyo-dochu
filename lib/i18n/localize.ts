import type { Franchise, Series } from "@/lib/types";
import type { Locale } from "@/lib/i18n/locales";
import type { Translate } from "@/lib/i18n/context";
import type { ContentPack } from "@/lib/i18n/content/types";
import { enContent } from "@/lib/i18n/content/en";
import { jaContent } from "@/lib/i18n/content/ja";

const PACKS: Partial<Record<Locale, ContentPack>> = { en: enContent, ja: jaContent };

/** The series with its text in `locale`. The Traditional Chinese original is used wherever a translation is missing. */
export function localizeSeries(series: Series, locale: Locale, t: Translate): Series {
  const pack = PACKS[locale];
  if (!pack) return series;

  const routeByName = new Map(series.routeBadges.map((badge) => [badge.route, pack.routes[badge.id]?.route ?? badge.route]));

  return {
    ...series,
    title: pack.series.title,
    subtitle: pack.series.subtitle,
    artist: pack.series.artist,
    routeBadges: series.routeBadges.map((badge) => {
      const text = pack.routes[badge.id];
      return text ? { ...badge, title: text.title, route: text.route, description: text.description } : badge;
    }),
    spots: series.spots.map((spot) => {
      const [place, summary, tip] = pack.spots[Number(spot.number)] ?? [spot.modernPlace, spot.summary, spot.observationTip];
      return {
        ...spot,
        title: (locale === "ja" ? spot.titleJa : spot.titleEn) || spot.title,
        modernPlace: place,
        ward: pack.wards[spot.ward] ?? spot.ward,
        route: routeByName.get(spot.route) ?? spot.route,
        summary,
        observationTip: tip,
        modernPrompt: t("quest.photoPrompt", { place }),
        locationNote: t(spot.confidence === "exact" ? "location.exact" : "location.estimated")
      };
    }),
    stories: series.stories?.map((story) => {
      const text = pack.stories[story.source?.id ?? story.id];
      if (!text) return story;
      const body = story.source ? text.slice(1).slice(story.source.from, story.source.to) : text.slice(1);
      return body.length > 0 ? { ...story, title: text[0], body } : story;
    })
  };
}

export function localizeFranchises(franchises: Franchise[], locale: Locale): Franchise[] {
  const pack = PACKS[locale];
  if (!pack) return franchises;
  return franchises.map((item) => {
    const text = item.id === "edo-hiroshige" ? pack.series : pack.franchises[item.id];
    return text ? { ...item, title: text.title, subtitle: text.subtitle, artist: text.artist } : item;
  });
}
