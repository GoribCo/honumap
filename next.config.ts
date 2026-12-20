import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  // Build-time only (social images); they load their own .wasm / native files
  serverExternalPackages: ['harfbuzzjs', 'sharp'],
  // One root layout per site language, so that <html lang> is right in the static HTML. Such a site needs its own 404 file
  experimental: { globalNotFound: true },
}

export default nextConfig
