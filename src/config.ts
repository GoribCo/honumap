// Developer settings only. Everything editors may change lies in contents/.
const config = {
  url: {
    site: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3015', // with the base path, without a slash at the end
    basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  },
  // Google AdSense. Off while empty: no Google code loads. See README → Ads before setting these.
  ads: {
    client: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '', // ca-pub-…
    slot: process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? '',
  },
  // Base maps of OpenFreeMap: free, no key
  map: {
    light: 'https://tiles.openfreemap.org/styles/positron',
    dark: 'https://tiles.openfreemap.org/styles/dark',
  },
  theme: { colorLight: '#ffffff', colorDark: '#141a19', primary: '#0b6b50' },
} as const

export default config
