/** Saves the map as a PNG: the map itself, then the names with their colours and where the data comes from. */
export async function savePicture(map: HTMLCanvasElement, names: { name: string; color: string }[], title: string, credits: string[], file: string) {
  const { width: w, height: h } = map
  const k = Math.max(1, w / 1000) // sharp screens have more pixels
  const font = getComputedStyle(document.body).fontFamily
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const size = 22 * k, pad = 20 * k
  // The names flow over as many lines as they need
  g.font = `700 ${size}px ${font}`
  const spots: { x: number; y: number; name: string; color: string }[] = []
  let x = pad, line = 0
  for (const n of names) {
    const wide = g.measureText(n.name).width + size * 2
    if (x + wide > w - pad && x > pad) { x = pad; line++ }
    spots.push({ x, y: line, ...n })
    x += wide
  }
  const lineHeight = size * 1.6, small = 13 * k
  canvas.width = w
  canvas.height = h + pad * 1.6 + (line + 1) * lineHeight + (credits.length + 0.4) * small * 1.5
  g.fillStyle = '#fff'
  g.fillRect(0, 0, w, canvas.height)
  g.drawImage(map, 0, 0)
  g.textBaseline = 'middle'
  g.font = `700 ${size}px ${font}` // a new size resets the canvas
  for (const s of spots) {
    const y = h + pad + (s.y + 0.4) * lineHeight
    g.fillStyle = s.color
    g.beginPath(); g.arc(s.x + size * 0.35, y, size * 0.35, 0, 7); g.fill()
    g.fillStyle = '#1b2321'
    g.fillText(s.name, s.x + size, y)
  }
  g.font = `${small}px ${font}`
  g.fillStyle = '#55625e'
  credits.forEach((c, i) => g.fillText(c, pad, h + pad * 1.2 + (line + 1) * lineHeight + (i + 0.4) * small * 1.5, w - pad * 2))
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('no picture')
  const picture = new File([blob], file, { type: 'image/png' })
  // Phones save it through their share sheet
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [picture] })) {
    try { return await navigator.share({ files: [picture], title }) } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
