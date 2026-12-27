import { defineConfig, loadEnv } from 'vite'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { seoOptimizerApiMiddleware } from './server/api-middleware.js'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)
  const appPort = getAppPort(env.APP_URL, 5173)

  // Keep the full catalog available to HMR. Ship only styles used in our templates.
  let formaStyles = 'formafui'
  if (command === 'build') {
    formaStyles = resolve('node_modules/.cache/seo-optimizer/forma.css')
    execFileSync('bun', ['run', 'fui', '--out', formaStyles, 'src', 'index.html'], { stdio: 'inherit' })
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'seo-optimizer-api',
        configureServer(server) {
          server.middlewares.use(seoOptimizerApiMiddleware())
        },
        configurePreviewServer(server) {
          server.middlewares.use(seoOptimizerApiMiddleware())
        },
      },
    ],
    resolve: {
      alias: {
        "@": "/src",
        "forma-app.css": formaStyles,
      },
    },
    server: {
      port: appPort,
      strictPort: true,
    },
    preview: {
      port: appPort,
      strictPort: true,
    },
  }
})

function parsePort(value, fallback) {
  const port = Number(value)
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : fallback
}

function getAppPort(appUrl, fallback) {
  if (!appUrl) return fallback

  try {
    return parsePort(new URL(appUrl).port, fallback)
  } catch {
    return fallback
  }
}
