"""Generate lib/series/edo-hundred-views.ts from Wikipedia + Commons data and authored zh copy."""
import json
import sys
import urllib.parse

views_path, commons_path, zh_path, out_path, sql_path = sys.argv[1:6]
views = {v["number"]: v for v in json.load(open(views_path, encoding="utf-8"))}
commons = json.load(open(commons_path, encoding="utf-8"))

zh = {}
for line in open(zh_path, encoding="utf-8"):
    if not line.strip():
        continue
    n, title, place, ward, conf, summary, tip = line.rstrip("\n").split("\t")
    zh[int(n)] = dict(title=title, place=place, ward=ward, conf=conf, summary=summary, tip=tip)

assert sorted(zh) == list(range(1, 120)), "zh content must cover 1..119"

ROUTES = {
    "江戶商都線": [1, 6, 7, 8, 9, 10, 43, 44, 45, 46, 73, 74, 75, 76, 114],
    "隅田川水岸線": [4, 5, 34, 35, 36, 37, 39, 56, 57, 58, 59, 60, 61, 62, 63, 92, 98, 103, 104, 105],
    "上野淺草線": [11, 12, 13, 38, 89, 90, 99, 100, 101, 102, 117],
    "城南高台線": [2, 3, 21, 22, 23, 24, 25, 26, 28, 51, 52, 53, 54, 77, 78, 79, 80, 81, 82, 83, 84, 85, 111, 112, 113, 119],
    "王子日暮里線": [14, 15, 16, 17, 18, 19, 20, 49, 88, 118],
    "深川本所線": [29, 30, 31, 32, 33, 55, 65, 66, 67, 68, 69, 70, 91, 97, 106, 107],
    "山手西郊線": [40, 41, 42, 47, 48, 50, 86, 87, 115, 116],
    "江戶近郊線": [27, 64, 71, 72, 93, 94, 95, 96, 108, 109, 110],
}
route_of = {}
for route, numbers in ROUTES.items():
    for n in numbers:
        assert n not in route_of, f"view {n} in two routes"
        route_of[n] = route
missing = [n for n in range(1, 120) if n not in route_of]
assert not missing, f"views without route: {missing}"

BADGES = [
    ("merchant-core", "江戶商都章", "江戶商都線", "日本橋、神田、京橋——江戶商業與物流的心臟。"),
    ("sumida-waterfront", "隅田川水岸章", "隅田川水岸線", "沿著隅田川的橋與渡口，回到江戶水都。"),
    ("ueno-asakusa", "上野淺草章", "上野淺草線", "寬永寺、淺草寺與吉原，江戶最熱鬧的北側門前町。"),
    ("southern-heights", "城南高台章", "城南高台線", "愛宕、赤坂、芝、高輪到目黑，坂道與海景交織的城南。"),
    ("oji-nippori", "王子日暮里章", "王子日暮里線", "飛鳥山、王子稻荷與日暮里，江戶人的郊遊勝地。"),
    ("fukagawa-honjo", "深川本所章", "深川本所線", "隅田川東岸的水路、梅園與神社。"),
    ("western-uplands", "山手西郊章", "山手西郊線", "神田川上游、市谷、新宿到井之頭的西側台地。"),
    ("outer-edo", "江戶近郊章", "江戶近郊線", "走出江戶：蒲田、堀切、羽田到下總國的遠足路線。"),
]

SEASON_ZH = {"spring": "春", "summer": "夏", "autumn": "秋", "winter": "冬"}
SPECIAL_COORDS = {64: (35.7471, 139.8260)}  # Horikiri Iris Garden; not given in the source table
OUTER = {20, 27, 71, 72, 87, 93, 94, 95, 96, 109, 110}


def season_of(n):
    if n <= 42:
        return "spring"
    if n <= 72:
        return "summer"
    if n <= 98:
        return "autumn"
    return "winter"


def strip_query(url):
    return url.split("?")[0]


def thumb(full_url, width):
    clean = strip_query(full_url)
    prefix = "https://upload.wikimedia.org/wikipedia/commons/"
    rest = clean[len(prefix):]
    filename = rest.rsplit("/", 1)[1]
    return f"{prefix}thumb/{rest}/{width}px-{filename}"


def ts(value):
    return json.dumps(value, ensure_ascii=False)


spots, registry, sql_rows = [], [], []


def sq(value):
    return "'" + str(value).replace("'", "''") + "'"

