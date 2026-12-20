'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from './Icon'
import Picker from './Picker'
import { rememberMap } from './MapLink'
import SiteMenu from './SiteMenu'
import OwnAdCard from './OwnAdCard'
import WorldMap, { type Camera, type MapHandle } from './WorldMap'
import { useI18n } from './I18n'
import { asset } from '@/lib/url'
import { COLORS, type Bounds, type Category, type Item, type OwnAd } from '@/lib/types'

/** A chosen item keeps its colour while others come and go. */
interface Pick { id: string; slot: number }

const toPicks = (ids: string[]) => ids.map((id, slot) => ({ id, slot }))
const union = (list: Bounds[]): Bounds => list.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])

/** The map with everything on it. What is shown and where is in the address: /?show=bangla,arabic&zoom=4&at=23.7,90.4 */
export default function MapApp({ site, home, items, categories, ads }: {
  site: { name: string; start: string[]; max: number }; home: string; items: Item[]; categories: Category[]; ads: OwnAd[]
}) {
  const { t } = useI18n()
  const [picks, setPicks] = useState<Pick[]>([])
  const [active, setActive] = useState('')
  const [camera, setCamera] = useState<Camera | null>()
  const [folded, setFolded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [broken, setBroken] = useState(false)
  const [message, setMessage] = useState('')
  const handle = useRef<MapHandle>(null)
  const last = useRef<Camera>(null)
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items])

  // The address is read once, after the first render: the static HTML is the same for every address
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const ids = [...new Set((q.get('show')?.split(',') ?? site.start).filter(id => byId.has(id)))].slice(0, site.max)
    const [lat, lng] = (q.get('at') ?? '').split(',').map(Number)
    const zoom = Number(q.get('zoom'))
    const at = q.has('at') && Math.abs(lat) <= 85 && Math.abs(lng) <= 180
    setPicks(toPicks(ids))
    setActive(ids.at(-1) ?? '')
    setFolded(innerWidth < 768)
    const from = at ? { center: [lng, lat] as [number, number], zoom: zoom >= 1 && zoom <= 14 ? zoom : 4 } : null
    last.current = from
    setCamera(from)
  }, [byId, site])

  const write = useCallback((list: Pick[]) => {
    const c = last.current
    const at = c ? `&zoom=${+c.zoom.toFixed(1)}&at=${c.center[1].toFixed(2)},${c.center[0].toFixed(2)}` : ''
    history.replaceState(history.state, '', `${location.pathname}?show=${list.map(p => p.id).join(',')}${at}`)
    rememberMap(location.search)
  }, [])
  const picksNow = useRef(picks)
  useEffect(() => { picksNow.current = picks; if (camera !== undefined) write(picks) }, [picks, camera, write])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(timer)
  }, [message])

  const toggle = (id: string) => {
    if (picks.some(p => p.id === id)) {
      const rest = picks.filter(p => p.id !== id)
      setPicks(rest)
      if (active === id) setActive(rest.at(-1)?.id ?? '')
      return
    }
    if (picks.length >= site.max) return setMessage(t('map.full', { n: site.max }))
    const slot = COLORS.findIndex((_, i) => !picks.some(p => p.slot === i))
    setPicks([...picks, { id, slot }])
    setActive(id)
    handle.current?.fit(byId.get(id)!.bounds)
  }

  const share = async () => {
    write(picks)
    const url = location.href
    // The share sheet of phones; on computers the link is copied
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { return await navigator.share({ title: `${picks.map(p => byId.get(p.id)!.name).join(', ')} | ${site.name}`, url }) } catch (e) { if ((e as Error).name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(url); setMessage(t('share.copied')) } catch { setMessage(t('share.failed')) }
  }

  const shown = useMemo(() => picks.map(p => ({ item: byId.get(p.id)!, color: COLORS[p.slot] })), [picks, byId])
  const item = byId.get(active)
  const color = shown.find(s => s.item.id === active)?.color

  return (
    <div className="fixed inset-x-0 top-0 bottom-(--bar) overflow-hidden bg-soft">
      {camera !== undefined && !broken && (
        <WorldMap shown={shown} start={camera} label={t('map.label')} onBusy={setBusy} onBroken={() => setBroken(true)}
          onFail={i => { setMessage(t('map.failed', { name: i.name })); setPicks(ps => ps.filter(p => p.id !== i.id)) }}
          onPick={setActive} onMove={c => { last.current = c; write(picksNow.current) }}
          onReady={h => { handle.current = h; if (!camera && picksNow.current.length) h.fit(union(picksNow.current.map(p => byId.get(p.id)!.bounds))) }} />
      )}
      {broken && <p className="absolute inset-x-6 top-1/2 text-center text-lg">{t('map.noWebgl')} <Link className="link" href={`${items[0].url.split('/').slice(0, 2).join('/')}/all/`}>{t('nav.browse')}</Link></p>}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 ps-[max(0.75rem,env(safe-area-inset-left))] pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <Picker items={items} categories={categories} shown={shown.map(s => ({ id: s.item.id, color: s.color }))} onToggle={toggle}
          menu={<>
            <SiteMenu siteName={site.name} home={home} />
            <span className="hidden items-center gap-2 pe-2 md:flex"><img src={asset('/logo.svg')} alt="" width="34" height="34" /><h1 className="text-xl font-bold">{site.name}</h1></span>
            <img src={asset('/logo.svg')} alt={site.name} width="32" height="32" className="md:hidden" />
          </>} />
      </div>

      <div className="absolute end-[max(0.75rem,env(safe-area-inset-right))] top-32 z-10 flex flex-col gap-2 md:top-3">
        <div className="card hidden flex-col md:flex">
          <button type="button" className="icon-button" aria-label={t('map.zoomIn')} onClick={() => handle.current?.zoomBy(1)}><Icon name="plus" /></button>
          <button type="button" className="icon-button" aria-label={t('map.zoomOut')} onClick={() => handle.current?.zoomBy(-1)}><Icon name="minus" /></button>
        </div>
        <button type="button" className="card icon-button" aria-label={t('map.locate')} onClick={() =>
          navigator.geolocation?.getCurrentPosition(p => handle.current?.goTo([p.coords.longitude, p.coords.latitude], 6), () => {})}><Icon name="locate" /></button>
      </div>

      {/* What is on the map, and the chosen one in detail. At the bottom on phones, on the left on big screens */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 md:inset-x-auto md:bottom-4 md:start-[max(0.75rem,env(safe-area-inset-left))] md:top-20 md:w-80 lg:bottom-8 lg:w-90">
        <section aria-label={item?.name ?? t('map.shown')} className="card pointer-events-auto flex max-h-[55dvh] flex-col rounded-b-none md:max-h-full md:rounded-b-xl">
          {/* Big screens: names use the whole width and Share follows the last one. Phones: names scroll beside Share.
              A very long name is shortened, so that its remove button always stays in view */}
          <div className="flex items-center gap-2 border-b border-line p-2 md:flex-wrap md:gap-1.5">
            <ul aria-label={t('map.shown')} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto md:contents">
              {!shown.length && <li className="px-2 py-1.5 text-dim">{t('map.empty')}</li>}
              {shown.map(s => (
                <li key={s.item.id} className={`flex max-w-[80%] shrink-0 items-center md:max-w-full rounded-full border ${s.item.id === active ? 'border-ink' : 'border-line'}`}>
                  <button type="button" aria-pressed={s.item.id === active} onClick={() => setActive(s.item.id)} title={s.item.name} className="flex min-h-9 min-w-0 pointer-coarse:min-h-11 items-center gap-2 ps-3 pe-1">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} /><span className="truncate">{s.item.name}</span>
                  </button>
                  <button type="button" aria-label={t('map.remove', { name: s.item.name })} onClick={() => toggle(s.item.id)} className="flex h-9 w-8 pointer-coarse:h-11 pointer-coarse:w-11 shrink-0 items-center justify-center rounded-full hover:bg-soft"><Icon name="close" size={14} /></button>
                </li>
              ))}
            </ul>
            {shown.length > 0 && <button type="button" onClick={share} className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-fill px-3 font-bold text-white hover:opacity-90 md:ms-auto"><Icon name="share" size={18} /><span className="max-sm:sr-only">{t('share.button')}</span></button>}
          </div>

          {item && (
            <div className="overflow-y-auto overscroll-contain p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold leading-tight">{item.name}</h2>
                  {item.localName && item.localName !== item.name && <p className="text-dim">{item.localName}</p>}
                </div>
                <button type="button" className="icon-button -my-1" aria-label={t('item.zoom')} title={t('item.zoom')} onClick={() => handle.current?.fit(item.bounds)}><Icon name="frame" /></button>
                <button type="button" className="icon-button -my-1 md:hidden" aria-expanded={!folded} aria-label={t(folded ? 'panel.unfold' : 'panel.fold')} onClick={() => setFolded(f => !f)}><Icon name="down" className={folded ? 'rotate-180' : ''} /></button>
              </div>
              <div className="mt-3">
                <ul aria-label={t('item.legend')} className="space-y-1">
                  {item.tiers.map(tier => (
                    <li key={tier} className="flex items-center gap-2.5">
                      <span className="relative h-4 w-6 shrink-0 overflow-hidden rounded border" style={{ borderColor: color }}><span className="absolute inset-0" style={{ background: color, opacity: tier === 'official' ? 0.2 : 0.55 }} /></span>
                      {t(`tier.${tier}`)}
                    </li>
                  ))}
                </ul>
                <div className={folded ? 'max-md:hidden' : ''}>
                  <p className="mt-3 leading-relaxed">{item.intro}</p>
                  {item.facts.map(f => <p key={f.label} className="mt-3"><span className="block text-sm text-dim">{f.label}</span><strong>{f.value}</strong></p>)}
                  {item.places.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm text-dim">{t('item.places')}</p>
                      <ul className="-mx-2">{item.places.map(p => <li key={p.name}><button type="button" className="min-h-9 pointer-coarse:min-h-11 w-full rounded-lg px-2 text-start hover:bg-soft" onClick={() => handle.current?.goTo([p.at[1], p.at[0]], 8)}>{p.name}</button></li>)}</ul>
                    </div>
                  )}
                  <p className="mt-3"><Link href={item.url} className="link font-bold">{t('item.more')}</Link></p>
                  <OwnAdCard ads={ads} category={item.category} className="mt-5" />
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <div role="status" className="pointer-events-none absolute inset-x-0 top-36 z-30 flex justify-center px-6 md:top-20">
        {(message || busy) && <p className="pop rounded-full bg-ink px-5 py-2.5 text-center text-page shadow-lg">{message || t('map.loading')}</p>}
      </div>
    </div>
  )
}
