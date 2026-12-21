// Shared by build-shapes.mjs and check-content.mjs.
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'
import { readUnit } from '../src/lib/units.mjs'

export const root = process.cwd()
export const contentDir = path.join(root, 'contents')
export const shapesDir = path.join(root, 'public/shapes')
export const readYaml = file => parse(fs.readFileSync(file, 'utf-8'))

export const subdirs = dir => fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
export const languages = () => Object.keys(readYaml(path.join(contentDir, 'site/data.yaml')).languages ?? {})
/** A folder of contents/ with its data.yaml and the texts of every site language put together, see src/lib/units.mjs. */
export const unit = folder => readUnit(path.join(contentDir, folder), languages())

/** Every contents/items/{category}/{id}/. `error` is set when a file is not valid YAML. */
export function itemFiles() {
  const dir = path.join(contentDir, 'items')
  return subdirs(dir).flatMap(category => subdirs(path.join(dir, category)).map(id => {
    const item = { id, category, file: `contents/items/${category}/${id}/` }
    try { return { ...item, data: unit(`items/${category}/${id}`) } } catch (e) { return { ...item, data: {}, error: e.message } }
  }))
}

/** Where a part of a shape comes from. Exactly one of these keys is in each entry of `shape:`. */
export const SOURCES = ['atlas', 'official', 'gbif', 'regions', 'url', 'file', 'route', 'cliopatria']
