export type Text = Record<string, string>
export type Bounds = [west: number, south: number, east: number, north: number]
export type Dict = Record<string, string>
/** How exact a part of a shape is: see the `tier.…` texts in content/ui.yaml. */
export type Tier = string
export interface Source { name: string; url: string; license: string; licenseUrl: string }
export interface Place { name: string; at: [lat: number, lng: number] }
export interface Fact { label: string; value: string }
export interface Category { id: string; name: string; groups: { id: string; name: string }[]; count: number; cover: string }

/** One thing that the map can show, in one site language. */
export interface Item {
  id: string
  category: string
  group: string
  name: string
  localName: string
  intro: string // the first paragraph
  facts: Fact[]
  tiers: Tier[]
  places: Place[]
  bounds: Bounds
  words: string // what the search looks at: names in every language and the `search` words
  url: string // /en/languages/bangla/
}
export interface ItemPage extends Item { description: string[]; note: string; sources: Source[]; date: string }
export interface OwnAd { id: string; title: string; text: string; button: string; image: string; link: string; categories: string[]; from: string; until: string }
export interface Page { title: string; description: string; sections: { heading: string; text: string }[] }
/** The colours of the things on the map, in the order in which they were chosen. Easy to tell apart with colour blindness (Okabe-Ito). */
export const COLORS = ['#d55e00', '#0072b2', '#009e73', '#cc79a7', '#e69f00']
