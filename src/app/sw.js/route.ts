import fs from 'fs'
import path from 'path'
import { homeOf } from '@/components/Document'
import config from '@/config'
import { getCategories, getDict, getLanguages } from '@/lib/content'

export const dynamic = 'force-static'

/** src/sw/sw.js with the facts of this build in front. */
export function GET() {
  const codes = getLanguages().map(l => l.code)
  const constants = {
    VERSION: Date.now().toString(36),
    BASE: config.url.basePath,
    PAGES: codes.flatMap(l => [homeOf(l), `/${l}/all/`, `/${l}/play/`, `/${l}/tours/`, ...getCategories(l).map(c => `/${l}/${c.id}/`)]),
    PICTURES: getCategories(codes[0]).map(c => `/picture/${c.cover}.webp`),
    TILES: new URL(config.map.light).origin,
    OFFLINE: Object.fromEntries(codes.map(l => { const d = getDict(l); return [l, { title: d['offline.title'], text: d['offline.text'], map: d['nav.map'], home: homeOf(l) }] })),
  }
  const head = Object.entries(constants).map(([k, v]) => `const ${k} = ${JSON.stringify(v)}`).join('\n')
  return new Response(`${head}\n${fs.readFileSync(path.join(process.cwd(), 'src/sw/sw.js'), 'utf-8')}`, { headers: { 'Content-Type': 'text/javascript' } })
}
