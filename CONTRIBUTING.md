# Contributing to 浮世道中 Ukiyo Dochu

Thanks for helping. Issues and pull requests in English, Chinese or Japanese are all fine.

## Before you start

```bash
npm install
npm run dev               # http://localhost:3000
npx tsc --noEmit -p .     # type-check; please run before opening a PR
```

Keep pull requests focused: one feature, one fix or one batch of content each.

## Fixing or improving stories

Stories teach while they entertain, so **accuracy comes first**.

- Source text (Traditional Chinese): `lib/series/edo-stories.ts`
- English: `lib/i18n/content/en-stories.ts`
- Japanese: `lib/i18n/content/ja-stories.ts`

Story ids are `story-spot-NNN` (one per print), `story-route-<badgeId>` (route badges) and `story-artist-<count>` (collection milestones). Each translation entry is `[title, ...paragraphs]`.

Each spot has three stories, one per stage: 観 view (no visit needed), 収 collect on site, 写 photograph. In play, paragraph 1 of `story-spot-NNN` is the 観 story and paragraph 2 is the 収 story (`story-spot-NNN-2`). The 写 story (`story-spot-NNN-3`) is a then-and-now piece written in batches in `edoPhotoStories`, with translations under the same id; a spot without one shows it as "being written". See `lib/series/edo-stories.ts`.

When you change a fact, **cite a source in the PR description**, such as a museum catalogue, an academic book or a reliable encyclopedia. If a detail is uncertain or disputed, say so in the story rather than stating it as fact. Please also check whether the same fact appears in the other two languages, and fix those too or mention them in the PR.

The English and Japanese translations were first drafted with AI help. Reviews by native speakers are especially welcome.

## Fixing spot data

`lib/series/edo-hundred-views.ts` and `supabase/seed-edo-spots.sql` are **generated**. Don't edit them by hand.

- Chinese place names, summaries and tips: edit `scripts/edo-data/zh_content.tsv`, then rerun the last step in [scripts/edo-data/README.md](scripts/edo-data/README.md).
- Coordinates, titles and image files come from Wikipedia and Wikimedia Commons through the same pipeline. Routes and badges are defined in `gen_edo.py`.
- English and Japanese spot text is in `lib/i18n/content/en.ts` and `ja.ts` under `spots`, as `[place, summary, tip]`.

## Adding a language

1. `lib/i18n/locales.ts`: add the id to `Locale`, add an entry to `LOCALES`, and teach `detectLocale` to pick it.
2. `lib/i18n/messages.ts`: copy the `en` table, translate every value, and add it to `messages`. TypeScript reports any missing key.
3. `lib/i18n/content/`: copy `en.ts` and `en-stories.ts`, translate them, and register the pack in `PACKS` in `lib/i18n/localize.ts`. Anything you leave out falls back to Traditional Chinese, so partial packs are fine to start with.
4. `components/game/map-style.ts`: pick the OpenStreetMap name tag for map labels in `nameField`.
5. If the script needs its own fonts, add them in `app/layout.tsx` and a `:root:lang(xx)` override in `app/globals.css`, as Japanese does.

Keep `{placeholders}` and `**bold**` markers exactly as they appear in the source strings.

## Adding a new series

**Save codes match spots and stories by position** (see `lib/save-code.ts`). Always add new spots, stories and series at the end of their lists, never in the middle, or players' existing save codes will load the wrong progress.

The data model already supports several series per franchise (see `lib/types.ts` and `lib/data.ts`). Open an issue first so we can agree on the image sources and spot list. Only public-domain or openly licensed artwork can be used.

## Licenses of contributions

By contributing you agree that code is released under the [MIT License](LICENSE), and that written content (stories, descriptions and translations) is released under [CC BY-SA 4.0](CONTENT-LICENSE.md).
