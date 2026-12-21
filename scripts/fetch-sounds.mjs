// Fetches the recordings of words in contents/sounds.yaml from Wikimedia Commons into public/sounds/ and writes down who spoke.
//   npm run sounds                 only the languages that have no recording yet
//   npm run sounds -- bangla       this language again
// For a new one write `file:` (the name on Commons) and `says:` (the word). What a word means goes in the texts of the language, as `sound_means:`.
import fs from 'fs'
import path from 'path'
import { stringify } from 'yaml'
import { credit, fileInfo, get, sleep } from './commons.mjs'
import { contentDir, readYaml, root } from './lib.mjs'

const HEAD = '# Recordings of Wikimedia Commons. You write `file:` and `says:`; `npm run sounds` adds the rest. If the word is not a greeting, write what it means as `sound_means:` in the texts of the language (contents/items/languages/{id}/en.yaml …).'
const file = path.join(contentDir, 'sounds.yaml')
const sounds = readYaml(file)
const args = process.argv.slice(2)
const target = id => path.join(root, 'public/sounds', `${id}.mp3`)
fs.mkdirSync(path.join(root, 'public/sounds'), { recursive: true })
for (const [id, sound] of Object.entries(sounds).filter(([id]) => (args.length ? args.includes(id) : !fs.existsSync(target(id))))) {
  try {
    const info = await fileInfo(sound.file)
    // Commons makes an MP3 of every recording; that plays in all browsers
    const url = info.url.split('?')[0]
    fs.writeFileSync(target(id), await get(`${url.replace('/commons/', '/commons/transcoded/')}/${url.split('/').at(-1)}.mp3`, 'file'))
    Object.assign(sound, credit(info))
    console.log(`✓ ${id}: ${sound.license}, ${sound.author}, ${Math.round(fs.statSync(target(id)).size / 1024)} KB`)
  } catch (e) { console.error(`✗ ${id}: ${e.message}`) }
  fs.writeFileSync(file, `${HEAD}\n${stringify(sounds, { lineWidth: 0 })}`)
  await sleep(2500)
}
