import type { Item } from './types'

type Searchable = Pick<Item, 'name' | 'words'>

/** Lower case, without accents (Latin letters only, so Bangla vowel signs stay). */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')

export const searchIndex = <T extends Searchable>(items: T[]) => items.map(item => ({ item, name: fold(item.name), text: fold(`${item.name} ${item.words}`) }))

/** The items with every typed word. Names that begin with the typed text come first. */
export function search<T extends Searchable>(index: ReturnType<typeof searchIndex<T>>, query: string): T[] {
  const typed = fold(query).trim()
  const words = typed.split(/\s+/).filter(Boolean)
  const found = index.filter(x => words.every(w => x.text.includes(w)))
  return (typed ? [...found.filter(x => x.name.startsWith(typed)), ...found.filter(x => !x.name.startsWith(typed))] : found).map(x => x.item)
}
