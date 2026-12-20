# HonuMap

One world map that shows where languages are spoken, where peoples live, and where animals, birds, fish and trees are found. Static Next.js site: no server and no database. Everything you edit is in `content/` (YAML).

```bash
npm install
npm run dev      # http://localhost:3015
npm run check    # looks for mistakes in content/
npm run build    # the finished site, in out/
```

## Content

| File | What it is |
|---|---|
| `content/items/{category}/{id}.yaml` | One thing on the map. The file name is its address: `bangla.yaml` → `/en/languages/bangla/` and `?show=bangla` |
| `content/categories.yaml` | The types in the top bar (Languages, Animals …) and their groups (Big cats …) |
| `content/site.yaml` | Name, tagline, site languages, what the map shows first |
| `content/ui.yaml` | Every button and label |
| `content/pages/*.yaml` | About, Sources, Privacy |
| `content/sources.yaml` | Where the shapes come from, with licenses |
| `content/ads.yaml` | Your own ads |

### Add an item

1. Copy a file that is like it, for example `content/items/animals/baboons.yaml`, and change the text.
2. `npm run shapes` makes its map shape in `public/shapes/`.
3. `npm run dev` to look at it, then commit both files. The menu, the search, the pages and the sitemap follow by themselves.

`draft: true` in an item shows it in `npm run dev` only. An item without a shape is left out there, and `npm run check` names it.

Groups (Big cats, Europe …) are in `categories.yaml`, and so is `cover:`, the item whose map stands for the type on the page "All items". When a type has groups, each of its items needs a `group:`.

The `tierNote.…` texts in `ui.yaml` explain the limits of each kind of map on the item page. A `note:` in an item replaces them.

### Shapes

`shape:` is a list of parts. Each has a `tier` (what it means: the `tier.…` texts in `ui.yaml`) and one source:

```yaml
shape:
  - tier: native
    atlas: [beng1280]           # language areas by Glottolog code: look it up on glottolog.org
  - tier: official
    official: [beng1280]        # whole countries where it is an official language
  - tier: sightings
    gbif: { taxon: 5219416, countries: [IN, BD], since: 1990, size: 4 }
  - tier: majority
    regions: [NP, IN-WB]        # countries and states by ISO code
  - tier: area
    file: my-area.geojson       # your own drawing, in content/shapes/ (draw it on geojson.io)
  - tier: historical
    url: https://…/rome.geojson
    source: awmc                # a key of sources.yaml
```

- `gbif`: `taxon` is the number in the address of the species on gbif.org. `countries` or `within: [west, south, east, north]` keep zoos and gardens out. `size` is the size of the hexagons, from 2 (large) to 5 (small). `min` is the number of records a hexagon needs.
  `taxon: [1, 2]` puts several species together. Always look at the new map: zoo animals and planted trees are common mistakes.
- `detail: 5000` next to a source makes a smaller file with less detail (metres).
- After a change: `npm run shapes -- {id}`. Everything again: `npm run shapes -- --all`.
- Use only sources that allow commercial use, because the site may have ads. GeoEPR and the IUCN range maps do **not**.

### Add a site language

Add it to `languages:` in `content/site.yaml`, then add a line for it to the texts. `npm run check` lists what is missing; until then the first language is shown. Fonts (`src/components/Document.tsx` and `src/lib/mapImage.ts`) have Latin and Bangla letters.

## Publish on GitHub Pages

Push to `main` on GitHub, then choose **Settings → Pages → Source: GitHub Actions**. `.github/workflows/deploy.yml` checks, builds and publishes on every push. A mistake in `content/` stops it, and the old version stays online.

Own domain: set it in **Settings → Pages → Custom domain** and run the workflow again. All addresses follow.

## As an app on phones and tablets

People can install the site from their browser; it then opens full screen with its own icon. This needs https, which GitHub Pages has.

- Below 1024 px wide there is a bar at the bottom (`components/BottomBar.tsx`); wider screens have the ☰ button.
- "Install the app" in the menu shows only where the browser can install: directly in Chrome and Edge, as steps on iPhone and iPad.
- `src/sw/sw.js` is the service worker. It saves the list pages in advance, and each item page, shape and part of the base map once somebody has seen it. A new build replaces the pages at the next visit. It never saves map parts in advance, because OpenFreeMap does not allow bulk downloads.
- It is off in `npm run dev`. To test it, build and serve `out/` on localhost.

## How far it grows

Tested with 1,112 items: the build takes about a minute, the list stays quick, and the site is about 400 MB. GitHub Pages allows 1 GB, so plan another host before about 2,500 items.

## Ads

**Your own:** put the picture in `public/ads/` and fill in `content/ads.yaml`. They appear in the panel on the map and on item pages, and take turns by day.

**Google AdSense** (on text pages only, never over the map; needs your own domain):

1. Get the site approved by AdSense, and switch on its consent message for Europe (Privacy & messaging).
2. In GitHub: **Settings → Secrets and variables → Actions → Variables**, set `NEXT_PUBLIC_ADSENSE_CLIENT` (`ca-pub-…`) and `NEXT_PUBLIC_ADSENSE_SLOT`.
3. Run the workflow again. `ads.txt` and the Privacy page change by themselves.

GitHub Pages is not meant for running a business. When ads become serious, move `out/` to another host.
