# 浮世道中 Ukiyo Dochu

[English](README.md) · **繁體中文** · [日本語](README.ja.md)

**▶ 立即遊玩：[ukiyo-dochu.vercel.app](https://ukiyo-dochu.vercel.app)**

以浮世繪地景為主題的實地探索收藏遊戲。帶著歌川廣重《名所江戶百景》（1856–59）走到畫中的真實地點，收集每一幅圖、拍下今日的同一處風景，並解鎖關於地點、作品與畫師的歷史小故事。

- **119 景**：每景附公有領域圖版、現今位置與觀景提示
- **每景三階段**：「觀」在哪裡都能跟著導覽欣賞畫作、「收」到現場收集、「寫」拍下今天的風景；每個階段解鎖該景的一則故事（第三則分批撰寫中）
- **目前 266 則故事**：每景兩則，加上第 1～10 景的第三則、路線徽章 8 則、收集進度里程碑 10 則
- **8 枚路線徽章**，串起東京各地的景點
- **繁中、英文、日文三語**：自動偵測瀏覽器語言，遊戲中也可切換
- 手機優先的遊戲介面，免費向量底圖（MapLibre + OpenFreeMap）並改成浮世繪配色
- 不需要帳號：進度存在瀏覽器裡，用**存檔碼**就能搬到另一台裝置；照片只留在玩家手機上
- 自行架設時可選擇接上 Supabase，提供 Google 登入與雲端同步

## 快速開始

```bash
npm install
npm run dev
```

開啟 http://localhost:3000，不需要任何帳號或 API key。

### 選用：Supabase

把 `.env.example` 複製成 `.env.local`，填入：

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

再到 Supabase 的 SQL Editor 依序執行 `supabase/schema.sql` 和 `supabase/seed-edo-spots.sql`。玩家用 Google 登入：在 Authentication → Sign In / Providers 啟用 Google，並在 Authentication → URL Configuration 填入網站網址。不登入也能玩；登入時會把這台裝置的進度合併到雲端。

## 專案結構

| 路徑 | 內容 |
|---|---|
| `components/explorer-app.tsx` | 主畫面與遊戲狀態 |
| `components/game/` | 地圖、HUD、景點卡、面板、故事、彈出畫面 |
| `lib/series/edo-hundred-views.ts` | 產生出來的景點資料（請勿手改，見 `scripts/edo-data`） |
| `lib/series/edo-stories.ts` | 故事繁中原文 |
| `lib/i18n/messages.ts` | 各語言介面字串 |
| `lib/i18n/content/` | 景點、路線、故事的英文與日文翻譯 |
| `scripts/edo-data/` | 從維基百科與 Wikimedia Commons 產生景點資料的腳本 |
| `supabase/` | 資料表定義與種子資料 |

## 參與貢獻

歡迎協助翻譯、史實校對、新增景點，或加入新系列（例如廣重《東海道五十三次》）。詳見 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 授權

- **程式碼**：[MIT](LICENSE)
- **文字內容**（故事、說明、翻譯、產生出的景點資料）：[CC BY-SA 4.0](CONTENT-LICENSE.md)，部分取材自維基百科
- **浮世繪圖版**：廣重作品屬公有領域，圖檔來自 Wikimedia Commons
- **地圖**：© [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors，圖磚由 [OpenFreeMap](https://openfreemap.org) 提供

## 支持

本專案免費且開源。如果你喜歡，歡迎到 Ko-fi 請我喝杯咖啡。

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/mrsanderz00)
