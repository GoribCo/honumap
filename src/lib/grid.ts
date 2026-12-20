/** The world in squares of a quarter degree, for "What is here?". Row 0 begins at 90° north, column 0 at 180° west. */
export const SIZE = 0.25
export const COLS = 360 / SIZE, ROWS = 180 / SIZE
export const rowOf = (lat: number) => Math.min(ROWS - 1, Math.max(0, Math.floor((90 - lat) / SIZE)))
export const colOf = (lng: number) => Math.min(COLS - 1, Math.max(0, Math.floor((lng + 180) / SIZE)))
/** For each row with something in it: the row, how many runs, then the first and last column of each run. */
export type Runs = number[]
/** Item → its squares. `weak` is for "official language of the whole country". */
export type Grid = Record<string, { main?: Runs; weak?: Runs }>

export function covers(runs: Runs | undefined, row: number, col: number) {
  for (let i = 0; runs && i < runs.length; i += 2 + runs[i + 1] * 2) {
    if (runs[i] !== row) continue
    for (let k = 0; k < runs[i + 1]; k++) if (col >= runs[i + 2 + k * 2] && col <= runs[i + 3 + k * 2]) return true
    return false
  }
  return false
}
