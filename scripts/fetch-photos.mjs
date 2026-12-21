// Fetches a photo from Wikimedia Commons for each animal, bird, fish and tree into public/photos/ and writes who took it
// to contents/photos.yaml. Only licenses that allow commercial use and changes of size.
//   npm run photos                 only the items that have no photo yet
//   npm run photos -- lion         this item again
// To use another photo, write `file: 'Name of the file on Commons.jpg'` for the item in contents/photos.yaml and run it for this item.
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { stringify } from 'yaml'
import { credit, fileInfo, get, sleep } from './commons.mjs'
import { contentDir, itemFiles, readYaml, root } from './lib.mjs'

const TYPES = ['animals', 'birds', 'fish', 'trees']
const HEAD = '# Photos of Wikimedia Commons, written by `npm run photos`. To change a photo, change its `file:` and run `npm run photos -- {id}`.'
const file = path.join(contentDir, 'photos.yaml')
const photos = fs.existsSync(file) ? readYaml(file) ?? {} : {}

/** The picture that Wikidata has for the species. */
async function standard(name) {
  const found = await get(`https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=${encodeURIComponent(`haswbstatement:"P225=${name}"`)}`)
  for (const { title } of found.query.search) {
    const image = (await get(`https://www.wikidata.org/w/api.php?action=wbgetclaims&property=P18&format=json&entity=${title}`)).claims.P18?.[0]?.mainsnak.datavalue?.value
    if (image) return image
  }
}

const args = process.argv.slice(2)
fs.mkdirSync(path.join(root, 'public/photos'), { recursive: true })
for (const item of itemFiles().filter(i => TYPES.includes(i.category) && (args.length ? args.includes(i.id) : !photos[i.id]))) {
  try {
    const name = photos[item.id]?.file ?? await standard(item.data.local_name)
    if (!name) throw new Error(`no photo for ${item.data.local_name}`)
    const info = await fileInfo(name, 1280)
    await sharp(await get(info.thumburl, 'file')).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 74 }).toFile(path.join(root, 'public/photos', `${item.id}.webp`))
    const size = await sharp(path.join(root, 'public/photos', `${item.id}.webp`)).metadata()
    photos[item.id] = { file: name, ...credit(info), width: size.width, height: size.height }
    console.log(`✓ ${item.id}: ${photos[item.id].license}, ${photos[item.id].author}`)
  } catch (e) { console.error(`✗ ${item.id}: ${e.message}`) }
  fs.writeFileSync(file, `${HEAD}\n${stringify(photos, { lineWidth: 0 })}`)
  await sleep(2500)
}
