'use client'

import { useSyncExternalStore } from 'react'

/** The browser's offer to install the site as an app. A script in Document.tsx keeps it, because it can come before React. */
interface InstallPrompt extends Event { prompt: () => Promise<unknown> }
declare global { interface Window { installPrompt?: InstallPrompt | null } }

export type Install = '' | 'button' | 'ios'

const read = (): Install => {
  if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return '' // it is the app already
  if (window.installPrompt) return 'button'
  // Apple has no such offer, only its Share menu. iPads call themselves Macs, but Macs have no touch screen
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1) ? 'ios' : ''
}
const subscribe = (changed: () => void) => { addEventListener('installchange', changed); return () => removeEventListener('installchange', changed) }
export const useInstall = () => useSyncExternalStore(subscribe, read, () => '' as Install)

export async function install() {
  const offer = window.installPrompt
  window.installPrompt = null // can be used once
  await offer?.prompt()
  dispatchEvent(new Event('installchange'))
}
