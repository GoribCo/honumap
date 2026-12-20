'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Icon from './Icon'
import { useI18n } from './I18n'
import MapLink from './MapLink'
import { MENU_ID } from './SiteMenu'

/** The bar at the bottom of phones and upright tablets, as in an app. Its height is --bar in globals.css. */
export default function BottomBar({ home }: { home: string }) {
  const { t, lang } = useI18n()
  const pathname = usePathname()
  const all = `/${lang}/all/`
  const texts = ['tours', 'about', 'sources', 'privacy'].some(p => pathname === `/${lang}/${p}/`)
  if (pathname === `/${lang}/embed/`) return null
  const look = (on: boolean) => `flex flex-1 flex-col items-center justify-center gap-0.5 text-sm leading-none ${on ? 'font-bold text-leaf' : 'text-dim'}`
  const onMap = pathname === home
  const play = `/${lang}/play/`
  const inList = !onMap && !texts && pathname !== play
  return (
    <nav aria-label={t('nav.main')} className="fixed inset-x-0 bottom-0 z-30 flex h-(--bar) select-none border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      <MapLink home={home} aria-current={onMap ? 'page' : undefined} className={look(onMap)}><Icon name="map" size={23} />{t('nav.map')}</MapLink>
      <Link href={all} aria-current={pathname === all ? 'page' : undefined} className={look(inList)}><Icon name="list" size={23} />{t('nav.browse')}</Link>
      <Link href={play} aria-current={pathname === play ? 'page' : undefined} className={look(pathname === play)}><Icon name="play" size={23} />{t('game.short')}</Link>
      <button type="button" aria-haspopup="dialog" className={look(texts)} onClick={() => (document.getElementById(MENU_ID) as HTMLDialogElement | null)?.showModal()}><Icon name="menu" size={23} />{t('nav.menu')}</button>
    </nav>
  )
}
