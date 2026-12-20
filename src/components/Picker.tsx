'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { useI18n } from './I18n'
import type { Category, Item } from '@/lib/types'

/** Lower case, without accents (Latin letters only, so Bangla vowel signs stay). */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')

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

/**
 * Choosing what to show: type → group → item, with a search in the list. On big screens everything is in the top bar and
 * the list opens under it. On phones the types are a row of buttons, and the list comes up from the bottom.
 */
export default function Picker({ menu, items, categories, shown, onToggle }: {
  menu: React.ReactNode; items: Item[]; categories: Category[]; shown: { id: string; color: string }[]; onToggle: (id: string) => void
}) {
  const { t } = useI18n()
  const [category, setCategory] = useState('')
  const [group, setGroup] = useState('')
  const [query, setQuery] = useState('')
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

  const sections = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean)
    const hits = items.filter(i => (!category || i.category === category) && (!group || i.group === group) && words.every(w => fold(`${i.name} ${i.words}`).includes(w)))
    return categories.flatMap(c => (c.groups.length && category ? c.groups.map(g => ({ key: c.id + g.id, name: g.name, items: hits.filter(i => i.category === c.id && i.group === g.id) }))
      : [{ key: c.id, name: c.name, items: hits.filter(i => i.category === c.id) }])).filter(s => s.items.length)
  }, [items, categories, category, group, query])

  const pickCategory = (id: string) => { setCategory(id); setGroup(''); setOpen('type') }
  const all = { id: '', name: t('pick.all') }

  return (
    <div ref={root} className="pointer-events-auto md:relative md:w-fit">
      <div className="card flex items-center gap-1 p-1">
        {menu}
        <div className="hidden items-center gap-1 md:flex">
          <Select label={t('pick.type')} value={category} options={[all, ...categories]} onPick={pickCategory} />
          {!!current && current.groups.length > 1 && (
            <Select label={t('pick.group')} value={group} options={[{ id: '', name: t('pick.allOf', { name: current.name }) }, ...current.groups]} onPick={g => { setGroup(g); setOpen('type') }} />
          )}
        </div>
        <div className="relative flex min-w-0 flex-1 items-center md:w-80">
          <Icon name="search" size={18} className="pointer-events-none absolute start-3 text-dim" />
          <input ref={input} type="text" role="searchbox" enterKeyHint="search" autoComplete="off" value={query} aria-controls="picker-list" aria-expanded={!!open}
            aria-label={current ? t('pick.searchIn', { name: current.name }) : t('pick.search')} placeholder={current ? t('pick.searchIn', { name: current.name }) : t('pick.search')}
            onFocus={() => setOpen('search')} onClick={() => setOpen('search')} onChange={e => { setQuery(e.target.value); setOpen('search') }}
            className="h-11 w-full min-w-0 rounded-lg bg-soft ps-10 pe-10 placeholder:text-dim" />
          {query && <button type="button" aria-label={t('pick.clear')} onClick={() => { setQuery(''); input.current?.focus() }} className="absolute end-0 flex h-11 w-10 items-center justify-center"><Icon name="close" size={16} /></button>}
        </div>
      </div>

      <div className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] md:hidden">
        {[all, ...categories].map(c => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => pickCategory(c.id)}
            className={`min-h-10 shrink-0 rounded-full border px-4 shadow ${category === c.id ? 'border-fill bg-fill font-bold text-white' : 'border-line bg-page'}`}>{c.name}</button>
        ))}
      </div>

      {open && (
        <div id="picker-list" role="region" aria-label={current?.name ?? t('pick.all')}
          className={`card z-30 overflow-y-auto overscroll-contain p-2 md:pop md:absolute md:inset-x-0 md:bottom-auto md:top-full md:mt-2 md:max-h-[calc(100dvh-9rem)] md:rounded-xl ${
            open === 'type' ? 'sheet fixed inset-x-0 bottom-0 max-h-[60dvh] rounded-b-none pb-[calc(0.5rem+env(safe-area-inset-bottom))]' : 'pop absolute inset-x-3 top-[4.25rem] max-h-[45dvh]'}`}>
          {open === 'type' && (
            <div className="sticky -top-2 z-10 -mx-2 -mt-2 flex items-center justify-between bg-page px-4 pt-2 md:hidden">
              <strong className="font-head text-xl">{current?.name ?? t('pick.all')}</strong>
              <button type="button" className="icon-button" aria-label={t('nav.close')} onClick={() => setOpen('')}><Icon name="close" /></button>
            </div>
          )}
          {!sections.length && (
            <div role="status" className="flex items-center gap-3 p-3">
              <p><strong className="block">{t('pick.none')}</strong><span className="text-dim">{t('pick.noneHint')}</span></p>
            </div>
          )}
          {sections.map(s => (
            <section key={s.key} className="mb-1">
              {(sections.length > 1 || !category) && <h2 className="px-3 pb-1 pt-2 text-sm font-bold text-dim">{s.name}</h2>}
              <ul>
                {s.items.map(i => {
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
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
