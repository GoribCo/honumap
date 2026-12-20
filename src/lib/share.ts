/** The share sheet of phones; on computers the text is copied. '' when somebody closed the sheet or it did the work. */
export async function shareText(text: string, title?: string, url?: string): Promise<'' | 'copied' | 'failed'> {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share(url ? { title, url } : { text }); return '' } catch (e) { if ((e as Error).name === 'AbortError') return '' }
  }
  try { await navigator.clipboard.writeText(url ?? text); return 'copied' } catch { return 'failed' }
}
