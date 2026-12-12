import type { Brand, Franchise, Series } from "@/lib/types";
import { edoRouteBadges, edoSpots } from "@/lib/series/edo-hundred-views";
import { edoStories } from "@/lib/series/edo-stories";

export const brand: Brand = {
  zh: "浮世道中",
  ja: "浮世道中",
  en: "Ukiyo Dochu",
  description: "以浮世繪、地景踏查與現場攝影交會的探索收藏平台。"
};

export const franchises: Franchise[] = [
  {
    id: "edo-hiroshige",
    title: "名所江戶百景",
    subtitle: "首發系列，從現代東京回望廣重晚年的江戶風景。",
    artist: "歌川廣重",
    period: "1856-1858",
    plannedCount: 119,
    status: "prototype"
  },
  {
    id: "tokaido-hiroshige",
    title: "東海道五十三次",
    subtitle: "後續擴充系列，適合長程宿場與路線制玩法。",
    artist: "歌川廣重",
    period: "1833-1834",
    plannedCount: 55,
    status: "planned"
  },
  {
    id: "fugaku-hokusai",
    title: "富嶽三十六景",
    subtitle: "後續擴充系列，適合遠望富士與構圖比對玩法。",
    artist: "葛飾北齋",
    period: "1830-1832",
    plannedCount: 46,
    status: "planned"
  }
];

export const seriesCollection: Series[] = [
  {
    id: "edo-hiroshige",
    title: "名所江戶百景",
    subtitle: "歌川廣重晚年的代表作，春夏秋冬四季共 118 景，加上二代廣重補作的一景，全 119 景。",
    artist: "歌川廣重",
    period: "1856-1858",
    sourceCount: 119,
    plannedCount: 119,
    routeBadges: edoRouteBadges,
    spots: edoSpots,
    stories: edoStories
  }
];
