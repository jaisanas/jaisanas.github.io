import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  build: {
    modulePreload: { polyfill: false },
    rolldownOptions: {
      // index.html is the 3D story; its scripts live in public/story.
      // blog.css is linked by the pages that scripts/generate-static-routes.ts writes.
      input: { index: 'index.html', blog: 'src/blog.css' },
    },
  },
})
