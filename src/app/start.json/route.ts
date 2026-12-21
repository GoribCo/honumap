import { getStart } from '@/lib/start'

export const dynamic = 'force-static'

export function GET() {
  return Response.json(getStart())
}
