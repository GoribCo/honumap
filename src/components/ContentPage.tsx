import type { Metadata } from 'next'
import { alternates } from './Document'
import SourceList from './SourceList'
import TextPage, { Paragraphs } from './TextPage'
import { getDict, getPage, getSite, getSources, type PageId } from '@/lib/content'

/** A page with a text of contents/pages/. */
export const contentMetadata = (id: PageId) => async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
  const { lang } = await params
  const { title, description } = getPage(id, lang)
  return { title, description, alternates: alternates(lang, l => `/${l}/${id}/`) }
}

export default function ContentPage({ id, lang }: { id: PageId; lang: string }) {
  const text = getPage(id, lang)
  const { email } = getSite(lang)
  return (
    <TextPage lang={lang}>
      <article className="max-w-2xl text-lg">
        <h1 className="mb-6 text-4xl font-bold">{text.title}</h1>
        {text.sections.map((s, i) => (
          <section key={i}>
            {s.heading && <h2 className="mb-2 mt-8 text-2xl font-bold">{s.heading}</h2>}
            <Paragraphs text={s.text} />
            {id === 'sources' && i === 0 && <SourceList sources={getSources()} license={getDict(lang)['item.license']} />}
          </section>
        ))}
        {id === 'about' && email && <p><a className="link" href={`mailto:${email}`}>{email}</a></p>}
      </article>
    </TextPage>
  )
}
