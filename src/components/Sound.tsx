'use client'

import { useEffect, useRef, useState } from 'react'
import { asset } from '@/lib/url'
import type { Sound as SoundData } from '@/lib/types'
import Icon from './Icon'
import { useI18n } from './I18n'

/** A button that plays one word in the language, with the name of who speaks and the license. The file is loaded on the first click. */
export default function Sound({ sound, className = '' }: { sound: SoundData; className?: string }) {
  const { t } = useI18n()
  const audio = useRef<HTMLAudioElement>(null)
  const [state, setState] = useState<'' | 'playing' | 'failed'>('')
  useEffect(() => () => audio.current?.pause(), [])
  const play = () => {
    audio.current ??= Object.assign(new Audio(asset(`/sounds/${sound.id}.mp3`)), { onended: () => setState('') })
    audio.current.currentTime = 0
    setState('playing')
    audio.current.play().catch(() => { audio.current = null; setState('failed') })
  }
  return (
    <div className={className}>
      <button type="button" onClick={play} className="flex min-h-12 w-full max-w-md items-center gap-3 rounded-lg bg-soft px-3 py-2 text-start hover:bg-line">
        <Icon name="sound" className={`shrink-0 text-leaf ${state === 'playing' ? 'animate-pulse' : ''}`} />
        <span className="min-w-0"><bdi className="block text-lg font-bold leading-snug">{sound.says}</bdi><span className="block text-sm leading-snug text-dim">{sound.means || t('sound.hello')}</span></span>
        <span className="sr-only">{t('sound.play')}</span>
      </button>
      {state === 'failed' && <p role="status" className="mt-1 text-bad-text">{t('sound.failed')}</p>}
      <p className="mt-1 text-sm leading-snug text-dim">{t('sound.voice')}: <a href={sound.page} rel="noopener" className="underline underline-offset-2">{sound.author}</a>, <a href={sound.licenseUrl} rel="noopener license" className="underline underline-offset-2">{sound.license}</a></p>
    </div>
  )
}
