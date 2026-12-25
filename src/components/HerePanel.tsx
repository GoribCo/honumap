'use client'

import { useEffect, useState } from 'react'
import Icon from './Icon'
import { useI18n } from './I18n'
import { colOf, covers, rowOf, type Grid } from '@/lib/grid'
import type { Category, Item } from '@/lib/types'
import { countryAt, countryName } from '@/lib/place'
import { asset } from '@/lib/url'

let grid: Promise<Grid> | undefined
const loadGrid = () => (grid ??= fetch(asset('/here.json')).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).catch(e => { grid = undefined; throw e }))

/** "What is here?": everything of the site that is found around one place. */
export default function HerePanel({ at, near, items, categories, shown, onToggle, onClose }: {
  at: [lng: number, lat: number]; near: string /* the next town, or '' */; items: Item[]; categories: Category[]; shown: { id: string; color: string }[]; onToggle: (id: string) => void; onClose: () => void
}) {
  const { t, lang } = useI18n()
  const [data, setData] = useState<Grid | null>()
  useEffect(() => {
    let gone = false
    loadGrid().then(g => { if (!gone) setData(g) }, () => { if (!gone) setData(null) })
    return () => { gone = true }
  }, [at])
  const [country, setCountry] = useState('')
  useEffect(() => {
    let gone = false
    setCountry('')
    countryAt(at).then(c => { if (!gone) setCountry(c) }, () => {}) // without it, the coordinates are still there
    return () => { gone = true }
  }, [at])
  const land = country === 'sea' || country === 'disputed' ? t(`here.${country}`) : country && countryName(country, lang)
  const place = [land, near && t('here.near', { name: near })].filter(Boolean).join(', ')
  const [lng, lat] = at
  const row = rowOf(lat), col = colOf(lng)
  const here = data ? items.flatMap(item => {
    const main = covers(data[item.id]?.main, row, col)
    return main || covers(data[item.id]?.weak, row, col) ? [{ item, weak: !main }] : []
  }) : []
  const degrees = (n: number, plus: string, minus: string) => `${Math.abs(n).toLocaleString(lang, { maximumFractionDigits: 1 })}° ${t(n < 0 ? minus : plus)}`

  return (
    <section aria-label={t('here.title')} className="card pointer-events-auto flex max-h-[55dvh] flex-col rounded-b-none md:max-h-full md:rounded-b-xl">
      <div className="flex items-center gap-2 border-b border-line py-2 ps-4 pe-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold leading-tight">{t('here.title')}</h2>
          {place && <p className="font-bold">{place}</p>}
          <p className="text-sm text-dim">{degrees(lat, 'here.north', 'here.south')}, {degrees(lng, 'here.east', 'here.west')}</p>
        </div>
        <button type="button" className="icon-button" aria-label={t('nav.close')} onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 pb-4 pt-3" aria-live="polite">
        {data === undefined && <p>{t('map.loading')}</p>}
        {data === null && <p>{t('here.failed')}</p>}
        {data && !here.length && <p>{t('here.none')}</p>}
        {categories.map(c => {
          const list = here.filter(h => h.item.category === c.id)
          if (!list.length) return null
          return (
            <section key={c.id} className="mb-3">
              <h3 className="mb-1.5 text-sm font-bold text-dim">{c.name} <span className="font-normal">{list.length.toLocaleString(lang)}</span></h3>
              <ul className="flex flex-wrap gap-1.5">
                {list.map(({ item, weak }) => {
                  const on = shown.find(s => s.id === item.id)
                  return (
                    <li key={item.id}>
                      <button type="button" aria-pressed={!!on} onClick={() => onToggle(item.id)} className={`flex min-h-9 items-center gap-2 rounded-full border px-3 text-start pointer-coarse:min-h-11 ${on ? 'border-ink' : 'border-line hover:bg-soft'}`}>
                        {on && <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: on.color }} />}
                        <span>{item.name}{weak && <span className="text-sm text-dim"> · {t('here.official')}</span>}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        {here.length > 0 && <p className="mt-4 text-sm leading-relaxed text-dim">{t('here.note')}</p>}
      </div>
    </section>
  )
}
