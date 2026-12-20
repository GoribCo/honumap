import type { Metadata, Viewport } from 'next'
import { Anek_Bangla, Anek_Devanagari, Baloo_2, Baloo_Da_2 } from 'next/font/google'
import '@/app/globals.css'
import config from '@/config'
import { adsOn, getDict, getLanguages, getSite } from '@/lib/content'
import { absUrl, asset } from '@/lib/url'
import { I18nProvider } from './I18n'
import BottomBar from './BottomBar'
import JsonLd from './JsonLd'
import ServiceWorker from './ServiceWorker'
import ThemeProvider from './ThemeProvider'

// Latin and Bangla letters, and the same two families for Devanagari (Hindi). Browsers fetch the file of a script only for pages that use it
const text = Anek_Bangla({ subsets: ['latin'], variable: '--font-text', display: 'swap' })
const title = Baloo_Da_2({ subsets: ['latin'], weight: ['700'], variable: '--font-title', display: 'swap' })
const textHi = Anek_Devanagari({ subsets: ['latin'], variable: '--font-text-hi', display: 'swap', preload: false })
const titleHi = Baloo_2({ subsets: ['latin'], weight: ['700'], variable: '--font-title-hi', display: 'swap', preload: false })

export function rootMetadata(lang: string): Metadata {
  const site = getSite(lang)
  return {
    metadataBase: new URL(config.url.site),
    title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
    description: site.description,
    // `manifest` and the icons of public/ need the base path
    manifest: asset(`/manifest/${lang}.json`),
    appleWebApp: { title: site.name, capable: true },
    openGraph: { siteName: site.name, type: 'website', locale: lang, images: [{ url: absUrl(`/og/${lang}/site.png`), width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image' },
    ...(adsOn && { other: { 'google-adsense-account': config.ads.client } }),
  }
}

export const rootViewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: config.theme.colorLight }, { media: '(prefers-color-scheme: dark)', color: config.theme.colorDark }],
}

/** The addresses of one page in every site language, for search engines. */
export function alternates(lang: string, path: (lang: string) => string): Metadata['alternates'] {
  return { canonical: absUrl(path(lang)), languages: Object.fromEntries(getLanguages().map(l => [l.code, absUrl(path(l.code))])) }
}
/** The map itself: / in the first language, /bn/ in the others. */
export const homeOf = (lang: string) => (lang === getLanguages()[0].code ? '/' : `/${lang}/`)

/** <html> of every page. The site has one root layout for each way to a language: app/(home) and app/[lang]. */
export default function Document({ lang, children }: { lang: string; children: React.ReactNode }) {
  const site = getSite(lang)
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href={asset('/apple-touch-icon.png')} />
        {/* Before the first paint, so that the page does not flash white in dark mode */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}` }} />
        {/* Keeps the browser's offer to install the app for the button in the menu: lib/install.ts */}
        <script dangerouslySetInnerHTML={{ __html: `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installPrompt=e;dispatchEvent(new Event('installchange'))});addEventListener('appinstalled',function(){window.installPrompt=null;dispatchEvent(new Event('installchange'))})` }} />
        <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', '@id': absUrl('/#site'), name: site.name, url: absUrl('/'), description: site.description, inLanguage: getLanguages().map(l => l.code) }} />
      </head>
      <body className={`${text.variable} ${title.variable} ${textHi.variable} ${titleHi.variable} min-h-dvh bg-page font-sans text-ink antialiased`}>
        <ThemeProvider><I18nProvider lang={lang} dict={getDict(lang)} languages={getLanguages()}>{children}<BottomBar home={homeOf(lang)} /></I18nProvider></ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  )
}
