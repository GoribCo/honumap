'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Icon from './Icon'
import { useI18n } from './I18n'
import MapLink from './MapLink'
import { useTheme, type ThemePreference } from './ThemeProvider'
import { install, useInstall } from '@/lib/install'
import { setMapView, useMapView, type MapView } from '@/lib/mapView'
import { asset } from '@/lib/url'

/** The bar at the bottom of phones opens the menu too. */
export const MENU_ID = 'site-menu'

/** The ☰ button (big screens) and the menu that slides in from the side: pages, site language, colours and map view. */
export default function SiteMenu({ siteName, home, children }: { siteName: string; home: string; children?: React.ReactNode }) {
  const { t, lang, languages } = useI18n()
  const { preference, setPreference } = useTheme()
  const view = useMapView()
  const canInstall = useInstall()
  const [steps, setSteps] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  useEffect(() => dialog.current?.close(), [pathname])

  /** The same page in another language, with what is on the map. */
  const toLanguage = (code: string) => {
    const rest = pathname.replace(new RegExp(`^/${lang}(?=/|$)`), '').replace(/^\/$/, '')
    const path = !rest && code === languages[0].code ? '/' : `/${code}${rest || '/'}`
    location.href = asset(path) + location.search
  }

  const choice = <V extends string>(legend: string, options: [V, string][], current: V, pick: (v: V) => void) => (
    <fieldset>
      <legend className="mb-1.5 text-sm text-dim">{legend}</legend>
      <div className="flex rounded-lg border border-line p-0.5">
        {options.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={current === v} onClick={() => pick(v)}
            className={`min-h-10 flex-1 rounded-md px-2 ${current === v ? 'bg-fill font-bold text-white' : 'hover:bg-soft'}`}>{label}</button>
        ))}
      </div>
    </fieldset>
  )

  const look = (href: string) => ({ 'aria-current': pathname === href ? 'page' as const : undefined, className: `flex min-h-11 items-center rounded-lg px-3 text-lg hover:bg-soft ${pathname === href ? 'bg-soft font-bold' : ''}` })
  const links = [[`/${lang}/all/`, 'nav.browse'], [`/${lang}/tours/`, 'tour.title'], [`/${lang}/play/`, 'game.title'], [`/${lang}/about/`, 'nav.about'], [`/${lang}/sources/`, 'nav.sources'], [`/${lang}/privacy/`, 'nav.privacy']]
  return (
    <>
      <button type="button" className="icon-button max-lg:hidden" aria-label={t('nav.menu')} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Icon name="menu" size={22} /></button>
      <dialog ref={dialog} id={MENU_ID} aria-label={t('nav.menu')} onClick={e => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-0 h-dvh max-h-none w-80 max-w-[85vw] overscroll-contain bg-page text-ink shadow-2xl backdrop:bg-black/40">
        <div className="flex min-h-full flex-col gap-6 p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-head text-2xl font-bold"><img src={asset('/logo.svg')} alt={t('nav.logo', { site: siteName })} width="36" height="36" />{siteName}</span>
            <button type="button" className="icon-button" aria-label={t('nav.close')} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          </div>
          <nav className="flex flex-col">
            <MapLink home={home} {...look(home)} onClick={() => dialog.current?.close()}>{t('nav.map')}</MapLink>
            {links.map(([href, key]) => <Link key={href} href={href} {...look(href)}>{t(key)}</Link>)}
          </nav>
          {canInstall && (
            <div>
              <button type="button" aria-expanded={canInstall === 'ios' ? steps : undefined} onClick={() => (canInstall === 'ios' ? setSteps(s => !s) : install())}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-fill px-3 font-bold text-white hover:opacity-90"><Icon name="install" />{t('install.button')}</button>
              {steps && canInstall === 'ios' && <p className="mt-2 leading-relaxed">{t('install.ios')}</p>}
            </div>
          )}
          <div className="space-y-4 border-t border-line pt-5">
            {languages.length > 1 && choice(t('settings.language'), languages.map(l => [l.code, l.name]), lang, toLanguage)}
            {choice<ThemePreference>(t('settings.theme'), [['system', t('theme.system')], ['light', t('theme.light')], ['dark', t('theme.dark')]], preference, setPreference)}
            {choice<MapView>(t('settings.view'), [['flat', t('view.flat')], ['globe', t('view.globe')]], view, setMapView)}
          </div>
          {children && <div className="border-t border-line pt-5">{children}</div>}
        </div>
      </dialog>
    </>
  )
}
