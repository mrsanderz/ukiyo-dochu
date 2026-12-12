/** A translation of the series content. Anything missing falls back to the Traditional Chinese original. */
export type ContentPack = {
  series: { title: string; subtitle: string; artist: string };
  /** Upcoming series shown in Settings, keyed by franchise id. */
  franchises: Record<string, { title: string; subtitle: string; artist: string }>;
  /** Keyed by the original ward name, e.g. "中央區". */
  wards: Record<string, string>;
  /** Keyed by route badge id. */
  routes: Record<string, { title: string; route: string; description: string }>;
  /** Keyed by print number: [modern place, summary, observation tip]. */
  spots: Record<number, [place: string, summary: string, tip: string]>;
  /** Keyed by story id: [title, ...paragraphs]. */
  stories: Record<string, [title: string, ...body: string[]]>;
};
