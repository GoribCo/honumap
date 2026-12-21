// Shared by src/lib/content.ts and the scripts. Every part of contents/ is a folder: `data.yaml` holds what is the same in
// every language, `{lang}.yaml` (en.yaml, bn.yaml …) the texts in one language, in the same shape. Both are optional.
// readUnit puts them together as one object, every text as { en: …, bn: … }. `version:` in a language file is for
// scripts/check-content.mjs only: it shows which translations are older than the text of the first language.
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'

const readFile = file => parse(fs.readFileSync(file, 'utf-8')) ?? {}

/** The files of a folder that are not data.yaml: the texts of one language each. */
export const textFiles = dir => fs.readdirSync(dir).filter(f => f.endsWith('.yaml') && f !== 'data.yaml').map(f => f.slice(0, -5))

/** @param {string} dir @param {string[]} languages @param {(file: string) => any} [read] @returns {any} */
export function readUnit(dir, languages, read = readFile) {
  const data = fs.existsSync(path.join(dir, 'data.yaml')) ? structuredClone(read(path.join(dir, 'data.yaml'))) : {}
  for (const lang of languages) if (fs.existsSync(path.join(dir, `${lang}.yaml`))) {
    const { version, ...texts } = read(path.join(dir, `${lang}.yaml`))
    addTexts(data, texts, lang, `${dir}/${lang}.yaml`)
  }
  return data
}

/** Adds the texts of one language to the data, at the same places. Lists go by position. */
function addTexts(target, texts, lang, where) {
  for (const [k, v] of Object.entries(texts ?? {})) {
    if (v === null || v === undefined) continue
    if (Array.isArray(v)) {
      if (target[k] !== undefined && !Array.isArray(target[k])) throw new Error(`${where}: "${k}" is a list here, but not in data.yaml`)
      target[k] ??= []
      v.forEach((x, i) => { if (x && typeof x === 'object' && !Array.isArray(x)) addTexts(target[k][i] ??= {}, x, lang, `${where}: ${k} ${i + 1}`); else throw new Error(`${where}: ${k} ${i + 1} must have names, such as "- title: …"`) })
    } else {
      if (target[k] !== undefined && (typeof target[k] !== 'object' || Array.isArray(target[k]))) throw new Error(`${where}: "${k}" is also in data.yaml; a line is either a text or the same in every language`)
      if (typeof v === 'object') addTexts(target[k] ??= {}, v, lang, `${where}: ${k}`)
      else (target[k] ??= {})[lang] = String(v)
    }
  }
}
