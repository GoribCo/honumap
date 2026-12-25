import Link from 'next/link'
import { getDict, getSite } from '@/lib/content'
import { translator } from '@/lib/i18n'
import { asset } from '@/lib/url'
import { homeOf } from './Document'
import MapLink from './MapLink'
import SiteMenu from './SiteMenu'

/** Header and footer of every page that is not the map. */
export default function TextPage({ lang, children }: { lang: string; children: React.ReactNode }) {
  const site = getSite(lang)
  const t = translator(getDict(lang), lang)
  return (
    <div className="flex min-h-dvh flex-col pb-(--bar)">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-fill focus:px-4 focus:py-2 focus:font-bold focus:text-white">{t('nav.skip')}</a>
      <header className="sticky top-0 z-20 border-b border-line bg-page pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-15 max-w-5xl items-center gap-2 px-3">
          <SiteMenu siteName={site.name} home={homeOf(lang)} />
          <MapLink home={homeOf(lang)} className="flex items-center gap-2 font-head text-xl font-bold"><img src={asset('/logo.svg')} alt={t('nav.logo', { site: site.name })} width="34" height="34" />{site.name}</MapLink>
          <MapLink home={homeOf(lang)} className="ms-auto rounded-lg bg-fill px-4 py-2 font-bold text-white hover:opacity-90 max-lg:hidden">{t('nav.map')}</MapLink>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <p><strong className="font-head text-lg">{site.name}</strong><span className="block text-dim">{site.tagline}</span></p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            {[['all', 'nav.browse'], ['tours', 'tour.title'], ['play', 'game.title'], ['about', 'nav.about'], ['sources', 'nav.sources'], ['privacy', 'nav.privacy']].map(([p, key]) => <Link key={p} href={`/${lang}/${p}/`} className="hover:underline">{t(key)}</Link>)}
          </nav>
        </div>
        <p className="mx-auto max-w-5xl px-4 pb-8 text-sm text-dim sm:px-6">© {new Date().getFullYear()} <a href="https://goribco.github.io/" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">GoribCo</a> · <a href="https://github.com/GoribCo/honumap" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">GitHub</a></p>
      </footer>
    </div>
  )
}

/** Text from YAML: an empty line starts a new paragraph, [words](https://…) is a link. */
export function Paragraphs({ text }: { text: string }) {
  return text.trim().split(/\n\s*\n/).map((p, i) => (
    <p key={i} className="mb-4 leading-relaxed">
      {p.split(/(\[[^\]]+\]\(https?:\/\/[^)\s]+\))/).map((part, j) => {
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
        return link ? <a key={j} href={link[2]} className="link" rel="noopener">{link[1]}</a> : part
      })}
    </p>
  ))
}
