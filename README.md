# HonuMap

One world map that shows where languages are spoken, where peoples live, and where animals, birds, fish and trees are found, how far old empires reached and which way animals and people travelled. Static Next.js site: no server and no database. Everything you edit is in `contents/` (YAML).

```bash
npm install
npm run dev      # http://localhost:3015
npm run check    # looks for mistakes in contents/
npm run build    # the finished site, in out/
```

## Content

Each part of the content is a folder with one file per language, so a new language only adds files:

```
contents/items/animals/lion/
  data.yaml   the same in every language: shape, group, at_risk, links
  en.yaml     name, description, notes in English
  bn.yaml     the same texts in Bangla
  hi.yaml     … in Hindi
  de.yaml     … in German
```

A language file has the same lines as `en.yaml`, and starts with a version:

```yaml
version: 2   # in en.yaml: raise it when the meaning of a text here changes
version: 1   # in hi.yaml: the version of en.yaml this translation follows
```

When `en.yaml` is at version 2 and `hi.yaml` still says 1, `npm run check` names `hi.yaml` as out of date. Update the translation, then set its version to 2. For a typo fix in English that changes nothing for the translations, leave the version as it is.

 A text, or a whole file, that is missing shows in the first language, and `npm run check` lists it. Lists such as `facts:`, `places:` and the `steps:` of a tour go by position: the third step in `hi.yaml` is the third step in `data.yaml`. A line is either a text (in the language files) or the same everywhere (in `data.yaml`), never both.

| Folder or file | What it is |
|---|---|
| `contents/items/{category}/{id}/` | One thing on the map. The folder name is its address: `bangla/` → `/en/languages/bangla/` and `?show=bangla` |
| `contents/categories/` | The types in the top bar (Languages, Animals …) and their groups (Big cats …) |
| `contents/site/` | Name, tagline, site languages, what the map shows first, and the texts for search engines |
| `contents/ui/` | Every button and label |
| `contents/pages/{id}/` | About, Sources, Privacy |
| `contents/tours/{id}/` | A guided tour: steps with a text, what to show and where to look |
| `contents/ads/` | Your own ads and their pictures |
| `contents/sources.yaml` | Where the shapes come from, with licenses |
| `contents/photos.yaml` | The photo of each animal, bird, fish and tree, written by `npm run photos` |
| `contents/sounds.yaml` | A spoken word for each language, completed by `npm run sounds` |

### Add an item

1. Copy a folder that is like it, for example `contents/items/animals/baboons/`, and change the texts.
2. `npm run shapes` makes its map shape in `public/shapes/`.
3. Animals, birds, fish and trees: `npm run photos` fetches a photo.
4. `npm run dev` to look at it, then commit all files. The menu, the search, the pages and the sitemap follow by themselves.

`draft: true` in an item shows it in `npm run dev` only. An item without a shape is left out there, and `npm run check` names it.

Groups (Big cats, Europe …) are in `contents/categories/en.yaml` and the other language files; `cover:` is in its `data.yaml`. It is the item whose map stands for the type on the page "All items". When a type has groups, each of its items needs a `group:`.

The `tierNote.…` texts in `contents/ui/` explain the limits of each kind of map on the item page. A `note:` in an item replaces them.

