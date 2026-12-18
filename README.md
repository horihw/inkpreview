# InkPreview — See it on your skin before it's forever

A tattoo placement preview tool for clients and artists, built on **AWS Amplify Gen 3**
for the [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae)
hackathon, **Commercial Potential** category (`#commercial-potential`).

A tattoo is permanent, and placement is everything — yet most people commit after seeing a
design on paper, at the wrong size, on someone else's skin. InkPreview lets you drop a design
onto your own photo, set its true size in centimetres, see how the ink settles after one and
five years, and export both a preview image and a printable stencil for your artist.

## Features

- **A runway, not a form** — designs walk on one by one like looks in a fashion show:
  numbered 01–26, a scrolling queue of thumbnails with the next look tagged, category
  capsules, and a details drawer with placement, aging and exports. Twenty-six original
  sample designs grouped by tattoo style — Old School, Neo-Traditional, New School,
  Dark, Realism and Chinese Traditional, the way clients actually choose — on forearm
  (light / medium / deep), upper-arm, thigh and leg canvases — each part has
  three viewpoints — press the skin and drag sideways to turn the part around
  in your hand (the angle photos crossfade continuously and the piece wraps
  with it; release to settle on the nearest angle);
  no uploads needed to start.
- **Your design is the main event** — the sample collection is the shop window and a
  source of inspiration. The artwork a client actually wants tattooed is uploaded with
  one tap from the runway (white background removed automatically, like a flash-sheet
  scan) and placed on their own photo of the spot.
- **Real size** — tell it how wide your photo is in real life; the design is measured in centimetres as you resize.
- **Ink that behaves like ink** — multiply blending, opacity and edge softness so the design sits *in* the skin, not on it.
- **Aging preview** — Fresh / After 1 year / After 5 years: contrast loss, softening and spread.
- **Before / after** comparison slider, drag to place, scroll to resize, double-click to reset.
- **Exports** — preview PNG (with size + aging caption) and a clean black-on-white stencil PNG.
- **Private by design** — photos are processed locally in the browser and never uploaded.
  Saved designs store settings only (placement, size, aging), never images.
- **18+** — tattooing is for adults; the app says so, and sample artwork is original to this project.

## Built with AWS Amplify Gen 3

- `amplify.jsonc` — Gen 3 app config: Vite frontend (`npm ci` / `npm run build` → `dist`)
  plus a backend with email-and-password sign-in enabled.
- `migrations/` — managed Postgres schema. `designs` table with row level security:
  owners manage their own rows; a design marked public is readable by anyone with its share token.
- `src/backend.ts` — browser client via `@aws-amplifygen3/backend-client-js`
  (`createClient(url, publishableKey)`, values inlined at build time in `vite.config.ts`).
  Until the backend is deployed the app runs fully locally and saves to `localStorage`.
- The Amplify skill from the AWS Agent Toolkit was installed and used to scaffold this project;
  see [`docs/agent-toolkit-proof/`](docs/agent-toolkit-proof/) for the install log.

## Run it locally

```bash
npm install
npm run dev        # frontend only, local-save mode
npm run build      # type-check + production build to dist/
```

With Docker running, the full local backend stack (Postgres + auth) is:

```bash
aws amplifygen3 local run     # starts backend + dev server, applies migrations/
```

## Deploy (Amplify free tier)

```bash
aws amplifygen3 deploy        # preview environment
aws amplifygen3 deploy -e production
```

## Cost to run

Built on the Amplify free tier (Basic plan): hosting, managed Postgres and sign-in are
included at $0/month for an app of this size. Image processing happens in the browser,
so there is no per-request compute cost.

## License

MIT — see `LICENSE`. Sample tattoo artwork is original to this project (AI-generated
flash sheets, cropped per design; the images are embedded as data URLs in
`src/assets-data.ts` so a fresh clone runs without extra asset downloads).
