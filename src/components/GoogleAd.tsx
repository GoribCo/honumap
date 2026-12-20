'use client'

import { useEffect, useRef } from 'react'
import config from '@/config'
import { useI18n } from './I18n'

declare global { interface Window { adsbygoogle?: unknown[] } }

/** One AdSense unit. Nothing at all, and no Google code, until the ids are set. Only on text pages, never over the map. */
export default function GoogleAd({ className = '' }: { className?: string }) {
  const { t } = useI18n()
  const ins = useRef<HTMLModElement>(null)
  const on = Boolean(config.ads.client && config.ads.slot)
  useEffect(() => {
    if (!on) return
    if (!document.getElementById('adsense')) {
      const s = Object.assign(document.createElement('script'), { id: 'adsense', async: true, crossOrigin: 'anonymous',
        src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.ads.client}` })
      document.head.append(s)
    }
    // Once for each unit (React may run effects twice in development)
    if (ins.current && !ins.current.dataset.asked) {
      ins.current.dataset.asked = '1'
      try { (window.adsbygoogle ??= []).push({}) } catch { /* ad blocked: nothing to do */ }
    }
  }, [on])
  if (!on) return null
  return (
    <aside className={`ad ${className}`}>
      <p className="mb-1.5 text-sm text-dim">{t('ad.label')}</p>
      <ins ref={ins} className="adsbygoogle block" data-ad-client={config.ads.client} data-ad-slot={config.ads.slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  )
}
