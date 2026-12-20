import type { Source } from '@/lib/types'

export default function SourceList({ sources, license }: { sources: Source[]; license: string }) {
  return (
    <ul className="space-y-3">
      {sources.map(s => (
        <li key={s.name}><a href={s.url} rel="noopener" className="link">{s.name}</a><span className="block text-dim">{license}: <a href={s.licenseUrl} rel="noopener license" className="underline underline-offset-4">{s.license}</a></span></li>
      ))}
    </ul>
  )
}
