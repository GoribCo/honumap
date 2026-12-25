import type { MetadataRoute } from 'next'
import { absUrl } from '@/lib/url'

export const dynamic = 'force-static'

/** Everybody may read everything. The search engines and AI answer engines are named only to make that plain. */
const WELCOME = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']

/** Crawlers read this file only at the root of a domain, not under /honumap/: see README → Search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/' }, { userAgent: WELCOME, allow: '/' }], sitemap: absUrl('/sitemap.xml') }
}
