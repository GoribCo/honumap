// Shared by build-shapes.mjs and check-content.mjs.
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'

export const root = process.cwd()
export const contentDir = path.join(root, 'content')
export const shapesDir = path.join(root, 'public/shapes')
export const readYaml = file => parse(fs.readFileSync(file, 'utf-8'))

const subdirs = dir => fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)

/** Every content/items/{category}/{id}.yaml. `error` is set when the file is not valid YAML. */
export function itemFiles() {
  const dir = path.join(contentDir, 'items')
  return subdirs(dir).flatMap(category => fs.readdirSync(path.join(dir, category)).filter(f => /\.ya?ml$/.test(f)).map(f => {
    const item = { id: f.replace(/\.ya?ml$/, ''), category, file: `content/items/${category}/${f}` }
    try { return { ...item, data: readYaml(path.join(root, item.file)) ?? {} } } catch (e) { return { ...item, data: {}, error: e.message } }
  }))
}

/** Where a part of a shape comes from. Exactly one of these keys is in each entry of `shape:`. */
export const SOURCES = ['atlas', 'official', 'gbif', 'regions', 'url', 'file', 'route', 'cliopatria']