for n in range(1, 120):
    v, z = views[n], zh[n]
    info = commons[v["image"]]
    lat, lng = (v["lat"], v["lng"]) if v["lat"] is not None else SPECIAL_COORDS[n]
    sid = f"edo-v{n:03d}"
    season = season_of(n)
    radius = 200 if n in OUTER else (100 if z["conf"] == "e" else 150)
    spots.append(
        f"""  {{
    id: {ts(sid)},
    number: {ts(f"{n:02d}" if n < 100 else str(n))},
    title: {ts(z["title"])},
    titleJa: {ts(v["ja"])},
    titleEn: {ts(v["en"])},
    season: {ts(season)},
    modernPlace: {ts(z["place"])},
    ward: {ts(z["ward"])},
    lat: {lat},
    lng: {lng},
    radiusM: {radius},
    confidence: {ts("exact" if z["conf"] == "e" else "estimated")},
    route: {ts(route_of[n])},
    tags: {ts([SEASON_ZH[season]])},
    summary: {ts(z["summary"])},
    locationNote: {ts("座標取自維基百科《名所江戶百景》列表" + ("，以現存地標為準。" if z["conf"] == "e" else "，為推定位置，現地以周邊一帶為準。"))},
    observationTip: {ts(z["tip"])},
    artworkLabel: {ts(v["en"])},
    museumLabel: "Brooklyn Museum 等館藏（Wikimedia Commons，公有領域）",
    sourceUrl: "https://en.wikipedia.org/wiki/One_Hundred_Famous_Views_of_Edo",
    modernPrompt: {ts(f"站在{z['place']}，找出和畫中相同的構圖，拍下今天的風景。")}
  }}"""
    )
    sql_rows.append(
        "(" + ", ".join([
            sq(sid), sq("edo-hiroshige"), sq(f"{n:02d}" if n < 100 else str(n)), sq(z["title"]), sq(v["ja"]),
            sq(z["place"]), sq(z["ward"]), str(lat), str(lng), str(radius),
            sq("exact" if z["conf"] == "e" else "estimated"), sq(route_of[n]),
            "array[" + sq(SEASON_ZH[season]) + "]", sq(z["summary"]), sq("見 app 內說明"), sq(z["tip"]),
            sq(v["en"]), sq("Wikimedia Commons（公有領域）"), sq(info["page"]),
            sq(f"站在{z['place']}，找出和畫中相同的構圖，拍下今天的風景。"),
        ]) + ")"
    )
    full = strip_query(info["full"])
    registry.append(
        f"""  {ts(sid)}: {{
    provider: "Wikimedia Commons",
    officialPageUrl: {ts(info["page"])},
    thumbnailUrl: {ts(thumb(full, 330))},
    imageUrl: {ts(thumb(full, 500))},
    licenseStatus: "Public domain",
    matchStatus: "verified",
    note: {ts(info["credit"] or "Wikimedia Commons")}
  }}"""
    )

badges = []
for bid, title, route, desc in BADGES:
    ids = [f"edo-v{n:03d}" for n in ROUTES[route]]
    badges.append(
        f"""  {{
    id: {ts(bid)},
    title: {ts(title)},
    route: {ts(route)},
    description: {ts(desc)},
    requiredSpotIds: {ts(ids)}
  }}"""
    )

SEP = ",\n"
spots_ts, badges_ts, registry_ts = SEP.join(spots), SEP.join(badges), SEP.join(registry)
out = f"""// Generated by a data script from:
//  - en.wikipedia.org "One Hundred Famous Views of Edo" (titles, depicted places, coordinates)
//  - Wikimedia Commons (public-domain print scans, mostly Brooklyn Museum)
// Chinese copy was written for this game. Edit freely; regenerate only if the sources change.
import type {{ ArtworkRegistryRecord, RouteBadge, Spot }} from "@/lib/types";

export const edoSpots: Spot[] = [
{spots_ts}
];

export const edoRouteBadges: RouteBadge[] = [
{badges_ts}
];

export const edoArtworks: Record<string, ArtworkRegistryRecord> = {{
{registry_ts}
}};
"""
open(out_path, "w", encoding="utf-8", newline="\n").write(out)
sql = """-- Generated seed: franchise, series and all 119 spots of 名所江戶百景.
-- Run after schema.sql so collections / photo_submissions foreign keys resolve.
insert into public.franchises (id, title, subtitle, artist, period, planned_count, status) values
  ('edo-hiroshige', '名所江戶百景', '歌川廣重晚年代表作', '歌川廣重', '1856-1858', 119, 'prototype')
on conflict (id) do update set planned_count = excluded.planned_count;

insert into public.series (id, franchise_id, title, subtitle, artist, period, source_count, planned_count) values
  ('edo-hiroshige', 'edo-hiroshige', '名所江戶百景', '全 119 景', '歌川廣重', '1856-1858', 119, 119)
on conflict (id) do update set planned_count = excluded.planned_count;

insert into public.spots (id, series_id, number, title, title_ja, modern_place, ward, lat, lng, radius_m,
  confidence, route, tags, summary, location_note, observation_tip, artwork_label, museum_label, source_url, modern_prompt) values
""" + ",\n".join("  " + row for row in sql_rows) + """
on conflict (id) do update set
  number = excluded.number, title = excluded.title, title_ja = excluded.title_ja,
  modern_place = excluded.modern_place, ward = excluded.ward, lat = excluded.lat, lng = excluded.lng,
  radius_m = excluded.radius_m, confidence = excluded.confidence, route = excluded.route, tags = excluded.tags,
  summary = excluded.summary, observation_tip = excluded.observation_tip, artwork_label = excluded.artwork_label,
  museum_label = excluded.museum_label, source_url = excluded.source_url, modern_prompt = excluded.modern_prompt;
"""
open(sql_path, "w", encoding="utf-8", newline="\n").write(sql)
print("wrote", out_path, len(spots), "spots", len(badges), "badges")
