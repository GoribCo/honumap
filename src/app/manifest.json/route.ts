import config from '@/config'
import { defaultLang, getSite } from '@/lib/content'

export const dynamic = 'force-static'

/** Icon paths are relative to this file, so they work with a base path. */
export function GET() {
  const site = getSite(defaultLang())
  const icon = (src: string, size: number, purpose = 'any') => ({ src, sizes: `${size}x${size}`, type: 'image/png', purpose })
  return Response.json({
    name: site.name, short_name: site.name, description: site.description, start_url: './', scope: './', display: 'standalone',
    background_color: config.theme.colorLight, theme_color: config.theme.primary,
    icons: [icon('./icon-192.png', 192), icon('./icon-512.png', 512), icon('./icon-maskable.png', 512, 'maskable')],
  })
}
