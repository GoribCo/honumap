'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useI18n } from './I18n'

/** The year that the map shows, for things with borders that changed. ▶ lets the time run. */
export default function TimeSlider({ from, to, year, onYear }: { from: number; to: number; year: number; onYear: (y: number) => void }) {
  const { t, lang } = useI18n()
  const [running, setRunning] = useState(false)
  const now = useRef({ year, onYear })
  useEffect(() => { now.current = { year, onYear } })
  useEffect(() => {
    if (!running) return
    const step = Math.max(1, Math.round((to - from) / 100)) // about 12 seconds from the first to the last year
    const timer = setInterval(() => {
      const next = Math.min(to, now.current.year + step)
      now.current.onYear(next)
      if (next === to) setRunning(false)
    }, 120)
    return () => clearInterval(timer)
  }, [running, from, to])
  const name = (y: number) => t(y < 0 ? 'time.bce' : 'time.ce', { year: new Intl.NumberFormat(lang, { useGrouping: false }).format(Math.abs(y)) })
  return (
    <div className="flex items-center gap-2 border-b border-line py-1.5 ps-1.5 pe-4">
      <button type="button" className="icon-button" aria-label={t(running ? 'time.stop' : 'time.run')} onClick={() => { if (!running && year >= to) onYear(from); setRunning(r => !r) }}><Icon name={running ? 'pause' : 'run'} /></button>
      <input type="range" min={from} max={to} value={year} aria-label={t('time.year')} aria-valuetext={name(year)} onChange={e => { setRunning(false); onYear(Number(e.target.value)) }} className="h-11 min-w-0 flex-1 cursor-pointer accent-fill" />
      <output className="w-24 text-end font-bold tabular-nums">{name(year)}</output>
    </div>
  )
}
