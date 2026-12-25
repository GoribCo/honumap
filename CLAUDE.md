# HonuMap

World map of languages, peoples, history, journeys, animals, birds, fish and trees. Static Next.js export, YAML content, GitHub Pages. No server or database. "Honuman" is a joke about the maker and the langur, never about the god Hanuman; in Hindi write लंगूर. `README.md` has the content format, shapes, deployment and ads.

## Rules

- Everything an editor may change is in `contents/`. Each part is a folder: `data.yaml` (the same in every language) and `{lang}.yaml` with its texts, put together by `src/lib/units.mjs`. Every text exists in all site languages (en, bn, hi, de); a missing one falls back to the first. Each language file starts with `version:`: raise it in `en.yaml` when the meaning of a text changes, and set it in a translation to the version it follows. Add a rule to `scripts/check-content.mjs` when a new content mistake becomes possible.
- Data only from sources that allow commercial use. Name each in `sources.yaml`. Say on the page when an area is a stand-in or has gaps.
- Nothing over the map but the controls: no Google ads there.
- Anything new that is stored in the browser or sent to another service goes on the Privacy page in every language.

## Code

- `src/lib/content.ts`: every loader, build time only. `src/lib/types.ts` has the colours of the things on the map.
- The site language is in the address: `/` is the first language, `/bn/` the map in Bangla, everything else is `/{lang}/…`. Two root layouts (`app/(home)`, `app/[lang]`) share `components/Document.tsx`, so `<html lang>` is right in the static files; hence `global-not-found.tsx`.
- Without `?show=`, the map starts with the visitor's browser language or time zone (`lib/startHere.ts`, `/start.json` from `lib/start.ts`), only on the device.
- `components/MapApp.tsx` holds what is chosen and writes it to the address (`?show=&zoom=&at=`). `WorldMap.tsx` is the only file that touches MapLibre. A new base map style drops our layers, so they are drawn again after each `style.load`.
- Each page's metadata comes from `pageMetadata()` in `components/Document.tsx`. `lib/changed.ts` gives the dates for the sitemap from git (needs the full history). `app/llms.txt/route.ts` and `MapIntro.tsx` tell in words what the map is.
- Ad pictures lie in `contents/ads/` and are served as `/ads/…` by `app/ads/[file]/route.ts`.
- MapLibre's worker is copied to `public/maplibre/` before dev and build.
- Paths to files in `public/` go through `asset()`, absolute addresses through `absUrl()`, because of the base path of GitHub Pages.
- `src/sw/sw.js` (served by `app/sw.js/route.ts`) makes the site work offline, in the production build only. A new kind of file in `public/` or a new outside address needs a line in its `cacheFor`.
- `--bar` in `globals.css` is the height of the bottom bar (0 on big screens). Anything fixed to the bottom counts it in.
- Place names on the map are in English on purpose: MapLibre may not join Bangla letters correctly. Check that before changing it.
- Shapes whose borders change have features with `from` and `to` (not included). `item.years` is set for them, `WorldMap` filters by `year`, pictures show `years.start`.
- `contents/photos.yaml` and most of `contents/sounds.yaml` are written by scripts that run for minutes: do not edit them while one runs.
- `lib/mapImage.ts` draws the pictures for item pages and shared links with HarfBuzz and sharp.
- Colours are tokens in `globals.css`; no `dark:` classes. Component classes are in `@layer components`.
