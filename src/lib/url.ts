import config from '@/config'

/** Site path → URL that works with the base path of GitHub Pages. */
export const asset = (p: string) => config.url.basePath + p
/** Site path → absolute URL. */
export const absUrl = (p: string) => config.url.site + p
