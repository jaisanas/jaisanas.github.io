# Jais' portfolio

Source of https://jaisanas.github.io. Edit here on `main`; `master` only holds the built site and every deploy replaces it.

- `index.html`: the 3D career story, one `<section>` per stop
- `public/story/`: its three.js scene, styles and game pictures. To add a game, edit `games.js`, add a booth in `world.js` and a section in `index.html`
- `public/play/backstep/`: the playable copy of Backstep
- `src/data/blogs.ts`: blog posts, turned into pages by `scripts/generate-static-routes.ts`

```bash
npm ci
npm run dev                       # the story only; Backstep and the blog need the next line
npm run build && npm run preview  # the whole site
npm run deploy                    # build and publish to master
```

The blog's styles are `src/index.css` and `src/App.css`, combined by `src/blog.css`.
