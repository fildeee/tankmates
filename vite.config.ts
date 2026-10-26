/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { APP_NAME, DESCRIPTION, SITE_URL, TAGLINE } from './src/config.ts'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Fills %APP_NAME%-style placeholders in index.html from src/config.ts. */
function appConfigHtml(): Plugin {
  const values: Record<string, string> = { APP_NAME, DESCRIPTION, SITE_URL, TAGLINE }
  return {
    name: 'tankmates-config-html',
    transformIndexHtml: (html) => html.replace(/%(APP_NAME|DESCRIPTION|SITE_URL|TAGLINE)%/g, (_, key) => escapeHtml(values[key])),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), appConfigHtml()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
