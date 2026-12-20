'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from './Icon'
import { useI18n } from './I18n'
import { useFavourites } from '@/lib/favourites'
import { search, searchIndex } from '@/lib/search'
import type { Category, Item } from '@/lib/types'

function Select({ label, value, options, onPick }: { label: string; value: string; options: { id: string; name: string }[]; onPick: (id: string) => void }) {
  return (
    <span className="relative flex items-center">
      <select aria-label={label} value={value} onChange={e => onPick(e.target.value)}
        className="h-11 cursor-pointer appearance-none rounded-lg bg-page ps-3 pe-9 font-bold hover:bg-soft">
        {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <Icon name="down" size={16} className="pointer-events-none absolute end-3" />
    </span>
  )
}

/** Rows of one section before "Show more", so that a long list stays quick and a search shows every type. */
/** Not a type but a choice from all types: what is at risk. */
const RISK = 'at-risk'
const FIRST = 60, FIRST_OF_SEARCH = 8

/**
 * Choosing what to show: type → group → item, with a search in the list. On big screens everything is in the top bar and
 * the list opens under it. On phones the types are a row of buttons, and the list comes up from the bottom.
 * With nothing chosen or typed yet, the list offers the types, not every item.
 */
export default function Picker({ menu, items, categories, shown, onToggle }: {
  menu: React.ReactNode; items: Item[]; categories: Category[]; shown: { id: string; color: string }[]; onToggle: (id: string) => void
}) {
  const { t, lang } = useI18n()
  const number = (n: number) => n.toLocaleString(lang)
  const [category, setCategory] = useState('')
  const [group, setGroup] = useState('')
  const [query, setQuery] = useState('')
  const [whole, setWhole] = useState<string[]>([]) // sections opened with "Show more"
  // 'type': opened with the type buttons, so a sheet from the bottom on phones. 'search': below the field, clear of the keyboard
  const [open, setOpen] = useState<'' | 'type' | 'search'>('')
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const current = categories.find(c => c.id === category)

  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => !root.current?.contains(e.target as Node) && setOpen('')
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(''); input.current?.blur() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key) }
  }, [open])

  const index = useMemo(() => searchIndex(items), [items])
  const typed = query.trim()
  const overview = !category && !typed
  const sections = useMemo(() => {
    if (overview) return []
    const hits = search(index, typed).filter(i => (!category || (category === RISK ? i.risk : i.category === category)) && (!group || i.group === group))
    return categories.flatMap(c => (c.groups.length && category && category !== RISK ? c.groups.map(g => ({ key: c.id + g.id, name: g.name, items: hits.filter(i => i.category === c.id && i.group === g.id) }))
      : [{ key: c.id, name: c.name, items: hits.filter(i => i.category === c.id) }])).filter(s => s.items.length)
  }, [index, categories, category, group, typed, overview])

  const favourites = useFavourites()
  const liked = overview ? items.filter(i => favourites.includes(i.id)) : []

  const pickCategory = (id: string) => { setCategory(id); setGroup(''); setWhole([]); setOpen('type') }
  const all = { id: '', name: t('pick.all') }

  return (
    <div ref={root} className="pointer-events-auto md:relative md:w-fit">
      <div className="card flex items-center gap-1 p-1">
        {menu}
        <div className="hidden items-center gap-1 md:flex">
          <Select label={t('pick.type')} value={category} options={[all, ...categories, { id: RISK, name: t('risk.filter') }]} onPick={pickCategory} />
          {!!current && current.groups.length > 1 && (
            <Select label={t('pick.group')} value={group} options={[{ id: '', name: t('pick.allOf', { name: current.name }) }, ...current.groups]} onPick={g => { setGroup(g); setOpen('type') }} />
          )}
        </div>
        <div className="relative flex min-w-0 flex-1 items-center md:w-80">
          <Icon name="search" size={18} className="pointer-events-none absolute start-3 text-dim" />
          <input ref={input} type="text" role="searchbox" enterKeyHint="search" autoComplete="off" value={query} aria-controls="picker-list" aria-expanded={!!open}
            aria-label={current ? t('pick.searchIn', { name: current.name }) : t('pick.search')} placeholder={current ? t('pick.searchIn', { name: current.name }) : t('pick.search')}
            onFocus={() => setOpen('search')} onClick={() => setOpen('search')} onChange={e => { setQuery(e.target.value); setWhole([]); setOpen('search') }}
            className="h-11 w-full min-w-0 rounded-lg bg-soft ps-10 pe-10 placeholder:text-dim" />
          {query && <button type="button" aria-label={t('pick.clear')} onClick={() => { setQuery(''); input.current?.focus() }} className="absolute end-0 flex h-11 w-10 items-center justify-center"><Icon name="close" size={16} /></button>}
        </div>
      </div>

      <div className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] md:hidden">
        {[all, ...categories, { id: RISK, name: t('risk.filter') }].map(c => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => pickCategory(c.id)}
            className={`min-h-10 shrink-0 rounded-full border px-4 shadow ${category === c.id ? 'border-fill bg-fill font-bold text-white' : 'border-line bg-page'}`}>{c.name}</button>
        ))}
      </div>

      {open && (
        <div id="picker-list" role="region" aria-label={current?.name ?? t('pick.all')}
          className={`card z-30 overflow-y-auto overscroll-contain p-2 md:pop md:absolute md:inset-x-0 md:bottom-auto md:top-full md:mt-2 md:max-h-[calc(100dvh-7rem-var(--bar))] md:rounded-xl ${
            open === 'type' ? 'sheet fixed inset-x-0 bottom-(--bar) max-h-[60dvh] rounded-b-none' : 'pop absolute inset-x-3 top-[4.25rem] max-h-[45dvh]'}`}>
          {open === 'type' && (
            <div className="sticky -top-2 z-10 -mx-2 -mt-2 flex items-center justify-between bg-page px-4 pt-2 md:hidden">
              <strong className="font-head text-xl">{current?.name ?? t(category === RISK ? 'risk.filter' : 'pick.all')}</strong>
              <button type="button" className="icon-button" aria-label={t('nav.close')} onClick={() => setOpen('')}><Icon name="close" /></button>
            </div>
          )}
          {!!current && current.groups.length > 1 && (
            <div className="-mx-2 flex gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none] md:hidden">
              {[{ id: '', name: t('pick.all') }, ...current.groups].map(g => (
                <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}
                  className={`min-h-10 shrink-0 rounded-full border px-3.5 ${group === g.id ? 'border-ink font-bold' : 'border-line'}`}>{g.name}</button>
              ))}
            </div>
          )}
          {!overview && !sections.length && (
            <div role="status" className="flex items-center gap-3 p-3">
              <p><strong className="block">{t('pick.none')}</strong><span className="text-dim">{t('pick.noneHint')}</span></p>
            </div>
          )}
          {[...(liked.length ? [{ key: 'liked', name: t('favourite.list'), items: liked }] : []), ...sections].map(s => {
            const rows = whole.includes(s.key) ? s.items : s.items.slice(0, typed && sections.length > 1 ? FIRST_OF_SEARCH : FIRST)
            return (
            <section key={s.key} className="mb-1">
              {(sections.length > 1 || !category) && <h2 className="px-3 pb-1 pt-2 text-sm font-bold text-dim">{s.name} <span className="font-normal">{number(s.items.length)}</span></h2>}
              <ul>
                {rows.map(i => {
                  const on = shown.find(x => x.id === i.id)
                  return (
                    <li key={i.id}>
                      <button type="button" aria-pressed={!!on} onClick={() => { onToggle(i.id); if (!on) { setOpen(''); setQuery('') } }}
                        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1 text-start hover:bg-soft">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-white" style={on ? { background: on.color, borderColor: on.color } : { borderColor: 'var(--line)' }}>
                          {on && <Icon name="check" size={12} />}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          {i.name}
                          {i.localName && i.localName !== i.name && <span className="ms-2 text-dim">{i.localName}</span>}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              {rows.length < s.items.length && <button type="button" className="link min-h-11 px-3 font-bold" onClick={() => setWhole([...whole, s.key])}>{t('pick.more', { n: number(s.items.length - rows.length) })}</button>}
            </section>
            )
          })}
          {overview && (
            <ul>
              <li><Link href={`/${lang}/tours/`} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-1 font-bold text-leaf hover:bg-soft">{t('tour.title')}</Link></li>
              {categories.map(c => (
                <li key={c.id}>
                  <button type="button" onClick={() => pickCategory(c.id)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1 text-start hover:bg-soft">
                    <strong className="flex-1">{c.name}</strong><span className="text-dim">{number(c.count)}</span><Icon name="down" size={16} className="-rotate-90 text-dim" />
                  </button>
                </li>
              ))}
              <li><button type="button" onClick={() => pickCategory(RISK)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1 text-start hover:bg-soft"><Icon name="risk" size={18} className="text-bad-text" /><strong className="flex-1">{t('risk.filter')}</strong><span className="text-dim">{number(items.filter(i => i.risk).length)}</span><Icon name="down" size={16} className="-rotate-90 text-dim" /></button></li>
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
