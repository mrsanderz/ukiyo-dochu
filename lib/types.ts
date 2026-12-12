export type ConfidenceLevel = "exact" | "estimated" | "multi_candidate";

export type FranchiseStatus = "prototype" | "planned";

export type Season = "spring" | "summer" | "autumn" | "winter";

export type Spot = {
  id: string;
  number: string;
  title: string;
  titleJa: string;
  titleEn?: string;
  season?: Season;
  modernPlace: string;
  ward: string;
  lat: number;
  lng: number;
  radiusM: number;
  confidence: ConfidenceLevel;
  route: string;
  tags: string[];
  summary: string;
  locationNote: string;
  observationTip: string;
  artworkLabel: string;
  museumLabel: string;
  sourceUrl: string;
  modernPrompt: string;
  artworkQuery?: string;
};

export type RouteBadge = {
  id: string;
  title: string;
  route: string;
  description: string;
  requiredSpotIds: string[];
};

export type Series = {
  id: string;
  title: string;
  subtitle: string;
  artist: string;
  period: string;
  sourceCount: number;
  plannedCount: number;
  spots: Spot[];
  routeBadges: RouteBadge[];
  stories?: Story[];
};

export type Franchise = {
  id: string;
  title: string;
  subtitle: string;
  artist: string;
  period: string;
  plannedCount: number;
  status: FranchiseStatus;
};

export type Brand = {
  zh: string;
  ja: string;
  en: string;
  description: string;
};

export type ProgressEntry = {
  /** Looked through the print's viewing guide. Needs no visit. */
  viewed?: boolean;
  collected: boolean;
  photographed: boolean;
  lastDistanceM?: number;
};

export type ProgressState = Record<string, Record<string, ProgressEntry>>;

export type ArtworkRegistryRecord = {
  provider: string;
  officialPageUrl: string;
  thumbnailUrl: string | null;
  /** Larger image for detail views; falls back to thumbnailUrl. */
  imageUrl?: string | null;
  licenseStatus: string;
  matchStatus: "verified" | "search-entry";
  note: string;
};

/** The three stages of a spot: 観 view the print anywhere, 収 collect it on site, 写 photograph today's scene. */
export type SpotTier = "view" | "collect" | "photo";

export type StoryUnlock =
  | { kind: "spot"; spotId: string; tier?: SpotTier }
  | { kind: "badge"; badgeId: string }
  | { kind: "progress"; count: number };

export type StoryCategory = "spot" | "route" | "artist";

export type Story = {
  id: string;
  category: StoryCategory;
  title: string;
  body: string[];
  unlock: StoryUnlock;
  /** Spot whose print illustrates the story. */
  imageSpotId?: string;
  /** Not written yet: shown as a slot, never unlocked. */
  pending?: boolean;
  /** Where translations live when this story is a part of another: paragraphs [from, to) of that story. */
  source?: { id: string; from: number; to?: number };
};
