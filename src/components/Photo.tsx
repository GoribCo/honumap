import { asset } from '@/lib/url'
import type { Photo as PhotoData } from '@/lib/types'

/** A photo with the name of who took it and the license, as the licenses ask for. `label` is the word "Photo". */
export default function Photo({ photo, alt, label, className = '', shape = '' }: { photo: PhotoData; alt: string; label: string; className?: string; shape?: string }) {
  return (
    <figure className={className}>
      <img src={asset(`/photos/${photo.id}.webp`)} alt={alt} width={photo.width} height={photo.height} loading="lazy" className={`w-full rounded-lg bg-soft ${shape}`} />
      <figcaption className="mt-1 text-sm leading-snug text-dim">{label}: <a href={photo.page} rel="noopener" className="underline underline-offset-2">{photo.author}</a>, <a href={photo.licenseUrl} rel="noopener license" className="underline underline-offset-2">{photo.license}</a></figcaption>
    </figure>
  )
}
