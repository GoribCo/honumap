'use client'

import { useEffect, useState } from 'react'
import { asset } from '@/lib/url'
import type { OwnAd } from '@/lib/types'
import { useI18n } from './I18n'

/** One of the site's own ads for `category`: a picture, a sentence and a button. Several ads take turns by day. */
export default function OwnAdCard({ ads, category, className = '' }: { ads: OwnAd[]; category: string; className?: string }) {
  const { t } = useI18n()
  const [ad, setAd] = useState<OwnAd>()
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA')
    const now = ads.filter(a => (!a.categories.length || a.categories.includes(category)) && (!a.from || a.from <= today) && (!a.until || a.until >= today))
    setAd(now[Math.floor(Date.now() / 864e5) % (now.length || 1)])
  }, [ads, category])
  if (!ad) return null
  return (
    <aside className={className}>
      <p className="mb-1.5 text-sm text-dim">{t('ad.label')}</p>
      {/* rel="sponsored": Google asks for it on paid links */}
      <a href={ad.link} target="_blank" rel="sponsored noopener" className="group block overflow-hidden rounded-lg border border-line">
        <img src={asset(`/ads/${ad.image}`)} alt={ad.title} loading="lazy" className="aspect-video w-full object-cover" />
        <span className="block p-3">
          <strong className="block leading-snug">{ad.title}</strong>
          {ad.text && <span className="mt-0.5 block text-dim">{ad.text}</span>}
          {ad.button && <span className="mt-2.5 inline-block rounded-lg bg-fill px-4 py-1.5 font-bold text-white group-hover:opacity-90">{ad.button}</span>}
        </span>
      </a>
    </aside>
  )
}
