import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import vercel from './vercel.json' with { type: 'json' }

export default defineConfig({
  plugins: [react()],
  // `npm run preview` sends the same headers as the live site, so they can be tested first.
  preview: {
    headers: Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value])),
  },
})
