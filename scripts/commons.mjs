// What the scripts for photos and recordings share: asking Wikimedia Commons politely, and who made a file.
const FREE = /^(cc0|public domain|pd|cc by(-sa)? [1-4]\.\d)/i
const HEADERS = { 'User-Agent': 'map-site-photo-script/1.0' }
export const sleep = ms => new Promise(r => setTimeout(r, ms))
export async function get(url, body = 'json') {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: HEADERS })
    if (res.ok) return body === 'json' ? res.json() : Buffer.from(await res.arrayBuffer())
    if (i === 6 || res.status === 404) throw new Error(`${res.status} ${url.slice(0, 90)}`)
    await sleep(Math.max(Number(res.headers.get('retry-after')) * 1000 || 0, 5000 * (i + 1))) // Wikimedia asks for patience
  }
}
const plain = html => (html ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

/** Address, author and license of a file. Stops when the license does not allow commercial use. */
export async function fileInfo(name, width) {
  const page = Object.values((await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata${width ? `&iiurlwidth=${width}` : ''}&titles=${encodeURIComponent(`File:${name}`)}`)).query.pages)[0]
  const info = page.imageinfo?.[0]
  if (!info) throw new Error(`not on Commons: ${name}`)
  const license = info.extmetadata.LicenseShortName?.value ?? ''
  if (!FREE.test(license)) throw new Error(`${name}: license "${license}"`)
  return info
}
export const credit = ({ extmetadata: m, descriptionurl }) => ({
  author: plain(m.Artist?.value).replace(/^Speaker: (.+?) Recorder: .*$/, '$1').replace(/^No machine-readable author provided\. (.+?) assumed.*$/, '$1').slice(0, 120) || 'Wikimedia Commons',
  license: m.LicenseShortName.value,
  license_url: m.LicenseUrl?.value?.replace(/^http:/, 'https:') ?? 'https://creativecommons.org/publicdomain/mark/1.0/',
  page: descriptionurl,
})
