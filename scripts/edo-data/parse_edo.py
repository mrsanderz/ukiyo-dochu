"""Parse the en.wikipedia 'One Hundred Famous Views of Edo' table into JSON."""
import json
import re
import sys

src, out = sys.argv[1], sys.argv[2]
text = json.load(open(src, encoding="utf-8"))["parse"]["wikitext"]
table = text[text.find("{|"):]
table = table[: table.find("\n|}")]
rows = table.split("\n|-")

SEASON = {"9FD7AA": "spring", "AFEEEE": "summer", "F4C430": "autumn", "DCDCDC": "winter"}


def strip_links(value: str) -> str:
    value = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", value)
    value = re.sub(r"''+", "", value)
    value = re.sub(r"<ref[^>]*>.*?</ref>|<ref[^/]*/>", "", value, flags=re.S)
    value = re.sub(r"\{\{center\|(.*?)\}\}", r"\1", value)
    return value.strip()


def dms(parts):
    nums = []
    for p in parts:
        if p in ("N", "S", "E", "W"):
            nums.append(p)
            break
        nums.append(float(p))
    hemi = nums[-1]
    vals = nums[:-1] + [0, 0]
    deg = vals[0] + vals[1] / 60 + vals[2] / 3600
    return -deg if hemi in ("S", "W") else deg


result = []
colors = set()
for row in rows:
    head = re.search(r'!style="background:#([0-9A-Fa-f]{6});"\|\s*(\d+)', row)
    if not head:
        continue
    color, number = head.group(1).upper(), int(head.group(2))
    colors.add(color)
    cells = [c for c in re.split(r"\n\|", row)[1:]]
    title = cells[0] if cells else ""
    nihongo = re.search(r"\{\{nihongo\|([^|]*)\|([^|}]*)(?:\|([^|}]*))?", title)
    en_title = strip_links(nihongo.group(1)) if nihongo else strip_links(title)
    ja_title = nihongo.group(2).strip() if nihongo else ""
    romaji = (nihongo.group(3) or "").strip() if nihongo else ""
    depicted = strip_links(cells[1]) if len(cells) > 1 else ""
    remarks = strip_links(cells[2]) if len(cells) > 2 else ""
    loc_cell = cells[4] if len(cells) > 4 else ""
    place = re.search(r"\{\{sort\|[^|]*\|(.*?)\}\}", loc_cell)
    place_text = strip_links(place.group(1)) if place else ""
    coord = re.search(r"\{\{coord\|([^}]*)\}\}", loc_cell)
    lat = lng = None
    if coord:
        parts = [p.strip() for p in coord.group(1).split("|")]
        idx_n = next(i for i, p in enumerate(parts) if p in ("N", "S"))
        lat = dms(parts[: idx_n + 1])
        rest = parts[idx_n + 1 :]
        idx_e = next(i for i, p in enumerate(rest) if p in ("E", "W"))
        lng = dms(rest[: idx_e + 1])
    image = re.search(r"\[\[File:([^|\]]+)", row)
    result.append(
        {
            "number": number,
            "season": SEASON.get(color, color),
            "en": en_title,
            "ja": ja_title,
            "romaji": romaji,
            "depicted": depicted,
            "remarks": remarks,
            "place": place_text,
            "lat": round(lat, 5) if lat is not None else None,
            "lng": round(lng, 5) if lng is not None else None,
            "image": image.group(1).strip() if image else None,
        }
    )

json.dump(result, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(result), "rows; colors:", colors)
print("missing coords:", [r["number"] for r in result if r["lat"] is None])
print("missing image:", [r["number"] for r in result if not r["image"]])
print("missing ja:", [r["number"] for r in result if not r["ja"]])