`at_risk:` puts the red mark on an item and in the filter "At risk". For languages it follows [Glottolog](https://glottolog.org/langdoc/status) (`threatened`, `shifting`, `nearly_extinct`), for animals the [US Endangered Species Act](https://ecos.fws.gov/ecp/) (`threatened`, `endangered`). The IUCN Red List may not be used on a site with ads.

A language has `codes:`, the codes browsers use for it (ISO 639, such as `[de]` or `[zh, cmn]`). They decide where the map starts, see below.

### Photos and recordings

Both come from Wikimedia Commons, only with licenses that allow commercial use, and always with the name of the maker. The scripts are slow on purpose: Wikimedia limits how fast one may ask.

- `npm run photos` takes the standard picture of the species. For another one, change `file:` in `contents/photos.yaml` and run `npm run photos -- {id}`. Look at each new photo.
- For a recording, write `file:` and `says:` in `contents/sounds.yaml`, then `npm run sounds`. If the word is not a greeting, write what it means as `sound_means:` in the language files of the item.

### Shapes

`shape:` is a list of parts. Each has a `tier` (what it means: the `tier.…` texts in `contents/ui/`) and one source:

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
    file: my-area.geojson       # your own drawing, in contents/shapes/ (draw it on geojson.io)
  - tier: historical
    url: https://…/rome.geojson
    source: awmc                # a key of sources.yaml
  - tier: historical
    cliopatria: { name: "Maurya Empire", year: -250, last: -185 }   # borders that change: gives the time slider
  - tier: journey
    route: [[[22.9, 89.2], [24.1, 89.0]]]   # lines of [latitude, longitude]; the last point gets the arrow
```

- `gbif`: `taxon` is the number in the address of the species on gbif.org. `countries` or `within: [west, south, east, north]` keep zoos and gardens out. `size` is the size of the hexagons, from 2 (large) to 5 (small). `min` is the number of records a hexagon needs. Fossils and living collections are left out.
  `taxon: [1, 2]` puts several species together. Always look at the new map: zoo animals and planted trees are common mistakes.
- `cliopatria`: `name` as in the [Cliopatria data](https://github.com/Seshat-Global-History-Databank/cliopatria), `year` is shown first. The map changes in every year in which the data changes. `first` and `last` (the last year shown) cut off years, because Cliopatria rounds some ends: it shows the Tang until 910, but they ended in 907. Years before our era are negative.
- `route`: a longitude over 180 crosses the Pacific. Name the study behind the line with `studies:` (`title`, `url`).
- `without: [HT, IN-WB]` next to a source takes countries or states away where the source is wrong. Write the reason behind it. Norway needs quotes: `"NO"`.
- `detail: 5000` next to a source makes a smaller file with less detail (metres).
- After a change: `npm run shapes -- {id}`. Everything again: `npm run shapes -- --all`.
- Use only sources that allow commercial use, because the site may have ads. GeoEPR and the IUCN range maps do **not**.

### Add a site language

1. Add it to `languages:` in `contents/site/data.yaml`, for example `ta: தமிழ்`. The site has its pages at once, in the first language.
2. Copy each `en.yaml` to `ta.yaml` and translate it, a few at a time; keep its `version:`. `npm run check` says how many files are still missing.
3. A new script (Tamil, Thai …) also needs fonts: in `src/components/Document.tsx`, `globals.css` and `src/lib/mapImage.ts`, which now have Latin, Bangla and Devanagari letters. Right-to-left languages also need the layout mirrored.

A text with a colon and a space (`: `) needs quotes. In Hindi the joke animal is लंगूर, because हनुमान there means only the god. In German the gray langur is called Hulman, not by its other German name with Hanuman in it.

## What people can do

- **Links:** `?show=a,b` with `&zoom=`, `&at=`, `&year=`, and `?tour={id}&step=2`.
- **Start:** without a link the map starts with the visitor's browser language, if it is on the map (English is skipped, because so many people everywhere use it). Otherwise it starts with the main language around the city of their time zone (`Asia/Dhaka` → Bangla), else with `start:` in `contents/site/data.yaml`. All of it happens in the browser with `start.json`, made at build time from `src/assets/zones.json`. `npm run zones` writes that file again from the tz database of macOS or Linux, after a new tz release. India has one time zone, `Asia/Kolkata`, so the time zone alone gives Bangla anywhere in India.
- **What is here?** A click on an empty place lists everything there. It uses `here.json`, a grid of 0.25° made at build time. Above the list stands the country, from `public/borders.json` (`npm run borders`, Natural Earth), and the nearest town that the base map has loaded. Where Natural Earth marks an area as disputed, no country is named.
- **Guess the map** (`/en/play/`): each day the same five maps for everybody.
- **Favourites** are kept in the browser only.
- **Share** gives the link, a picture, or code to show the map on another website (`/en/embed/`).

## Publish on GitHub Pages

Push to `main` on GitHub, then choose **Settings → Pages → Source: GitHub Actions**. `.github/workflows/deploy.yml` checks, builds and publishes on every push. A mistake in `contents/` stops it, and the old version stays online.

Own domain: set it in **Settings → Pages → Custom domain** and run the workflow again. All addresses follow.

## Search engines and AI answer engines

The title, description, `intro:` and `features:` in `contents/site/` go into the search results, the structured data (JSON-LD), the menu of the map, the page without JavaScript and `llms.txt`. `sitemap.xml`, `robots.txt` and `llms.txt` are made at build time. The dates in the sitemap are those of the last commit of each content file, so the workflow fetches the whole git history; without it there are no dates.

- **Google Search Console:** add the property as a "URL prefix" with the full address, choose "HTML tag", and put what stands in its `content="…"` into `google_verification:` in `contents/site/data.yaml`. After the next deployment, press Verify and submit `sitemap.xml`.
- **`robots.txt` counts only at the root of a domain.** Under `goribco.github.io/honumap/` crawlers do not look for it; without one at `goribco.github.io/robots.txt` everything is allowed. So submit the sitemap by hand, or put a `robots.txt` with the `Sitemap:` line into the repository `goribco.github.io`. With an own domain it works by itself.

## As an app on phones and tablets

People can install the site from their browser; it then opens full screen with its own icon. This needs https, which GitHub Pages has.

- Below 1024 px wide there is a bar at the bottom (`components/BottomBar.tsx`); wider screens have the ☰ button.
- "Install the app" in the menu shows only where the browser can install: directly in Chrome and Edge, as steps on iPhone and iPad.
- `src/sw/sw.js` is the service worker. It saves the list pages in advance, and each item page, shape and part of the base map once somebody has seen it. A new build replaces the pages at the next visit. It never saves map parts in advance, because OpenFreeMap does not allow bulk downloads.
- It is off in `npm run dev`. To test it, build and serve `out/` on localhost.

## How far it grows

With 188 items in four languages the site is about 176 MB, so roughly 0.95 MB for each item, and each further language adds about 30 MB. GitHub Pages allows 1 GB: plan another host before about 1,000 items. The list was tested with 1,112 items and stays quick.

## Ads

**Your own:** put the picture in `contents/ads/`, the link and dates in `contents/ads/data.yaml` and the texts in `en.yaml`, `bn.yaml` …. They appear in the panel on the map and on item pages, and take turns by day.

**Google AdSense** (on text pages only, never over the map; needs your own domain):

1. Get the site approved by AdSense, and switch on its consent message for Europe (Privacy & messaging).
2. In GitHub: **Settings → Secrets and variables → Actions → Variables**, set `NEXT_PUBLIC_ADSENSE_CLIENT` (`ca-pub-…`) and `NEXT_PUBLIC_ADSENSE_SLOT`.
3. Run the workflow again. `ads.txt` and the Privacy page change by themselves.

GitHub Pages is not meant for running a business. When ads become serious, move `out/` to another host.
