import ContentPage, { contentMetadata } from '@/components/ContentPage'

export const generateMetadata = contentMetadata('about')

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  return <ContentPage id="about" lang={(await params).lang} />
}
