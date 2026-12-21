import { getGrid } from '@/lib/hereGrid'

export const dynamic = 'force-static'

export function GET() {
  return Response.json(getGrid())
}
