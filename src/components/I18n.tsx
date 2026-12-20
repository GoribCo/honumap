'use client'

import { createContext, useContext, useMemo } from 'react'
import { translator } from '@/lib/i18n'
import type { Dict } from '@/lib/types'

/** The site language comes from the address (/bn/…), so the static HTML is already in the right language. */
const Ctx = createContext({ lang: 'en', languages: [] as { code: string; name: string }[], t: (k: string, _v?: Record<string, string | number>) => k })

export function I18nProvider({ lang, dict, languages, children }: { lang: string; dict: Dict; languages: { code: string; name: string }[]; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, languages, t: translator(dict, lang) }), [lang, dict, languages])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
