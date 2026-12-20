'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import Icon from './Icon'
import { useI18n } from './I18n'
import type { Shown } from './WorldMap'
import type { Tour } from '@/lib/types'

/** One stop of a tour: what to see, and the way to the next stop. The map moves by itself. */
export default function TourPanel({ tour, step, shown, slider, onStep, onClose }: { tour: Tour; step: number; shown: Shown[]; slider: React.ReactNode; onStep: (n: number) => void; onClose: () => void }) {
  const { t, lang } = useI18n()
  const number = (n: number) => n.toLocaleString(lang)
  const stop = tour.steps[step]
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }); heading.current?.parentElement?.scrollTo({ top: 0 }) }, [step])
  const last = step === tour.steps.length - 1
  const button = 'flex min-h-11 items-center justify-center rounded-lg px-4 font-bold'
  return (
    <section aria-label={tour.name} className="card pointer-events-auto flex max-h-[55dvh] flex-col rounded-b-none md:max-h-full md:rounded-b-xl">
      <div className="flex items-center gap-2 border-b border-line py-1.5 ps-4 pe-2">
        <p className="min-w-0 flex-1 truncate text-dim">{tour.name} · {number(step + 1)}/{number(tour.steps.length)}</p>
        <button type="button" className="icon-button" aria-label={t('tour.close')} title={t('tour.close')} onClick={onClose}><Icon name="close" /></button>
      </div>
      {slider}
      <div className="overflow-y-auto overscroll-contain px-4 pt-3">
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold leading-tight outline-none">{stop.title}</h2>
        <p className="mt-2 leading-relaxed">{stop.text}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {shown.map(s => <li key={s.item.id}><Link href={s.item.url} className="flex min-h-9 items-center gap-2 underline-offset-4 hover:underline"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />{s.item.name}</Link></li>)}
        </ul>
      </div>
      <div className="flex justify-between gap-2 p-3">
        <button type="button" disabled={!step} onClick={() => onStep(step - 1)} className={`${button} border border-line hover:bg-soft disabled:invisible`}>{t('tour.back')}</button>
        {last ? <Link href={`/${lang}/tours/`} className={`${button} bg-fill text-white hover:opacity-90`}>{t('tour.others')}</Link>
          : <button type="button" onClick={() => onStep(step + 1)} className={`${button} bg-fill text-white hover:opacity-90`}>{t('tour.next')}</button>}
      </div>
    </section>
  )
}
