# 名所江戶百景 資料產生流程

`lib/series/edo-hundred-views.ts` 與 `supabase/seed-edo-spots.sql` 由這裡的腳本產生。

| 檔案 | 用途 |
|---|---|
| `parse_edo.py` | 解析英文維基百科〈One Hundred Famous Views of Edo〉列表：編號、日文標題、描繪地點、座標、Commons 圖檔名 |
| `commons_info.py` | 向 Wikimedia Commons 查詢每張圖的網址與授權（全部為公有領域） |
| `zh_content.tsv` | 遊戲用的繁中文案（手寫）：`編號 標題 現地 行政區 確度(e/s) 畫面說明 現地提示` |
| `gen_edo.py` | 合併以上資料，輸出 TypeScript 資料檔與 Supabase 種子 SQL；路線與徽章也在這裡定義 |

## 重新產生

```powershell
$tmp = "$env:TEMP\edo-data"; New-Item -ItemType Directory -Force $tmp | Out-Null
curl.exe -s -A "ukiyo-dochu-dev/0.1" "https://en.wikipedia.org/w/api.php?action=parse&page=One_Hundred_Famous_Views_of_Edo&prop=wikitext&format=json&formatversion=2" -o "$tmp\en.json"
python scripts/edo-data/parse_edo.py "$tmp\en.json" "$tmp\views.json"
python scripts/edo-data/commons_info.py "$tmp\views.json" "$tmp\commons.json"
python scripts/edo-data/gen_edo.py "$tmp\views.json" "$tmp\commons.json" scripts/edo-data/zh_content.tsv lib/series/edo-hundred-views.ts supabase/seed-edo-spots.sql
```

只改文案時，直接編輯 `zh_content.tsv` 再跑最後一行即可。
