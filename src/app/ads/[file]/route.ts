import fs from 'fs'
import path from 'path'

// The pictures of your own ads lie in contents/ads/, next to its data.yaml. This serves them as /ads/{file}, at build time.
const DIR = path.join(process.cwd(), 'contents/ads')
const TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif' }
const type = (file: string) => TYPES[file.split('.').pop()!.toLowerCase()]

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => fs.readdirSync(DIR).filter(type).map(file => ({ file }))

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file
  return new Response(new Uint8Array(fs.readFileSync(path.join(DIR, path.basename(file)))), { headers: { 'Content-Type': type(file) } })
}
