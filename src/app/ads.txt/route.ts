import config from '@/config'

export const dynamic = 'force-static'

/** Names Google as the seller of the ad space. AdSense reads it only at the root of the site's own domain. */
export function GET() {
  const id = config.ads.client.replace(/^ca-/, '')
  return new Response(id ? `google.com, ${id}, DIRECT, f08c47fec0942fa0\n` : '# No ad network sells ads on this site.\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
