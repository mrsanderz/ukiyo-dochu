# 浮世道中

`浮世道中` 是一個以浮世繪地景為核心的實地探索收藏產品。這版已從靜態原型升級成 `Next.js + TypeScript` 專案骨架，首發系列是歌川廣重《名所江戶百景》。

## 目前已做

- 母品牌 `浮世道中` 與可擴充系列架構
- `名所江戶百景` 首發 24 景資料
- `MapLibre + OpenFreeMap` 免費向量底圖（浮世繪配色，樣式在 `components/game/map-style.ts`）
- 官方館藏對照表（The Met Open Access 直連 / 官方搜尋入口）
- 圖版卡、現地攝影任務卡
- 路線徽章系統
- `Supabase` schema、Auth、collections、photo uploads 骨架
- The Met Open Access API 圖版來源接入
- 無 Supabase env 時，自動退回 `localStorage`

## 後續可直接擴充

- 廣重《東海道五十三次》
- 北齋《富嶽三十六景》
- 自架 PMTiles 底圖（OpenFreeMap 若停止服務時的備案）
- Supabase Auth / Storage / Database
- 現地照片上傳與 moderation

## 安裝

```powershell
npm install
npm run dev
```

開發網址：

`http://localhost:3000`

## 環境變數

將 `.env.example` 複製為 `.env.local`，填入：

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

登入方式目前用 `magic link` email OTP。

## 資料位置

- `lib/data.ts`：品牌、系列、景點、徽章資料
- `lib/types.ts`：資料型別
- `supabase/schema.sql`：資料表定義
- `lib/supabase.ts`：Supabase client
- `components/explorer-app.tsx`：主介面、Leaflet 地圖、館藏表、Supabase 互動

## Open Access 圖像

目前圖版來源策略：

- 優先用 **The Met Open Access API**
- 成功時顯示官方公開圖、來源頁與 `CC0 / Open Access` 標示
- 找不到單一作品頁時，保留 **The Met 官方館藏搜尋頁** 當作對照表入口
- 這能先保證 24 景都有官方來源路徑，再逐步人工校對到單一館藏頁

The Met 官方 Open Access：
https://www.metmuseum.org/hubs/open-access

## 備註

目前浮世繪圖版與現地照片先用策展式卡面呈現，重點是先把內容與產品層級定清楚。下一步若要上真圖，建議只接明確 `public domain / open access` 的館藏來源。
