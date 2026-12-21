# HonuMap: plan for the next features

As of 20 December 2026.

Start with three features: the "Where is it?" game, "Report a mistake" and Geography. They are cheap, use data HonuMap may legally use, and each makes the site more useful straight away.

## Overview

HonuMap has 188 items in four site languages (English, Bangla, Hindi, German), journeys, tours, a daily game, a time slider, photos, voices and an "At risk" filter. The ten features below are sorted into quick wins, more content and bigger steps.

| # | Feature | Group | Effort | Value |
| --- | --- | --- | --- | --- |
| 1 | "Where is it?" game | Quick win | 1 day | High |
| 2 | Report a mistake | Quick win | Half a day | High |
| 3 | Item of the day | Quick win | Half a day | Medium |
| 4 | Geography: rivers, mountains, deserts, lakes | More content | 2 days | High |
| 5 | Animal sounds | More content | 1 day | Medium |
| 6 | More languages and peoples of Bangladesh and North-East India | More content | 2 days | High |
| 7 | Timeline page for history | Bigger step | 2 days | Medium |
| 8 | Language families | Bigger step | 3 days | Medium |
| 9 | A right-to-left site language (Urdu or Arabic) | Bigger step | 4 days | Medium |
| 10 | Printable worksheets for schools | Bigger step | 2 days | Medium |

Efforts are rough working days, including tests in every site language.

## Quick wins

All three reuse what exists: the daily game, the item pages and the "What is here?" grid. None needs new data.

### 1. "Where is it?" game

A second mode on the Play page: a name appears, such as "Snow leopard", and the player taps the map where it lives.

- **Scoring:** full points when the tap is inside the area; fewer the farther away it is, measured to the nearest part of the shape.
- **How:** the same daily choice as "Guess the map", so everybody gets the same five names. The distance comes from `here.json` and the shape files; the map is the normal `WorldMap`.
- **After each tap:** the real area appears, with the distance in km and one line about the item.
- **Stored:** today's result in the browser, next to the other game. Add it to the Privacy page.
- **Done when:** five rounds play on phone and desktop in all languages, and the result can be shared as text.

### 2. Report a mistake

A small link on every item page: "Something wrong? Tell us".

- **How:** a link that opens an email (or a GitHub issue) with the item name and address already filled in. The address is set in `contents/site.yaml`; without one, the link is hidden.
- **Nothing is stored** and no form is sent by the site itself, so the Privacy page only needs one line.
- **Done when:** the link opens a filled-in message from every item page in all languages.

### 3. Item of the day

One item a day on the start map when nobody has chosen anything yet: its name, photo or voice, and a button "Show on the map".

- **How:** chosen by the date, like the daily game, so everybody sees the same item. Items without a photo or voice can still be chosen.
- **Can be closed**, and stays closed for that day (stored in the browser; add to the Privacy page).
- **Done when:** it shows on phone and desktop without covering the map controls, and works offline for items already saved.

## More content

Content is what HonuMap is for. Each of these adds items with the existing YAML format and scripts.

### 4. Geography

A new category with rivers, mountain ranges, deserts, lakes and forests: the Padma, the Himalaya, the Sahara, the Sundarbans.

- **Data:** Natural Earth (public domain), already a source for borders. Rivers become lines, like journeys; the rest become areas.
- **How:** a new shape source `natural:` in `build-shapes.mjs` that picks features by name, and groups such as Rivers, Mountains, Deserts, Lakes.
- **Start with about 30 items**, many from South Asia, each with a short text in all languages.
- **Done when:** the shapes are small enough to load fast, and "What is here?" lists them.

### 5. Animal sounds

The tiger's roar, the doel's song, the peacock's call, played like the language voices.

- **Data:** Wikimedia Commons only, with licenses that allow commercial use. Not xeno-canto: most of its recordings forbid commercial use.
- **How:** the same `sounds.yaml` and `npm run sounds`, extended to animals and birds; the button says what you hear ("roar", "song").
- **Done when:** every sound has its maker's name and license, and items without a free recording simply show none.

### 6. More languages and peoples of Bangladesh and North-East India

Chakma, Marma, Tripuri (Kokborok), Meitei (Manipuri), Khasi, Mizo and Santali as a language, with their peoples where the data allows.

- **Data:** the language atlas and Glottolog (both CC BY), with endangerment status for the "At risk" filter.
- **How:** the existing item format; each map checked by eye, since small areas are often rough.
- **Done when:** each item has a text in all languages, a voice where a free recording exists, and a note when the area is a stand-in.

## Bigger steps

These need new pages or a change to the layout, so they come after the quick wins and content.

### 7. Timeline page for history

A page with all empires as bars on one time line, from the Egypt of the pharaohs to the British Empire.

- **How:** the years already exist for each empire (`item.years`). The page is drawn at build time; tapping a bar opens the map in that year (`?show=…&year=…`).
- **Readable on phones:** the line scrolls sideways, with the names always in view.
- **Done when:** all history items appear, and BCE years are written correctly in all languages.

### 8. Language families

A tree such as Indo-European → Indo-Aryan → Bangla, Hindi, and a map coloured by family.

- **Data:** Glottolog's classification (CC BY).
- **How:** a family page per family, and a link on each language page. The map shows up to five families at once, like items today.
- **Done when:** all 57 languages sit in their family, and the tree reads well on a phone.

### 9. A right-to-left site language

Urdu or Arabic as a fourth site language.

- **How:** `dir="rtl"` on the page and a check of every layout: the panel, menus, slider and arrows must mirror. Tailwind's `start`/`end` classes help, but every component needs a look.
- **Fonts:** a Nastaliq or Naskh font for pages and for the pictures made by `mapImage.ts`.
- **Done when:** a native reader has checked the texts, and every page looks right in both directions.

### 10. Printable worksheets for schools

A print view of any map: the map, a short text and three questions, on one A4 page.

- **How:** a print stylesheet and a "Print" button on item and tour pages; the questions come from the item's own facts.
- **Done when:** it prints on one page in all languages, in black and white too.

## Order of work

1. Report a mistake (2): smallest, and it brings in corrections for everything after it.
2. "Where is it?" game (1).
3. Geography (4).
4. Item of the day (3).
5. More languages and peoples of Bangladesh and North-East India (6).
6. Animal sounds (5).
7. Timeline page (7).
8. Printable worksheets (10).
9. Language families (8).
10. A right-to-left site language (9): last, because every later page would need checking in both directions.

## Rules for every feature

- **Licenses:** only data that allows commercial use, named in `contents/sources.yaml`. Not the IUCN Red List, GeoEPR or xeno-canto.
- **All site languages:** every new text in English, Bangla, Hindi and German. A native reader checks the Hindi and the German.
- **Privacy:** anything new stored in the browser or sent to another service goes on the Privacy page in every language.
- **Checks:** a rule in `scripts/check-content.mjs` for each new mistake an editor could make.
- **Offline:** new kinds of files get a line in the service worker (`src/sw/sw.js`).
- **Nothing over the map** but the controls, and no Google ads there.
- **Done means tested:** type check, content check, production build, link check, and a look on phone and desktop, in light and dark mode, in all languages.
