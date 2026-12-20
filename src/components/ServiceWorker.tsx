'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { asset } from '@/lib/url'

/** Turns on src/sw/sw.js, for use without internet. Not in `npm run dev`, where saved files would hide changes. */
export default function ServiceWorker() {
  const pathname = usePathname()
  useEffect(() => { navigator.serviceWorker?.controller?.postMessage({ type: 'page', path: asset(pathname) }) }, [pathname])
  useEffect(() => {
    // Not in a frame on another website: it would fill the device of people who never came to this site
    if (process.env.NODE_ENV !== 'production' || window.top !== window || !('serviceWorker' in navigator)) return
    const first = !navigator.serviceWorker.controller
    const start = () => navigator.serviceWorker.register(asset('/sw.js'), { scope: asset('/') }).then(() => navigator.serviceWorker.ready).then(r => {
      if (first) r.active?.postMessage({ type: 'seen', urls: performance.getEntriesByType('resource').map(e => e.name) })
    }).catch(() => {}) // the site works without it
    // After the page itself, so that it does not slow down the first visit
    if (document.readyState === 'complete') { start(); return }
    addEventListener('load', start, { once: true })
    return () => removeEventListener('load', start)
  }, [])
  return null
}
