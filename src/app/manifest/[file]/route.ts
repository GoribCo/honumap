import { homeOf } from '@/components/Document'
import config from '@/config'
import { getLanguages, getSite } from '@/lib/content'
import { asset } from '@/lib/url'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => getLanguages().map(l => ({ file: `${l.code}.json` }))

/** What the installed app looks like. One for each site language, so that the app opens in the language it was installed from. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const lang = (await params).file.replace('.json', '')
  const site = getSite(lang)
  const icon = (src: string, size: number, purpose = 'any') => ({ src: asset(src), sizes: `${size}x${size}`, type: 'image/png', purpose })
  return Response.json({
    id: asset('/'), name: site.name, short_name: site.name, description: site.description, lang, start_url: asset(homeOf(lang)), scope: asset('/'), display: 'standalone',
    background_color: config.theme.colorLight, theme_color: config.theme.primary,
    icons: [icon('/icon-192.png', 192), icon('/icon-512.png', 512), icon('/icon-maskable.png', 512, 'maskable')],
  })
}
