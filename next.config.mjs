import { fileURLToPath } from 'url'
import path from 'path'

const __dirname_mjs = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname_mjs)
// Use POSIX style to avoid case/path oddities on Windows
const projectRootPosix = projectRoot.replace(/\\/g, '/')

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Pin the Turbopack root to this project to silence multi-lockfile root inference
  turbopack: {
    root: projectRootPosix,
  },
}

export default nextConfig
