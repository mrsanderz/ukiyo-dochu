# 浮世道中 Ukiyo Dochu

[English](README.md) · [繁體中文](README.zh-TW.md) · **日本語**

**▶ 今すぐ遊ぶ：[ukiyo-dochu.vercel.app](https://ukiyo-dochu.vercel.app)**

浮世絵の風景をテーマにした、位置情報型のコレクションゲームです。歌川広重『名所江戸百景』（1856–59）に描かれた実際の場所を訪ね、一枚ずつ収集し、今の風景を撮影して、場所・作品・絵師にまつわる歴史の小話を解放していきます。

- **119 景**：パブリックドメインの図版、現在の場所、見どころのヒント付き
- **各景 3 段階**：「観」どこからでもガイド付きで絵を鑑賞、「収」現地で収集、「写」今の風景を撮影。段階ごとにその名所の物語が 1 話ずつ解放されます（3 話目は順次執筆中）
- **現在 266 話**：各景に 2 話と第 1〜10 景の 3 話目、ルート章に 8 話、収集の節目に 10 話
- **8 つのルート章**で東京各地の名所をつなぐ
- **繁体字中国語・英語・日本語の 3 言語対応**：ブラウザの言語を自動判定し、ゲーム内でも切り替え可能
- スマホ優先のゲーム UI。無料のベクター地図（MapLibre + OpenFreeMap）を浮世絵風の配色に調整
- アカウント不要：進行状況はブラウザに保存され、**セーブコード**で別の端末に引き継げます。写真はプレイヤーの端末にだけ残ります
- 自前でホストする場合は、Supabase を追加して Google ログインとクラウド同期も使えます

## はじめかた

```bash
npm install
npm run dev
```

http://localhost:3000 を開きます。アカウントや API キーは不要です。

### 任意：Supabase

`.env.example` を `.env.local` にコピーして入力します。

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

その後、Supabase の SQL Editor で `supabase/schema.sql`、`supabase/seed-edo-spots.sql` の順に実行します。ログインは Google です。Authentication → Sign In / Providers で Google を有効にし、Authentication → URL Configuration にサイトの URL を登録してください。ログインしなくても遊べます。ログインすると、この端末の進行状況がクラウドに統合されます。

## 構成

| パス | 内容 |
|---|---|
| `components/explorer-app.tsx` | メイン画面とゲーム状態 |
| `components/game/` | 地図、HUD、名所シート、パネル、ストーリー、演出 |
| `lib/series/edo-hundred-views.ts` | 生成された名所データ（手で編集しないこと。`scripts/edo-data` を参照） |
| `lib/series/edo-stories.ts` | ストーリーの原文（繁体字中国語） |
| `lib/i18n/messages.ts` | 各言語の UI 文言 |
| `lib/i18n/content/` | 名所・ルート・ストーリーの英語版と日本語版 |
| `scripts/edo-data/` | Wikipedia と Wikimedia Commons から名所データを生成するスクリプト |
| `supabase/` | スキーマとシードデータ |

## コントリビュート

翻訳の改善、史実の確認、名所の追加、新シリーズ（広重『東海道五十三次』など）の追加を歓迎します。[CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。日本語訳はネイティブの方による見直しを特に歓迎します。

## ライセンス

- **コード**：[MIT](LICENSE)
- **文章コンテンツ**（ストーリー、説明文、翻訳、生成された名所データ）：[CC BY-SA 4.0](CONTENT-LICENSE.md)。一部は Wikipedia に由来します。
- **浮世絵**：広重の作品はパブリックドメインです。画像は Wikimedia Commons から配信しています。
- **地図**：© [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors、タイルは [OpenFreeMap](https://openfreemap.org)

## サポート

このプロジェクトは無料のオープンソースです。気に入っていただけたら、Ko-fi で応援していただけると嬉しいです。

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/mrsanderz00)
