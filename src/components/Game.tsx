'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import type { BrowseItem } from './Browse'
import Icon from './Icon'
import { useI18n } from './I18n'
import { shareText } from '@/lib/share'
import type { Category } from '@/lib/types'
import { asset } from '@/lib/url'

const ROUNDS = 5
const KEY = 'game' // the result of today's game
interface Question { answer: BrowseItem; options: BrowseItem[] }

/** Numbers from 0 to 1 that only look like chance: the same seed gives everybody the same game. */
function dice(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const mix = <T,>(list: T[], next: () => number) => list.map(x => [next(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])

/** Each round shows the map of one thing and four names of the same type. */
function makeGame(items: BrowseItem[], seed: string, category: string): Question[] {
  const next = dice(seed)
  // By id and not by name, so that the game is the same in every language
  const all = [...items].sort((a, b) => (a.id < b.id ? -1 : 1))
  const types = mix([...new Set(all.map(i => i.category))].filter(c => !category || c === category), next)
  const used = new Set<string>()
  return Array.from({ length: ROUNDS }, (_, round) => {
    const type = types[round % types.length]
    const answer = mix(all.filter(i => i.category === type && !used.has(i.id)), next)[0] ?? all.find(i => i.category === type)!
    used.add(answer.id)
    return { answer, options: mix([answer, ...mix(all.filter(i => i.category === type && i.id !== answer.id), next).slice(0, 3)], next) }
  })
}

/** "Guess the map": today's game, the same for everybody, and practice with a type of one's own choice. */
export default function Game({ items, categories, siteName, url }: { items: BrowseItem[]; categories: Category[]; siteName: string; url: string }) {
  const { t, lang } = useI18n()
  const [today, setToday] = useState('')
  const [done, setDone] = useState<boolean[]>() // today's result, from an earlier visit
  const [game, setGame] = useState<{ seed: string; category: string; daily: boolean }>()
  const [answers, setAnswers] = useState<string[]>([])
  const [round, setRound] = useState(0)
  const [message, setMessage] = useState('')
  const top = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const day = new Date().toLocaleDateString('en-CA')
    setToday(day)
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? ''); if (s.day === day) setDone(s.result) } catch {}
  }, [])
  const questions = useMemo(() => (game ? makeGame(items, game.seed, game.category) : []), [game, items])
  const number = (n: number) => n.toLocaleString(lang)

  const start = (category: string, daily: boolean) => { setGame({ seed: daily ? today : String(Math.random()), category, daily }); setAnswers([]); setRound(0); setMessage('') }
  const question = questions[round]
  const given = answers[round]
  const result = questions.map((q, i) => answers[i] === q.answer.id)
  const finished = !!game && round === ROUNDS
  const typeName = (id: string) => categories.find(c => c.id === id)!.name

  const answer = (id: string) => {
    if (given) return
    const list = [...answers, id]
    setAnswers(list)
    if (game!.daily && list.length === ROUNDS) {
      const r = questions.map((q, i) => list[i] === q.answer.id)
      setDone(r)
      try { localStorage.setItem(KEY, JSON.stringify({ day: today, result: r })) } catch {}
    }
  }
  const next = () => { setRound(r => r + 1); top.current?.focus(); scrollTo({ top: 0 }) }
  const share = async (r: boolean[]) => {
    const done = await shareText(`${siteName} ${new Date().toLocaleDateString(lang, { day: 'numeric', month: 'long' })}: ${number(r.filter(Boolean).length)}/${number(ROUNDS)}\n${r.map(x => (x ? '🟩' : '🟥')).join('')}\n${url}`)
    if (done) setMessage(t(done === 'copied' ? 'game.copied' : 'share.failed'))
  }

  const button = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 font-bold'
  const score = (r: boolean[], daily: boolean) => {
    const right = r.filter(Boolean).length
    return (
      <div className="rounded-xl border border-line p-5">
        <p className="flex items-center gap-4">
          <img src={asset('/logo.svg')} alt={t('nav.logo', { site: siteName })} width="72" height="72" />
          <span><strong className="block font-head text-3xl">{t('game.score', { n: number(right), all: number(ROUNDS) })}</strong>{t(right === ROUNDS ? 'game.all' : right >= 3 ? 'game.good' : 'game.poor')}</span>
        </p>
        <p className="mt-3 flex gap-1.5" aria-hidden>{r.map((x, i) => <span key={i} className={`flex h-8 w-8 items-center justify-center rounded-md text-white ${x ? 'bg-fill' : 'bg-bad'}`}><Icon name={x ? 'check' : 'close'} size={16} /></span>)}</p>
        {daily && <button type="button" onClick={() => share(r)} className={`${button} mt-4 bg-fill text-white hover:opacity-90`}><Icon name="share" size={18} />{t('game.share')}</button>}
        <p role="status" className="mt-2">{message}</p>
      </div>
    )
  }

  if (question) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-dim">{t('game.round', { n: number(round + 1), all: number(ROUNDS) })} · {typeName(question.answer.category)}</p>
        <h1 ref={top} tabIndex={-1} className="mb-4 text-3xl font-bold outline-none">{t('game.question')}</h1>
        <img key={question.answer.id} src={asset(`/picture/${question.answer.id}.webp`)} alt={t('game.picture')} width="1200" height="630" className="w-full rounded-xl border border-line" />
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {question.options.map(o => {
            const right = o.id === question.answer.id
            const look = !given ? 'border-line hover:bg-soft' : right ? 'border-fill bg-fill font-bold text-white' : o.id === given ? 'border-bad bg-bad text-white' : 'border-line text-dim'
            return (
              <li key={o.id}>
                <button type="button" aria-disabled={!!given} onClick={() => answer(o.id)} className={`flex min-h-13 w-full items-center justify-between gap-3 rounded-lg border-2 px-4 py-2 text-start text-lg leading-snug ${look}`}>
                  {o.name}{given && (right || o.id === given) && <Icon name={right ? 'check' : 'close'} />}
                </button>
              </li>
            )
          })}
        </ul>
        <div ref={el => { if (el && given) el.scrollIntoView({ block: 'nearest' }) }} className="mt-4 min-h-28 scroll-mb-[calc(var(--bar)+0.5rem)]" role="status">
          {given && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-lg">{t(given === question.answer.id ? `game.right${round % 3}` : `game.wrong${round % 3}`, { name: question.answer.name })} <Link href={question.answer.url} target="_blank" className="link">{t('item.more')}</Link></p>
              <button type="button" onClick={next} className={`${button} bg-fill text-white hover:opacity-90 max-sm:w-full`}>{t(round + 1 === ROUNDS ? 'game.result' : 'game.next')}</button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 ref={top} tabIndex={-1} className="mb-2 text-4xl font-bold outline-none">{t('game.title')}</h1>
      <p className="mb-6 text-lg">{t('game.intro')}</p>
      {finished && score(result, game.daily)}
      {!finished && done && <><h2 className="mb-2 text-xl font-bold">{t('game.today')}</h2>{score(done, true)}</>}
      {!done && today && <button type="button" onClick={() => start('', true)} className={`${button} w-full bg-fill text-xl text-white hover:opacity-90 sm:w-auto`}>{t('game.playToday')}</button>}
      <h2 className="mb-2 mt-8 text-2xl font-bold">{t('game.practice')}</h2>
      {done && <p className="mb-3 text-dim">{t('game.tomorrow')}</p>}
      <div className="flex flex-wrap gap-2">
        {[{ id: '', name: t('pick.all'), count: 99 }, ...categories].filter(c => c.count > ROUNDS).map(c => (
          <button key={c.id} type="button" onClick={() => start(c.id, false)} className="min-h-11 rounded-full border border-line px-4 hover:bg-soft">{c.name}</button>
        ))}
      </div>
    </div>
  )
}
