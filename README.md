# Rai Logistics

Marketing site for Rai Logistics — Next.js (App Router) + a hand-written WebGL
scene. Ported from the original Core PHP build with the markup unchanged.

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build && npm start   # production build
```

## Deploying to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, **Add New → Project**, and import that repository.
3. Accept every default. Vercel detects Next.js on its own — no build command,
   output directory or environment variable needs setting.
4. Deploy. Add the custom domain under **Settings → Domains**.

Every push to the default branch redeploys; pull requests get their own preview
URL.

## How it is put together

```
app/
  layout.tsx              document shell, nav, footer, import map, script tags
  page.tsx                the page, section by section
  components/
    Icon.tsx              the inline SVG set
    Nav.tsx, Footer.tsx
    ServicePreview.tsx    the six service artefacts
    ProcessSample.tsx     the four process artefacts
lib/site.ts               ALL copy, pricing, reviews, FAQ — edit here
public/assets/            stylesheet, 3D engine, audio, textures, vendored three.js
```

**Content lives in `lib/site.ts`.** Phone number, rates, reviews, FAQ and nav
are all there; nothing in the components needs touching to change wording.

### Why the 3D engine is not bundled

`public/assets/js/truck.js` is loaded as a plain ES module and resolves `three`,
`three/addons/` and `ez-tree` through an **import map** declared in
`app/layout.tsx`, pointing at pinned copies in `public/assets/vendor/`.

That is deliberate. The scene is tuned against those exact builds and verified
on desktop Chrome and iOS Safari; pulling three.js and ez-tree through the
bundler instead would re-resolve them against different releases and could
quietly change how the scene looks. The rule for this port was that nothing
about the UI may change, and this is the part with the most room to drift.

The same reasoning applies to `public/assets/css/site.css`, which is linked
rather than imported so no CSS pipeline rewrites it.

Practical consequence: **if you edit anything under `public/assets/`, the change
ships as-is** — it is not type-checked or compiled. The cache-buster on those
URLs comes from `ASSET_V` in `lib/site.ts`, which is the Vercel commit SHA, so a
deploy is what invalidates them.

### The audio

Two client-supplied recordings in `public/assets/audio/`. Browsers block audio
that a visitor did not ask for, so the page asks on load and otherwise starts on
the first touch, key or scroll. Full reasoning is in
`public/assets/js/ambience.js`.
