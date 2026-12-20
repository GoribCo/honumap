import type { Metadata } from 'next'
import Link from 'next/link'
import Document, { homeOf } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { defaultLang, getDict, getLanguages } from '@/lib/content'

export const metadata: Metadata = { title: '404', robots: { index: false } }

/** One 404 file serves every wrong address, so it speaks every site language. */
export default function NotFound() {
  return (
    <Document lang={defaultLang()}>
      <TextPage lang={defaultLang()}>
        {getLanguages().map(({ code }) => {
          const ui = getDict(code)
          return (
            <section key={code} lang={code} className="mb-10 max-w-2xl text-lg">
              <h1 className="mb-2 text-3xl font-bold">{ui['notFound.title']}</h1>
              <p>{ui['notFound.text']} <Link href={homeOf(code)} className="link">{ui['nav.map']}</Link></p>
            </section>
          )
        })}
      </TextPage>
    </Document>
  )
}
