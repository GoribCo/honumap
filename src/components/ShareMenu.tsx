'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useI18n } from './I18n'
import { shareText } from '@/lib/share'
import { asset } from '@/lib/url'

/** What to do with the map on the screen: send the link, save a picture, or put it on another website. */
export default function ShareMenu({ title, onMessage, onPicture }: { title: string; onMessage: (m: string) => void; onPicture: () => Promise<void> }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key) }
  }, [open])

  const link = async () => { const done = await shareText('', title, location.href); if (done) onMessage(t(`share.${done}`)) }
  const embed = () => {
    const name = title.replace(/[&"<>]/g, '')
    setCode(`<iframe src="${location.origin}${asset(`/${lang}/embed/`)}${location.search.replaceAll('&', '&amp;')}" title="${name}" width="100%" height="450" style="border:0;border-radius:12px" loading="lazy"></iframe>`)
    dialog.current?.showModal()
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); onMessage(t('share.codeCopied')); dialog.current?.close() } catch { dialog.current?.querySelector('textarea')?.select() }
  }
  const row = (icon: 'share' | 'picture' | 'code', text: string, run: () => void) => (
    <li><button type="button" onClick={() => { setOpen(false); run() }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start hover:bg-soft"><Icon name={icon} size={18} />{text}</button></li>
  )
  return (
    <div ref={root} className="relative shrink-0 md:ms-auto">
      <button type="button" aria-expanded={open} aria-label={t('share.button')} onClick={() => setOpen(o => !o)} className="flex min-h-10 items-center gap-2 rounded-lg bg-fill px-3 font-bold text-white hover:opacity-90"><Icon name="share" size={18} /><span className="max-sm:sr-only">{t('share.button')}</span></button>
      {open && (
        <ul className="card pop absolute end-0 z-20 w-64 p-1.5 max-md:bottom-full max-md:mb-2 md:top-full md:mt-2">
          {row('share', t('share.link'), link)}
          {row('picture', t('share.picture'), () => void onPicture())}
          {row('code', t('share.embed'), embed)}
        </ul>
      )}
      <dialog ref={dialog} aria-label={t('share.embed')} onClick={e => e.target === e.currentTarget && e.currentTarget.close()} className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-xl bg-page p-5 text-ink shadow-2xl backdrop:bg-black/40">
        <div className="flex items-start justify-between gap-3"><h2 className="text-2xl font-bold">{t('share.embed')}</h2><button type="button" className="icon-button -me-2 -mt-2" aria-label={t('nav.close')} onClick={() => dialog.current?.close()}><Icon name="close" /></button></div>
        <p className="my-2">{t('share.embedHow')}</p>
        <textarea readOnly rows={6} value={code} aria-label={t('share.embed')} onFocus={e => e.target.select()} className="w-full resize-none rounded-lg border border-line bg-soft p-3 font-mono text-sm" />
        <button type="button" onClick={copy} className="mt-2 min-h-11 rounded-lg bg-fill px-5 font-bold text-white hover:opacity-90">{t('share.copyCode')}</button>
      </dialog>
    </div>
  )
}
