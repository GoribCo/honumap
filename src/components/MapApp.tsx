'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import HerePanel from './HerePanel'
import Icon from './Icon'
import Picker from './Picker'
import { rememberMap } from './MapLink'
import { startHere } from '@/lib/startHere'
import SiteMenu from './SiteMenu'
import OwnAdCard from './OwnAdCard'
import WorldMap, { type Camera, type MapHandle } from './WorldMap'
import { useI18n } from './I18n'
import Heart from './Heart'
import TourPanel from './TourPanel'
import TimeSlider from './TimeSlider'
import Sound from './Sound'
import Photo from './Photo'
import ShareMenu from './ShareMenu'
import { savePicture } from '@/lib/picture'
import { asset } from '@/lib/url'
import { COLORS, type Bounds, type Category, type Item, type OwnAd, type Tour } from '@/lib/types'

/** A chosen item keeps its colour while others come and go. */
interface Pick { id: string; slot: number }

const toPicks = (ids: string[]) => ids.map((id, slot) => ({ id, slot }))
const union = (list: Bounds[]): Bounds => list.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])

/** The map with everything on it. What is shown and where is in the address: /?show=bangla,arabic&zoom=4&at=23.7,90.4 */
export default function MapApp({ site, home, items, categories, ads, tours, embed, intro }: {
  site: { name: string; title: string; start: string[]; max: number }; home: string; items: Item[]; categories: Category[]; ads: OwnAd[]; tours: Tour[]; embed?: boolean; intro?: React.ReactNode // in the menu
}) {
  const { t, lang } = useI18n()
  const [picks, setPicks] = useState<Pick[]>([])
  const [active, setActive] = useState('')
  const [camera, setCamera] = useState<Camera | null>()
  const [folded, setFolded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [broken, setBroken] = useState(false)
  const [message, setMessage] = useState('')
  const [here, setHere] = useState<[lng: number, lat: number] | null>(null)
  const [near, setNear] = useState('') // the town next to `here`
  const [tour, setTour] = useState<{ id: string; step: number } | null>(null)
  const guide = tour && tours.find(x => x.id === tour.id)
  const [wanted, setYear] = useState<number | null>(null)
  const handle = useRef<MapHandle>(null)
  const last = useRef<Camera>(null)
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items])

  // The address is read once, after the first render: the static HTML is the same for every address
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const trip = tours.find(x => x.id === q.get('tour'))
    if (trip) {
      const step = Math.min(trip.steps.length, Math.max(1, Number(q.get('step')) || 1)) - 1
      const s = trip.steps[step]
      setTour({ id: trip.id, step })
      setPicks(toPicks(s.show))
      last.current = { center: [s.at[1], s.at[0]], zoom: s.zoom - (innerWidth < 768 ? 1 : 0) }
      return setCamera(last.current)
    }
    // Without a link, the map starts with the language of the visitor's browser or place
    if (!q.has('show') && !embed) {
      let gone = false
      startHere().then(id => { if (!gone) begin(q, id && byId.has(id) ? [id] : site.start) })
      return () => { gone = true }
    }
    begin(q, q.get('show')?.split(',') ?? site.start)
  }, [byId, site, tours, embed])

  function begin(q: URLSearchParams, wanted: string[]) {
    const ids = [...new Set(wanted.filter(id => byId.has(id)))].slice(0, site.max)
    const [lat, lng] = (q.get('at') ?? '').split(',').map(Number)
    const zoom = Number(q.get('zoom'))
    const at = q.has('at') && Math.abs(lat) <= 85 && Math.abs(lng) <= 180
    setPicks(toPicks(ids))
    setActive(ids.at(-1) ?? '')
    setFolded(innerWidth < 768)
    if (q.get('year') && Number.isInteger(Number(q.get('year')))) setYear(Number(q.get('year')))
    const from = at ? { center: [lng, lat] as [number, number], zoom: zoom >= 1 && zoom <= 14 ? zoom : 4 } : null
    last.current = from
    setCamera(from)
  }

  // The credits of the base map stand on top of the panel on phones
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!panel.current) return
    const size = new ResizeObserver(([e]) => root.current?.style.setProperty('--panel', `${Math.round(e.contentRect.height)}px`))
    size.observe(panel.current)
    return () => size.disconnect()
  }, [])
  const yearNow = useRef<number | null>(null)
  const tourNow = useRef(tour)
  useEffect(() => { tourNow.current = tour }, [tour])
  const write = useCallback((list: Pick[]) => {
    const trip = tourNow.current
    if (trip) return history.replaceState(history.state, '', `${location.pathname}?tour=${trip.id}&step=${trip.step + 1}`)
    const c = last.current
    // Seen from far away, the place is rounded to 10 km: a shared link should not tell where somebody lives
    const digits = c && c.zoom >= 8 ? 2 : 1
    const at = c ? `&zoom=${+c.zoom.toFixed(1)}&at=${c.center[1].toFixed(digits)},${c.center[0].toFixed(digits)}` : ''
    history.replaceState(history.state, '', `${location.pathname}?show=${list.map(p => p.id).join(',')}${yearNow.current === null ? '' : `&year=${yearNow.current}`}${at}`)
    if (!embed) rememberMap(location.search)
  }, [embed])
  const picksNow = useRef(picks)
  useEffect(() => { picksNow.current = picks; if (camera !== undefined) write(picks) }, [picks, camera, write])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(timer)
  }, [message])

  const toggle = (id: string, move = true) => {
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
    setYear(byId.get(id)!.years?.start ?? wanted)
    if (move) handle.current?.fit(byId.get(id)!.bounds)
  }

  const goStep = (step: number) => {
    const s = guide!.steps[step]
    setTour({ id: guide!.id, step })
    setPicks(toPicks(s.show))
    handle.current?.goTo([s.at[1], s.at[0]], s.zoom - (innerWidth < 768 ? 1 : 0))
  }
  const endTour = () => { setTour(null); setActive(picks.at(-1)?.id ?? ''); setPicks([...picks]) }

  /** One thing by chance, alone on the map. */
  const surprise = () => {
    const rest = items.filter(i => !picks.some(p => p.id === i.id))
    const item = rest[Math.floor(Math.random() * rest.length)]
    if (!item) return
    setHere(null)
    setTour(null)
    setPicks(toPicks([item.id]))
    setActive(item.id)
    setYear(null)
    handle.current?.fit(item.bounds)
  }
  const locate = () => {
    const failed = () => setMessage(t('map.noPlace'))
    if (!navigator.geolocation) return failed()
    navigator.geolocation.getCurrentPosition(p => {
      const at: [number, number] = [p.coords.longitude, p.coords.latitude]
      handle.current?.goTo(at, 6)
      setHere(at)
    }, failed)
  }

  const title = `${picks.map(p => byId.get(p.id)!.name).join(', ')} | ${site.name}`
  const savePic = async () => {
    try {
      await savePicture(await handle.current!.picture(), shown.map(s => ({ name: s.item.years && year !== null ? `${s.item.name} (${t(year < 0 ? 'time.bce' : 'time.ce', { year: Math.abs(year).toLocaleString(lang, { useGrouping: false }) })})` : s.item.name, color: s.color })), title,
        [t('share.credits', { site: site.name, url: `${location.host}${asset('/')}` }), '© OpenMapTiles, © OpenStreetMap contributors, OpenFreeMap'], `honumap-${picks.map(p => p.id).join('-')}.png`)
    } catch { setMessage(t('share.pictureFailed')) }
  }

  const shown = useMemo(() => picks.map(p => ({ item: byId.get(p.id)!, color: COLORS[p.slot] })), [picks, byId])
  // The years of everything on the map whose borders change, and the one on show
  const timed = shown.flatMap(s => (s.item.years ? [s.item.years] : []))
  const span = timed.length ? { from: Math.min(...timed.map(y => y.from)), to: Math.max(...timed.map(y => y.to)) } : null
  const year = span ? Math.min(span.to, Math.max(span.from, wanted ?? timed.at(-1)!.start)) : null
  useEffect(() => { yearNow.current = year; if (camera !== undefined) { const timer = setTimeout(() => write(picksNow.current), 300); return () => clearTimeout(timer) } }, [year, camera, write])
  const item = byId.get(active)
  const color = shown.find(s => s.item.id === active)?.color

  return (
    <div ref={root} className={`${embed ? '' : 'has-panel '}fixed inset-x-0 top-0 overflow-hidden bg-soft ${embed ? 'bottom-0' : 'bottom-(--bar)'}`}>
      {camera !== undefined && !broken && (
        <WorldMap shown={shown} start={camera} label={t('map.label')} hereText={t('here.title')} here={here} year={year} framed={embed} onHere={embed ? () => {} : setHere} onNear={setNear} onBusy={setBusy} onBroken={() => setBroken(true)}
          onFail={i => { setMessage(t('map.failed', { name: i.name })); setPicks(ps => ps.filter(p => p.id !== i.id)) }}
          onPick={id => { setHere(null); setActive(id) }} onMove={c => { last.current = c; write(picksNow.current) }}
          onReady={h => { handle.current = h; const trip = tourNow.current; if (trip) { const s = tours.find(x => x.id === trip.id)!.steps[trip.step]; return h.goTo([s.at[1], s.at[0]], s.zoom - (innerWidth < 768 ? 1 : 0)) } if (!camera && picksNow.current.length) h.fit(union(picksNow.current.map(p => byId.get(p.id)!.bounds))) }} />
      )}
      {broken && <p className="absolute inset-x-6 top-1/2 text-center text-lg">{t('map.noWebgl')} <Link className="link" href={`${items[0].url.split('/').slice(0, 2).join('/')}/all/`}>{t('nav.browse')}</Link></p>}

      {embed ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start gap-2 p-2.5">
          <ul className="card flex flex-wrap gap-x-4 gap-y-1 px-3 py-2">
            {shown.map(s => <li key={s.item.id} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />{s.item.name}</li>)}
          </ul>
          <a href={`${asset(home)}?show=${picks.map(p => p.id).join(',')}`} target="_blank" rel="noopener" className="card pointer-events-auto ms-auto flex items-center gap-2 px-3 py-1.5 font-bold hover:bg-soft"><img src={asset('/logo.svg')} alt={t('nav.logo', { site: site.name })} width="26" height="26" />{t('share.openMap', { site: site.name })}</a>
        </div>
      ) : <>
      <h1 className="sr-only">{site.name}: {site.title}</h1>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 ps-[max(0.75rem,env(safe-area-inset-left))] pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <Picker items={items} categories={categories} shown={shown.map(s => ({ id: s.item.id, color: s.color }))} onToggle={id => { setHere(null); setTour(null); toggle(id) }}
          menu={<>
            <SiteMenu siteName={site.name} home={home}>{intro}</SiteMenu>
            <span className="hidden items-center gap-2 pe-2 md:flex"><img src={asset('/logo.svg')} alt={t('nav.logo', { site: site.name })} width="34" height="34" /><strong className="font-head text-xl">{site.name}</strong></span>
            <img src={asset('/logo.svg')} alt={t('nav.logo', { site: site.name })} width="32" height="32" className="md:hidden" />
          </>} />
      </div>

      <div className="absolute end-[max(0.75rem,env(safe-area-inset-right))] top-32 z-10 flex flex-col gap-2 md:top-3">
        <div className="card hidden flex-col md:flex">
          <button type="button" className="icon-button" aria-label={t('map.zoomIn')} onClick={() => handle.current?.zoomBy(1)}><Icon name="plus" /></button>
          <button type="button" className="icon-button" aria-label={t('map.zoomOut')} onClick={() => handle.current?.zoomBy(-1)}><Icon name="minus" /></button>
        </div>
        <button type="button" className="card icon-button" aria-label={t('map.locate')} title={t('map.locate')} onClick={locate}><Icon name="locate" /></button>
        <button type="button" className="card icon-button" aria-label={t('map.surprise')} title={t('map.surprise')} onClick={surprise}><Icon name="dice" /></button>
      </div>

      {/* What is on the map, and the chosen one in detail. At the bottom on phones, on the left on big screens */}
      <div ref={panel} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 md:inset-x-auto md:bottom-4 md:start-[max(0.75rem,env(safe-area-inset-left))] md:top-20 md:w-80 lg:bottom-8 lg:w-90">
        {here && <HerePanel at={here} near={near} items={items} categories={categories} shown={shown.map(s => ({ id: s.item.id, color: s.color }))} onToggle={id => toggle(id, false)} onClose={() => setHere(null)} />}
        {guide && !here && <TourPanel slider={span && <TimeSlider from={span.from} to={span.to} year={year!} onYear={setYear} />} tour={guide} step={tour.step} shown={shown} onStep={goStep} onClose={endTour} />}
        {!here && !guide && <section aria-label={item?.name ?? t('map.shown')} className="card pointer-events-auto flex max-h-[55dvh] flex-col rounded-b-none md:max-h-full md:rounded-b-xl">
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
            {shown.length > 0 && <ShareMenu title={title} onMessage={setMessage} onPicture={savePic} />}
          </div>

          {span && <TimeSlider from={span.from} to={span.to} year={year!} onYear={setYear} />}
          {item && (
            <div className="overflow-y-auto overscroll-contain p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold leading-tight">{item.name}</h2>
                  {item.localName && item.localName !== item.name && <p className="text-dim">{item.localName}</p>}
                  {item.risk && <p className="mt-1 flex items-start gap-1.5 font-bold text-bad-text"><Icon name="risk" size={18} className="mt-0.5" />{t(item.risk)}</p>}
                </div>
                <Heart id={item.id} className="-my-1 -me-2" />
                <button type="button" className="icon-button -my-1" aria-label={t('item.zoom')} title={t('item.zoom')} onClick={() => handle.current?.fit(item.bounds)}><Icon name="frame" /></button>
                <button type="button" className="icon-button -my-1 md:hidden" aria-expanded={!folded} aria-label={t(folded ? 'panel.unfold' : 'panel.fold')} onClick={() => setFolded(f => !f)}><Icon name="down" className={folded ? 'rotate-180' : ''} /></button>
              </div>
              <div className="mt-3">
                <ul aria-label={t('item.legend')} className="space-y-1">
                  {item.tiers.map(tier => (
                    <li key={tier} className="flex items-center gap-2.5">
                      <span className={`relative w-6 shrink-0 overflow-hidden rounded border ${tier === 'journey' ? 'h-1.5' : 'h-4'}`} style={{ borderColor: color }}><span className="absolute inset-0" style={{ background: color, opacity: tier === 'official' ? 0.2 : 0.55 }} /></span>
                      {t(`tier.${tier}`)}
                    </li>
                  ))}
                </ul>
                <div className={folded ? 'max-md:hidden' : ''}>
                  {item.sound && <Sound key={item.id} sound={item.sound} className="mt-3" />}
                  {item.photo && <Photo key={item.id} photo={item.photo} alt={item.name} label={t('item.photo')} className="mt-3" shape="aspect-[3/2] object-cover" />}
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
        </section>}
      </div>
      </>}

      <div role="status" className="pointer-events-none absolute inset-x-0 top-36 z-30 flex justify-center px-6 md:top-20">
        {(message || busy) && <p className="pop rounded-full bg-ink px-5 py-2.5 text-center text-page shadow-lg">{message || t('map.loading')}</p>}
      </div>
    </div>
  )
}
