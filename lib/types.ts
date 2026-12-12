export type ConfidenceLevel = "exact" | "estimated" | "multi_candidate";

export type FranchiseStatus = "prototype" | "planned";

export type Spot = {
  id: string;
  number: string;
  title: string;
  titleJa: string;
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
  collected: boolean;
  photographed: boolean;
  lastDistanceM?: number;
};

export type ProgressState = Record<string, Record<string, ProgressEntry>>;

export type ArtworkRegistryRecord = {
  provider: string;
  officialPageUrl: string;
  thumbnailUrl: string | null;
  licenseStatus: string;
  matchStatus: "verified" | "search-entry";
  note: string;
};
