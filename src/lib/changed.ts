import { execFileSync } from 'child_process'

let dates: Map<string, string> | undefined
/** The day of the last commit of every file. Empty without the whole git history: no date is better than a wrong one. */
function read() {
  const found = new Map<string, string>()
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf-8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return found
    let day = ''
    for (const line of git('log', '--format=@%cs', '--name-only', '--relative', '--', 'contents', 'public/shapes').split('\n')) {
      if (line.startsWith('@')) day = line.slice(1)
      else if (line && !found.has(line)) found.set(line, day) // the newest commit comes first
    }
  } catch { /* not a git repository */ }
  return found
}

/** The day (2026-12-25) when one of these files or folders changed last, or ''. Build time only. */
export function lastChange(...paths: string[]) {
  dates ??= read()
  return [...dates].reduce((last, [file, day]) => (day > last && paths.some(p => file === p || (p.endsWith('/') && file.startsWith(p))) ? day : last), '')
}
