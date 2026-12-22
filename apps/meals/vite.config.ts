import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  envPrefix: ['VITE_', 'PUBLIC_'],
  plugins: [sveltekit()],
  ssr: {
    noExternal: ['@emilio/culinary'],
  },
  test: {
    include: ['src/**/*.{test,spec}.{js,ts}'],
    environment: 'node',
  },
})
