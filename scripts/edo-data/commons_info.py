"""Fetch Wikimedia Commons image info (thumb URL, license, source) for every view."""
import json
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

views_path, out_path = sys.argv[1], sys.argv[2]
views = json.load(open(views_path, encoding="utf-8"))
UA = {"User-Agent": "ukiyo-dochu-dev/0.1 (data preparation script)"}


def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    # Python's bundled CA store is stale on this machine; curl uses the system store.
    raw = subprocess.run(["curl", "-s", "-A", UA["User-Agent"], url], capture_output=True, check=True).stdout
    return json.loads(raw)


info = {}
titles = ["File:" + v["image"] for v in views]
for i in range(0, len(titles), 40):
    batch = titles[i : i + 40]
    data = api(
        {
            "action": "query",
            "titles": "|".join(batch),
            "prop": "imageinfo",
            "iiprop": "url|extmetadata|size",
            "iiurlwidth": "720",
            "format": "json",
            "formatversion": "2",
        }
    )
    normalized = {n["to"]: n["from"] for n in data["query"].get("normalized", [])}
    for page in data["query"]["pages"]:
        original = normalized.get(page["title"], page["title"])
        ii = (page.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        credit = re.sub(r"<[^>]+>", " ", meta.get("Credit", {}).get("value", ""))
        info[original[5:]] = {
            "thumb": ii.get("thumburl"),
            "full": ii.get("url"),
            "page": ii.get("descriptionurl"),
            "width": ii.get("width"),
            "height": ii.get("height"),
            "license": meta.get("LicenseShortName", {}).get("value"),
            "credit": " ".join(credit.split())[:200],
            "missing": "missing" in page,
        }
    time.sleep(1)

json.dump(info, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
licenses = {}
for value in info.values():
    licenses[value["license"]] = licenses.get(value["license"], 0) + 1
print("files:", len(info), "licenses:", licenses)
print("missing:", [k for k, v in info.items() if v["missing"] or not v["thumb"]])
