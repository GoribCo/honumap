import type { Start } from './start'
import { asset } from './url'

/** The language to start the map with, from the browser's languages and time zone. Both are read on the device; nothing is sent.
 *  English is skipped as a browser language: many people everywhere use it, so their time zone says more. */
export async function startHere(): Promise<string | undefined> {
  try {
    const start: Start = await (await fetch(asset('/start.json'))).json()
    for (const l of navigator.languages ?? [navigator.language]) {
      const code = l.toLowerCase().split('-')[0]
      if (code !== 'en' && start.codes[code]) return start.codes[code]
    }
    return start.zones[Intl.DateTimeFormat().resolvedOptions().timeZone]
  } catch {
    return undefined
  }
}
