'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Icon from './Icon'
import { useI18n } from './I18n'
import { useFavourites } from '@/lib/favourites'
import { search, searchIndex } from '@/lib/search'
import type { Category, Item } from '@/lib/types'
import { asset } from '@/lib/url'

export type BrowseItem = Pick<Item, 'id' | 'category' | 'group' | 'name' | 'localName' | 'words' | 'risk' | 'url'>

const picture = (id: string) => asset(`/picture/${id}.webp`)

function Rows({ items, under }: { items: BrowseItem[]; under: (i: BrowseItem) => string }) {
  const { t } = useI18n()
  return (
    <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(i => (
        <li key={i.id}>
          <Link href={i.url} prefetch={false} className="-mx-2 flex items-center gap-3 rounded-lg p-2 hover:bg-soft">
            <img src={picture(i.id)} alt={t('item.mapOf', { name: i.name })} loading="lazy" width="1200" height="630" className="h-12 w-20 shrink-0 rounded border border-line object-cover" />
            <span className="min-w-0 leading-snug"><strong className="block">{i.name}</strong>{under(i) && <span className="block truncate text-sm text-dim">{under(i)}</span>}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * The lists outside the map. With `category`: its items, with buttons for the groups. Without: one card for each type, and the
 * items only when somebody searches, so that the page stays short however many items there are.
 */
export default function Browse({ items, categories, category }: { items: BrowseItem[]; categories: Category[]; category?: Category }) {
  const { t, lang } = useI18n()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [risky, setRisky] = useState(false) // only what is at risk
  const index = useMemo(() => searchIndex(items), [items])
  const found = useMemo(() => search(index, query).filter(i => !risky || i.risk), [index, query, risky])
  const favourites = useFavourites()
  const liked = category ? [] : items.filter(i => favourites.includes(i.id))
  const typed = !!query.trim()
  const label = category ? t('pick.searchIn', { name: category.name }) : t('pick.search')
  const nameOf = (i: BrowseItem) => (i.localName !== i.name ? i.localName : '')
  const groups = (category?.groups.length ? category.groups : [{ id: '', name: '' }]).map(g => ({ ...g, items: found.filter(i => i.group === g.id && (!group || i.group === group)) })).filter(g => g.items.length)

  return (
    <>
      <div className="relative mb-5 flex max-w-md items-center">
        <Icon name="search" size={18} className="pointer-events-none absolute start-3 text-dim" />
        <input type="text" role="searchbox" autoComplete="off" aria-label={label} placeholder={label} value={query} onChange={e => setQuery(e.target.value)} className="h-11 w-full rounded-lg bg-soft ps-10 pe-10 placeholder:text-dim" />
        {query && <button type="button" aria-label={t('pick.clear')} onClick={() => setQuery('')} className="absolute end-0 flex h-11 w-10 items-center justify-center"><Icon name="close" size={16} /></button>}
      </div>

      {items.some(i => i.risk) && <button type="button" aria-pressed={risky} onClick={() => setRisky(r => !r)} className={`mb-4 flex min-h-10 items-center gap-2 rounded-full border px-4 ${risky ? 'border-bad bg-bad font-bold text-white' : 'border-line hover:bg-soft'}`}><Icon name="risk" size={18} />{t('risk.filter')} <span className={risky ? '' : 'text-dim'}>{items.filter(i => i.risk).length.toLocaleString(lang)}</span></button>}
      {category && category.groups.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: '', name: t('pick.all') }, ...category.groups].map(g => (
            <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}
              className={`min-h-10 shrink-0 rounded-full border px-4 ${group === g.id ? 'border-fill bg-fill font-bold text-white' : 'border-line hover:bg-soft'}`}>{g.name}</button>
          ))}
        </div>
      )}

      {category ? groups.map(g => (
        <section key={g.id} className="mb-6">
          {g.name && <h2 className="mb-1 text-xl font-bold">{g.name} <span className="text-base font-normal text-dim">{g.items.length.toLocaleString(lang)}</span></h2>}
          <Rows items={g.items} under={nameOf} />
        </section>
      )) : typed || risky ? <Rows items={found} under={i => (risky ? t(i.risk) : categories.find(c => c.id === i.category)!.name)} /> : <>
        {liked.length > 0 && <section className="mb-6"><h2 className="mb-1 text-xl font-bold">{t('favourite.list')}</h2><Rows items={liked} under={nameOf} /></section>}
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {categories.map(c => (
            <li key={c.id}>
              <Link href={`/${lang}/${c.id}/`} className="block h-full overflow-hidden rounded-xl border border-line hover:bg-soft">
                <img src={picture(c.cover)} alt={t('item.mapOf', { name: items.find(i => i.id === c.cover)!.name })} width="1200" height="630" className="aspect-[1200/630] w-full border-b border-line object-cover" />
                <span className="block px-3 py-2.5">
                  <span className="flex items-baseline justify-between gap-2"><strong className="font-head text-lg leading-tight sm:text-xl">{c.name}</strong><span className="text-dim">{c.count.toLocaleString(lang)}</span></span>
                  <span className="mt-0.5 line-clamp-2 text-sm text-dim">{items.filter(i => i.category === c.id).slice(0, 5).map(i => i.name).join(', ')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </>}
      {(category ? !groups.length : (typed || risky) && !found.length) && <p role="status" className="py-4"><strong className="block">{t('pick.none')}</strong></p>}
    </>
  )
}
