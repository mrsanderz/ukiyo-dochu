# 浮世道中 Ukiyo Dochu

**English** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md)

**▶ Play now: [ukiyo-dochu.vercel.app](https://ukiyo-dochu.vercel.app)**

A location-based collecting game built around ukiyo-e landscapes. Walk to the real places that Utagawa Hiroshige drew in *One Hundred Famous Views of Edo* (名所江戸百景, 1856–59), collect each print, photograph the view as it looks today, and unlock short historical stories about the place, the print and the artist.

- **119 spots**, each with a public-domain print, a modern location and a viewing tip
- **Three stages per spot**: 観 *view* the print with a short guide from anywhere, 収 *collect* it on site, 写 *photograph* today's scene. Each stage unlocks one of the spot's three stories (third stories are being written in batches).
- **266 stories so far**: two per spot plus third stories for spots 1–10, eight for route badges and ten for collection milestones
- **8 route badges** linking spots across Tokyo
- **Three languages**: Traditional Chinese, English and Japanese. The language is detected automatically and can be switched in-game.
- Mobile-first game UI on a free vector basemap (MapLibre + OpenFreeMap) restyled in ukiyo-e colors
- No account needed: progress is saved in the browser, and a **save code** moves it to another device. Photos stay on the player's phone.
- Self-hosters can optionally add Supabase for Google sign-in and cloud sync

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. No accounts or API keys are needed.

### Optional: Supabase

Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Then run `supabase/schema.sql` and then `supabase/seed-edo-spots.sql` in the Supabase SQL editor. Players sign in with Google: enable the Google provider under Authentication → Sign In / Providers, and add your site URL under Authentication → URL Configuration. Players can always play without signing in; signing in merges this device's progress into the cloud.

## Project layout

| Path | What it holds |
|---|---|
| `components/explorer-app.tsx` | Main game screen and state |
| `components/game/` | Map, HUD, spot sheet, panels, stories and overlays |
| `lib/series/edo-hundred-views.ts` | Generated spot data (do not edit by hand; see `scripts/edo-data`) |
| `lib/series/edo-stories.ts` | Stories, Traditional Chinese source text |
| `lib/i18n/messages.ts` | UI strings for every language |
| `lib/i18n/content/` | English and Japanese translations of spots, routes and stories |
| `scripts/edo-data/` | Pipeline that builds the spot data from Wikipedia and Wikimedia Commons |
| `supabase/` | Database schema and seed |

## Contributing

Translations, fact-checks, new spots and new series (for example Hiroshige's *Fifty-three Stations of the Tōkaidō*) are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenses

- **Code**: [MIT](LICENSE)
- **Written content** (stories, descriptions, translations and generated spot data): [CC BY-SA 4.0](CONTENT-LICENSE.md). Part of it is derived from Wikipedia.
- **Prints**: Hiroshige's prints are in the public domain. Images are served from Wikimedia Commons.
- **Map**: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, tiles by [OpenFreeMap](https://openfreemap.org)

## Support

This project is free and open source. If you enjoy it, you can support it on Ko-fi.

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/mrsanderz00)
