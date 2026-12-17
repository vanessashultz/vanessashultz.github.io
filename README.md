# Portfolio v3: Constellation Voyage

Vanessa Shultz's portfolio. First-time visitors can **play** it: pilot a comet
through a night sky where every chapter (origin, work, leadership) is a ring to
fly through and a picture constellation that sketches itself in (a speech
bubble, a truck, a martini glass...), ending with the stars spelling her name.
Stardust trails build combos and centred passes score "Perfect", but you can't
fail: every gate always opens its chapter. Or visitors can **skip** straight to
a scroll-driven site with the same content.

**Editing the game:** card copy is `hook` + `keyPoints` in `src/content/*.ts`;
figures are drawn in `src/features/game/world/figures.ts`; feel and scoring are
tuned in `src/features/game/config.ts` and `store.ts`.

## Stack
React 19 · TypeScript (strict) · Vite · Tailwind v4 · GSAP (ScrollTrigger, SplitText) · Lenis · Three.js · oxlint · Vitest

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run check` | Typecheck + lint + tests |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |

## How it fits together
```
src/
  content/        Single source of truth: profile, work, leadership (typed data, no JSX)
  app/            Mode machine (intro → game | site), lazy views, error boundary
  features/
    intro/        Front door: pure HTML/CSS + aurora, paints instantly
    aurora/       Hand-written WebGL2 shader background (~3 KB, no library)
    site/         Scroll site: sections, Lenis + ScrollTrigger, data-attribute reveals
    game/         The voyage (lazy chunk)
      engine/     Loop, input, adaptive quality: plain TS
      world/      Three.js scene: starfield, constellations, comet, name finale
      ui/         React overlays: HUD, discovery card, gate marker, finale
      store.ts    Tiny external store: the only bridge between engine and React
  shared/         UI primitives, hooks, GSAP setup, store
```

**Editing content:** change `src/content/*.ts`. The game and the site both
render from it. Wrap a phrase in `**double asterisks**` to highlight it.

## Performance decisions
- **First load ≈ 78 KB gz JS.** Three.js (≈140 KB gz game chunk) is only fetched
  when someone hovers, focuses or taps a Play control. Skippers never download it.
- Starfield is one `Points` draw call wrapped around the camera in the vertex
  shader. Glow is additive sprites, not post-processing.
- Adaptive pixel ratio (`engine/quality.ts`) steps down on slow devices.
- Rendering pauses when the tab is hidden or the aurora is off-screen.
- Gerhaus is subset to Latin WOFF2 (10 KB, from 149 KB).
- Reduced motion or no WebGL2 → straight to the site with static visuals.
- Returning visitors land on the site (`localStorage`) with a "Replay the voyage" button.
- Deep links: `#work`, `#leadership`, `#about`, `#contact`, `#site`.

## Deploy
`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on push to
`main`. `public/CNAME` is `simplynessa.dev`. Point the repo's Pages settings at
"GitHub Actions" when you're ready to cut over from the old site.
