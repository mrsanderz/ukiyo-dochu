import type { ArtworkRegistryRecord } from "@/lib/types";
import { edoArtworks } from "@/lib/series/edo-hundred-views";

export const artworkRegistryBySpotId: Record<string, ArtworkRegistryRecord> = {
  ...edoArtworks
};
