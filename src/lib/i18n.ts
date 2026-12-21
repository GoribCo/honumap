import type { Dict } from './types'

/** Interface texts of one language, from contents/ui/{lang}.yaml: t('map.full', { n: 5 }). */
export const translator = (dict: Dict, lang: string) => (key: string, vars: Record<string, string | number> = {}) =>
  (dict[key] ?? key).replace(/\{(\w+)\}/g, (m, v) => (v in vars ? (typeof vars[v] === 'number' ? vars[v].toLocaleString(lang) : vars[v]) : m))
