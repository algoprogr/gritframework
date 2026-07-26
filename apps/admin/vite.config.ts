import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { TanStackRouterVite } from '@tanstack/router-vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// Security headers — mirrors the Next.js apps and the Go API's
// middleware.SecurityHeaders. Applied by the dev + preview servers below;
// production serves dist/ via nginx, which sets the same set in nginx.conf.
//
//   * script-src allows 'unsafe-inline' for React Refresh's dev preamble. The
//     production build has no inline scripts, so nginx uses script-src 'self'.
//   * style-src/font-src allow Google Fonts — index.html loads the theme's
//     fonts from fonts.googleapis.com, and CSP blocks them silently.
//   * connect-src must include the API origin or every fetch is blocked.
//
// VITE_API_URL is read through loadEnv, not process.env: Vite does not load
// .env files into process.env for the config file itself, so reading it
// directly always saw undefined and pinned the CSP to localhost:8080 — which
// then blocked every request for anyone who moved the API.
const viteMode = process.env.NODE_ENV || 'development'
const viteEnv = loadEnv(viteMode, process.cwd(), '')
const API_ORIGIN = viteEnv.VITE_API_URL || 'http://localhost:8080'
// Browser-facing storage origin — presigned uploads PUT here directly and
// stored images load from it. Defaults to local MinIO; set VITE_STORAGE_URL
// to your S3/R2/B2 public origin in production.
const STORAGE_ORIGIN = viteEnv.VITE_STORAGE_URL || 'http://localhost:9002'
const isDev = viteMode !== 'production'

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https: " + STORAGE_ORIGIN,
  "font-src 'self' data: https://fonts.gstatic.com",
  // api.ipify.org is the dev-only public-IP hint the API client fetches so
  // local audit records show a real address instead of ::1.
  "connect-src 'self' ws: wss: " + API_ORIGIN + " " + STORAGE_ORIGIN + (isDev ? ' https://api.ipify.org' : ''),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const securityHeaders = {
  'Content-Security-Policy': csp,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

export default defineConfig({
  plugins: [
    TanStackRouterVite(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Tailwind v4 is handled by @tailwindcss/vite above. Pin an empty inline
  // PostCSS config so Vite does NOT walk up and pick up the monorepo-root
  // postcss.config.mjs (v3-style, meant for the Next.js apps), which would
  // try to load tailwindcss as a PostCSS plugin and fail under v4.
  css: {
    postcss: {},
  },
  // Security headers, mirroring the Next.js admin + the Go API's
  // middleware.SecurityHeaders. Vite only applies these when IT serves the
  // files (dev + preview) — a production deploy serves dist/ from a reverse
  // proxy or CDN, so set the same headers there too.
  preview: {
    headers: securityHeaders,
  },
  server: {
    headers: securityHeaders,
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
