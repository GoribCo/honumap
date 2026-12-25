/* The service worker: lets the site open without internet. app/sw.js/route.ts puts these constants in front of it:
   VERSION (of the build), BASE (base path), PAGES and PICTURES (saved in advance), TILES (origin of the base map), OFFLINE (texts by language). */
/* global VERSION, BASE, PAGES, PICTURES, TILES, OFFLINE */

const SITE = `site-${VERSION}` // pages of this build
const STATIC = 'static' // scripts, styles and fonts: their names change with their content, so they stay over builds
const CONTENT = 'content' // shapes and pictures of the items that were opened
const MAP = 'map' // parts of the base map that were looked at. Never saved in advance: OpenFreeMap does not want bulk downloads
const MOST = { [STATIC]: 250, [CONTENT]: 600, [MAP]: 800 }

/** The cache for an address, or '' for what is none of our business (ads, other sites). */
function cacheFor(url) {
  if (url.origin === TILES) return MAP
  if (url.origin !== location.origin || !url.pathname.startsWith(`${BASE}/`)) return ''
  const path = url.pathname.slice(BASE.length)
  if (path.startsWith('/_next/static/')) return STATIC
  if (/^\/(shapes|picture|photos|sounds|ads)\//.test(path)) return CONTENT
  if (/^\/maplibre\/|^\/[^/]+\.(png|svg|ico|json)$/.test(path)) return SITE
  return ''
}

async function save(name, key, response) {
  if (!response.ok) return
  try {
    const cache = await caches.open(name)
    await cache.put(key, response)
    if (!MOST[name] || Math.random() > 0.05) return
    const keys = await cache.keys() // the oldest first
    await Promise.all(keys.slice(0, Math.max(0, keys.length - MOST[name])).map(k => cache.delete(k)))
  } catch { /* the device is full */ }
}

/** `work` for each of the list, four at a time. One that fails does not stop the others. */
async function each(list, work) {
  const rest = [...list]
  await Promise.all(Array.from({ length: 4 }, async () => { while (rest.length) await work(rest.shift()).catch(() => {}) }))
}

/** Saves a script or style, and the scripts that it loads later, such as MapLibre. */
async function saveStatic(path, done) {
  if (done.has(path)) return
  done.add(path)
  const cache = await caches.open(STATIC)
  let response = await cache.match(path)
  if (!response) {
    response = await fetch(path)
    await save(STATIC, path, response.clone())
  }
  if (path.endsWith('.js')) for (const [name] of (await response.text()).matchAll(/static\/chunks\/[\w.~-]+\.(?:js|css)/g)) await saveStatic(`${BASE}/_next/${name}`, done)
}

async function savePage(path, done) {
  const response = await fetch(path, { cache: 'reload' })
  const html = await response.clone().text()
  await save(SITE, path, response)
  for (const [, file] of html.matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"?]+)/g)) await saveStatic(file, done)
}

self.addEventListener('install', event => event.waitUntil((async () => {
  // The pages that were open before this build are saved again, so that an update takes nothing away
  const opened = []
  for (const name of await caches.keys()) if (name.startsWith('site-') && name !== SITE)
    for (const r of await (await caches.open(name)).keys()) if (r.url.endsWith('/')) opened.push(new URL(r.url).pathname)
  const done = new Set()
  await each(new Set([...PAGES.map(p => BASE + p), ...opened.slice(-50)]), p => savePage(p, done))
  await each(['/maplibre/maplibre-gl-worker.mjs', '/maplibre/maplibre-gl-shared.mjs', '/logo.svg', '/here.json', '/borders.json', '/start.json'], async p => save(SITE, BASE + p, await fetch(BASE + p)))
  await each(PICTURES, async p => save(CONTENT, BASE + p, await fetch(BASE + p)))
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('site-') && name !== SITE) await caches.delete(name)
  await self.clients.claim()
})()))

// The first page was loaded before the service worker was there, so it sends the list of its files. A page that was opened
// with a link inside the site was not loaded as a page, so it sends its address
self.addEventListener('message', event => {
  if (event.data?.type === 'page') event.waitUntil((async () => {
    if (!(await (await caches.open(SITE)).match(event.data.path))) await savePage(event.data.path, new Set())
  })().catch(() => {}))
  if (event.data?.type === 'seen') event.waitUntil(each(event.data.urls, async address => {
    const name = cacheFor(new URL(address))
    if (name && !(await (await caches.open(name)).match(address))) await save(name, address, await fetch(address))
  }))
})

function offlinePage(path) {
  const lang = path.slice(BASE.length).split('/')[1]
  const key = OFFLINE[lang] ? lang : Object.keys(OFFLINE)[0]
  const { title, text, map, home } = OFFLINE[key]
  return new Response(`<!doctype html><html lang="${key}" style="color-scheme:light dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<body style="font:1.125rem/1.5 system-ui;display:grid;place-content:center;min-height:90vh;margin:0;padding:1.5rem;text-align:center">
<img src="${BASE}/logo.svg" alt="" width="96" height="96" style="margin:auto"><h1 style="font-size:1.5rem">${title}</h1><p>${text}</p><p><a href="${BASE}${home}">${map}</a></p>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

const after = ms => new Promise(resolve => setTimeout(resolve, ms))

/** Pages: from the net, so that they are new; the saved one without a connection or when it takes long. */
async function page(path, fromNet) {
  const saved = await (await caches.open(SITE)).match(path)
  try {
    return (await (saved ? Promise.race([fromNet, after(4000)]) : fromNet)) ?? saved
  } catch { return saved ?? offlinePage(path) }
}

async function newestFirst(name, request) {
  try {
    const response = await fetch(request)
    save(name, request, response.clone())
    return response
  } catch (e) {
    const saved = await (await caches.open(name)).match(request)
    if (saved) return saved
    throw e
  }
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') {
    if (url.origin !== location.origin || !url.pathname.startsWith(`${BASE}/`) || !url.pathname.endsWith('/')) return
    // Saved without what comes after "?": the map reads that part itself
    const fromNet = fetch(request).then(r => { if (r.ok) event.waitUntil(save(SITE, url.pathname, r.clone())); return r })
    event.waitUntil(fromNet.catch(() => {}))
    return event.respondWith(page(url.pathname, fromNet))
  }
  const name = cacheFor(url)
  if (!name) return
  // The style and the list of tiles point to the newest map; the tiles, letters and signs themselves do not change
  if (name === MAP && (url.pathname.startsWith('/styles/') || url.pathname === '/planet')) return event.respondWith(newestFirst(name, request))
  event.respondWith((async () => {
    const saved = await (await caches.open(name)).match(request)
    const fromNet = () => fetch(request).then(r => { event.waitUntil(save(name, request, r.clone())); return r })
    if (!saved) return fromNet()
    if (name === CONTENT) event.waitUntil(fromNet().catch(() => {})) // a shape may have been corrected: new at the next visit
    return saved
  })())
})
