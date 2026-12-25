import { homeOf } from '@/components/Document'
import { defaultLang, getCategories, getDict, getItems, getLanguages, getPage, getSite, getSources, getTours, PAGES } from '@/lib/content'
import { absUrl } from '@/lib/url'

export const dynamic = 'force-static'

/** An overview of the site for AI answer engines, in the form of https://llmstxt.org, in the first site language. */
export function GET() {
  const lang = defaultLang()
  const site = getSite(lang), ui = getDict(lang), items = getItems(lang), categories = getCategories(lang)
  const link = (name: string, path: string, text = '') => `- [${name}](${absUrl(path)})${text && `: ${text}`}`
  const some = (id: string) => items.filter(i => i.category === id).slice(0, 5).map(i => i.name).join(', ')
  const text = `# ${site.name}

> ${site.description}

${site.intro}

${site.features.map(f => `- ${f}`).join('\n')}

Made by [GoribCo](https://goribco.github.io/). The areas on the maps are approximate; each item page names its sources and what its map leaves out. To cite one map, link to its item page.

## Categories

${categories.map(c => link(c.name, `/${lang}/${c.id}/`, `${c.count} maps, such as ${some(c.id)}`)).join('\n')}

"${ui['risk.filter']}" is a filter across the categories, with ${items.filter(i => i.risk).length} items.

## Main pages

${link(ui['nav.map'], homeOf(lang), 'the interactive map. `?show=bangla,arabic` after the address shows these items')}
${link(ui['nav.browse'], `/${lang}/all/`, 'every category and a search')}
${link(ui['tour.title'], `/${lang}/tours/`, ui['tour.intro'])}
${link(ui['game.title'], `/${lang}/play/`, ui['game.intro'])}
${PAGES.map(p => { const page = getPage(p, lang); return link(page.title, `/${lang}/${p}/`, page.description) }).join('\n')}

## Languages of the site

Every page exists in each of them, with the language code at the start of the address, such as \`/${lang}/all/\`.

${getLanguages().map(l => link(`${l.name} (${l.code})`, homeOf(l.code))).join('\n')}

## Tours

${getTours(lang).map(x => link(x.name, `${homeOf(lang)}?tour=${x.id}`, x.intro)).join('\n')}

## Data sources

${getSources().map(s => `- [${s.name}](${s.url}): ${s.license}`).join('\n')}

## Optional

${items.map(i => link(i.name, i.url, categories.find(c => c.id === i.category)!.name)).join('\n')}
`
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
