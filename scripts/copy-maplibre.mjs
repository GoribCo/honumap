// MapLibre runs part of its work in a web worker, which must be a file of the site itself. Runs before dev and build.
import fs from 'fs'
fs.mkdirSync('public/maplibre', { recursive: true })
for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) fs.copyFileSync(`node_modules/maplibre-gl/dist/${f}`, `public/maplibre/${f}`)
