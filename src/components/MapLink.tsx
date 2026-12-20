'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const KEY = 'lastMap'
/** What was on the map last, in this tab: the part of its address after "?". */
export const rememberMap = (search: string) => { try { sessionStorage.setItem(KEY, search) } catch {} }

/** A link to the map that brings back what was on it. */
export default function MapLink({ home, ...rest }: { home: string } & Omit<React.ComponentProps<typeof Link>, 'href'>) {
  const pathname = usePathname()
  const router = useRouter()
  return (
    <Link {...rest} href={home} onClick={e => {
      rest.onClick?.(e)
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      let last = ''
      try { last = sessionStorage.getItem(KEY) ?? '' } catch {}
      if (pathname === home) e.preventDefault()
      else if (last) { e.preventDefault(); router.push(home + last) }
    }} />
  )
}
