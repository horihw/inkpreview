import './style.css'
import { BODY_PARTS, CATEGORIES, SAMPLE_DESIGNS, SKIN_TONES, type BodyPart, type SampleDesign } from './designs'
import { backendEnabled, saveDesignToCloud } from './backend'
import { LANGS, STRINGS, detectLang, type Lang, type StringKey } from './i18n'

let lang: Lang = detectLang()
const t = (k: StringKey) => STRINGS[lang][k]
let isUpload = false
let saveNoteState: 'default' | 'savedCloud' | 'savedLocalFail' = 'default'
let saveFailReason = ''

type Aging = 'fresh' | 'year1' | 'year5'
const AGING: Record<Aging, { opacity: number; blur: number; fade: number }> = {
  fresh: { opacity: 1, blur: 0.4, fade: 0 },
  year1: { opacity: 0.86, blur: 1.1, fade: 0.18 },
  year5: { opacity: 0.68, blur: 2.2, fade: 0.38 },
}

interface State {
  designId: string
  x: number // centre, % of stage width
  y: number // centre, % of stage height
  scale: number // design width as % of stage width
  rotation: number
  opacity: number
  softness: number
  aging: Aging
  photoWidthCm: number
  compare: number // 0..100, before/after divider
}

const state: State = {
  designId: 'moon-moth',
  x: 50, y: 44, scale: 45, rotation: 0,
  opacity: 0.94, softness: 0.5, aging: 'fresh',
  photoWidthCm: 18, compare: 100,
}

let photoImg: HTMLImageElement | null = null
let designCanvas: HTMLCanvasElement | null = null
let current: SampleDesign = SAMPLE_DESIGNS[0]
let designName = current.name
const COLOR_CATEGORIES = new Set(['Old School', 'Neo-Traditional', 'New School', 'Chinese Traditional'])
let category = 'All'
let currentPart: BodyPart = BODY_PARTS[0]
let currentView = 0
const view = () => currentPart.views[currentView] ?? currentPart.views[0]
/** Continuous viewpoint position: 0, 1, 2 are the three angles, values
 *  in between are mid-turn while the user drags the skin around. It
 *  wraps cyclically, so dragging keeps turning the part in a circle. */
let viewPos = 0
/** true while a drag/tween is turning the canvas (not settled) */
let rotActive = false
/** the user's own uploaded photo is on stage: rotation is disabled */
let customPhoto = false
let currentSkin = 'light'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
<header class="topbar">
  <nav class="top-left">
    <span class="top-link is-active" data-i18n="runway">Runway</span>
    <span class="top-link" data-i18n="collection">Collection</span>
    <span class="top-link" data-i18n="studio">Studio</span>
  </nav>
  <div class="wordmark">INKPREVIEW</div>
  <nav class="top-right">
    <span class="top-link top-aws">AWS Amplify</span>
    <select class="lang-select" id="langSelect" aria-label="Language"></select>
    <span class="top-link age">18+</span>
  </nav>
</header>

<main class="runway">
  <div class="eyebrow-row">
    <span data-i18n="season">Season 2026</span>
    <span class="eyebrow-title" data-i18n="eyebrowTitle">The Flash Collection</span>
    <span id="progressTop">01 / 26</span>
  </div>

  <section class="stage-area">
    <button class="arrow arrow-prev" id="prevBtn" data-i18n-aria="prevDesign" aria-label="Previous design">&larr;</button>

    <div class="stage" id="stage">
      <canvas id="photo" width="1000" height="1536"></canvas>
      <canvas id="photoTop" width="1000" height="1536" aria-hidden="true"></canvas>
      <div class="design-layer" id="designLayer">
        <div class="design-wrap design-ghost" id="designGhost" hidden><canvas id="designGhostCanvas"></canvas></div>
        <div class="design-wrap" id="designWrap"><canvas id="design"></canvas></div>
      </div>
      <div class="compare-line" id="compareLine"></div>
      <button type="button" class="next-up" id="nextUp" data-i18n-aria="nextDesign" aria-label="Next design">
        <span class="next-up-label" data-i18n="nextOnRunway">Next on the runway</span>
        <span class="next-up-thumb"><img id="nextUpImg" alt="" /></span>
        <span class="next-up-name" id="nextUpName"></span>
      </button>
      <div class="angle-control" id="angleControl">
        <button type="button" class="angle-arrow" id="anglePrev" data-i18n-aria="prevView" aria-label="Previous angle">&lsaquo;</button>
        <span class="angle-label" data-i18n="rotateView">Rotate</span>
        <span class="angle-dots" id="angleDots"></span>
        <button type="button" class="angle-arrow" id="angleNext" data-i18n-aria="nextView" aria-label="Next angle">&rsaquo;</button>
      </div>
      <div class="show-progress" aria-hidden="true"><i id="showProgress"></i></div>
    </div>

    <button class="arrow arrow-next" id="nextBtn" data-i18n-aria="nextDesign" aria-label="Next design">&rarr;</button>

    <div class="look-info" id="lookInfo">
      <div class="look-index" id="lookIndex">01</div>
      <h1 class="look-name" id="lookName">Moon Moth</h1>
      <p class="look-meta" id="lookMeta"></p>
      <p class="look-size" id="lookSize"></p>
      <div class="look-actions">
        <button class="capsule" id="openDrawer" data-i18n="seeDetails">See the details</button>
        <label class="capsule capsule-outline" for="designUpload" data-i18n="uploadDesign">Upload your design</label>
      </div>
      <p class="look-note" data-i18n="lookNote">The collection is for inspiration — your own artwork is the main event. It is processed locally in this browser and never uploaded.</p>
      <p class="look-hint" data-i18n="lookHint">Drag the piece to place it · scroll to resize</p>
    </div>
  </section>

  <section class="parts-bar">
    <span class="parts-label" data-i18n="canvas">Canvas</span>
    <div class="capsules" id="parts">
      ${BODY_PARTS.map((part) => `<button data-part="${part.id}" class="${part.id === 'forearm' ? 'active' : ''}" data-part-label>${part.name}</button>`).join('')}
    </div>
    <button class="show-toggle" id="showToggle" aria-pressed="true"><span class="show-dot"></span><span id="showToggleText">Auto showcase · pause</span></button>
  </section>

  <section class="queue-bar">
    <div class="capsules" id="categories">
      ${CATEGORIES.map((c) => {
        const n = c === 'All' ? SAMPLE_DESIGNS.length : SAMPLE_DESIGNS.filter((d) => d.category === c).length
        return `<button data-cat="${c}" class="${c === 'All' ? 'active' : ''}"><span data-cat-label>${c}</span><span class="cat-count">${n}</span></button>`
      }).join('')}
    </div>
    <div class="queue" id="queue"></div>
    <div class="queue-progress" id="progress">01 / 26</div>
  </section>
</main>

<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Design details">
  <div class="drawer-head">
    <span class="drawer-eyebrow" data-i18n="details">The details</span>
    <button class="drawer-close" id="closeDrawer" data-i18n-aria="closeDetails" aria-label="Close details">&times;</button>
  </div>
  <div class="drawer-title">
    <span class="drawer-index" id="drawerIndex">01</span>
    <div>
      <h2 id="drawerName">Moon Moth</h2>
      <p id="drawerMeta"></p>
    </div>
  </div>

<section class="group group-upload">
    <h3 data-i18n="yourPieceStart">Your own piece — start here</h3>
    <label class="outline-btn outline-btn-primary"><span data-i18n="uploadDesign">Upload your design</span><input type="file" id="designUpload" accept="image/*" hidden /></label>
    <p class="note" data-i18n="uploadNote">Bring the artwork you actually want tattooed — a flash-sheet scan, a sketch, a reference. White backgrounds are removed automatically. The twenty-six sample looks, grouped by style — old school to realism — are just the shop window.</p>
  </section>

  <section class="group">
    <h3 data-i18n="placement">Placement</h3>
    <label class="field"><span data-i18n="size">Size</span> <span id="sizeVal"></span><input type="range" id="size" min="12" max="90" step="0.5" /></label>
    <label class="field"><span data-i18n="rotation">Rotation</span> <span id="rotVal"></span><input type="range" id="rotation" min="-60" max="60" step="1" /></label>
    <label class="field"><span data-i18n="inkStrength">Ink strength</span> <span id="opVal"></span><input type="range" id="opacity" min="30" max="100" step="1" /></label>
    <label class="field"><span data-i18n="edgeSoftness">Edge softness</span> <span id="softVal"></span><input type="range" id="softness" min="0" max="30" step="1" /></label>
    <label class="field"><span data-i18n="beforeAfter">Before / after</span><input type="range" id="compare" min="0" max="100" value="100" data-i18n-aria="beforeAfterAria" aria-label="Before and after comparison" /></label>
  </section>

  <section class="group">
    <h3 data-i18n="howAges">How it ages</h3>
    <div class="segmented" id="aging">
      ${Object.keys(AGING).map((k) => `<button data-aging="${k}" class="${k === 'fresh' ? 'active' : ''}">${k}</button>`).join('')}
    </div>
    <p class="note" data-i18n="uploadNote">Fresh ink sits dark and crisp. Over years it softens, spreads a little and loses contrast — preview that before you commit.</p>
  </section>

  <section class="group">
    <h3 data-i18n="canvasTitle">The canvas</h3>
    <div class="skin-row" id="skins"></div>
    <label class="outline-btn"><span data-i18n="useOwnPhoto">Use your own photo</span><input type="file" id="photoUpload" accept="image/*" hidden /></label>
    <label class="field"><span data-i18n="photoWidth">Photo width in real life</span>
      <span class="field-inline"><input type="number" id="photoWidthCm" min="5" max="80" step="0.5" value="18" /> cm</span>
    </label>
    <p class="note" data-i18n="uploadNote">Your photo is processed locally in this browser. It is never uploaded.</p>
  </section>


  <section class="group actions">
    <button class="capsule capsule-wide" id="exportPreview" data-i18n="exportPreview">Export preview PNG</button>
    <button class="outline-btn" id="exportStencil" data-i18n="exportStencil">Export stencil PNG</button>
    <button class="outline-btn" id="saveDesign" data-i18n="saveLook">Save this look</button>
    <p class="note" id="saveNote">${backendEnabled ? 'Saving syncs to your Amplify backend.' : 'Saved on this device. Cloud save switches on once the Amplify backend is deployed.'}</p>
    <div id="savedList"></div>
  </section>
</aside>

<section class="editorial">
  <div class="ed-eyebrow" data-i18n="why">Why InkPreview</div>
  <div class="ed-grid">
    <article><span class="ed-num">01</span><h3 data-i18n="forClients">For clients</h3><p data-i18n="forClientsP">A tattoo is permanent and placement is everything. Try three sizes and two spots at home, arrive at the studio already sure.</p></article>
    <article><span class="ed-num">02</span><h3 data-i18n="forArtists">For artists</h3><p data-i18n="forArtistsP">Send a client a preview at true centimetre size, show the five-year fade honestly, and print the stencil straight from the same screen.</p></article>
    <article><span class="ed-num">03</span><h3 data-i18n="privateTitle">Private by design</h3><p data-i18n="privateP">Photos are processed locally in your browser. Nothing is uploaded unless you save a look to your own account.</p></article>
  </div>
</section>

<footer>
  <div class="foot-mark">INKPREVIEW</div>
  <p data-i18n="footer1">InkPreview is a preview tool, not medical advice. Tattooing is for adults (18+) — talk to a licensed artist about skin, placement and aftercare.</p>
  <p data-i18n="footer2">Sample artwork is original to this project. Built with AWS Amplify Gen 3 (hosting, managed Postgres, sign-in) for the Amplify Your Ideas hackathon · #commercial-potential</p>
</footer>`

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = $('stage')
const photoCanvas = $<HTMLCanvasElement>('photo')
const photoTop = $<HTMLCanvasElement>('photoTop')
const designLayer = $('designLayer')
const designWrap = $('designWrap')
const designEl = $<HTMLCanvasElement>('design')
const designGhost = $('designGhost')
const designGhostCanvas = $<HTMLCanvasElement>('designGhostCanvas')
const compareLine = $('compareLine')

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function fileToImage(file: File): Promise<HTMLImageElement> {
  return loadImage(URL.createObjectURL(file))
}

/** Remove a white/near-white background: alpha from distance to white. */
function removeWhite(img: HTMLImageElement): HTMLCanvasElement {
  const max = 1000
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2]
    const dist = Math.sqrt((255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2) / 441.7
    const alpha = Math.min(1, Math.max(0, (dist - 0.03) / 0.5))
    px[i + 3] = Math.round(px[i + 3] * alpha)
    if (alpha > 0 && alpha < 1) {
      px[i] = Math.max(0, Math.min(255, (r - 255 * (1 - alpha)) / alpha))
      px[i + 1] = Math.max(0, Math.min(255, (g - 255 * (1 - alpha)) / alpha))
      px[i + 2] = Math.max(0, Math.min(255, (b - 255 * (1 - alpha)) / alpha))
    }
  }
  ctx.putImageData(data, 0, 0)
  // trim transparent margins so the ink's visual centre is the canvas
  // centre — placement anchors then land where they should on every part
  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return c
  const pad = 6
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad)
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad)
  const out = document.createElement('canvas')
  out.width = maxX - minX + 1
  out.height = maxY - minY + 1
  out.getContext('2d')!.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

function drawInto(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const ctx = canvas.getContext('2d')!
  const W = canvas.width, H = canvas.height
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight)
  const w = img.naturalWidth * s, h = img.naturalHeight * s
  ctx.fillStyle = '#fafaf8'
  ctx.fillRect(0, 0, W, H)
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h)
}

function drawPhoto() {
  if (!photoImg) return
  drawInto(photoCanvas, photoImg)
  photoCanvas.style.transform = ''
  photoCanvas.style.opacity = '1'
  photoTop.style.opacity = '0'
  photoTop.style.transform = ''
}

/* ---------- continuous viewpoint interpolation ----------
   viewPos is a float: floor/ceil are the two neighbouring angle
   photos, the fraction is how far the turn has travelled between
   them. Anchor and warp lerp the same way, so the ink rides around
   the part as it turns instead of jumping between angles. */
const lerp = (a: number, b: number, f: number) => a + (b - a) * f
function viewPair(pos: number) {
  const n = currentPart.views.length
  const base = Math.floor(pos)
  const i0 = ((base % n) + n) % n
  return { i0, i1: (i0 + 1) % n, f: pos - base }
}
function anchorAt(pos: number) {
  const { i0, i1, f } = viewPair(pos)
  const a = currentPart.views[i0], b = currentPart.views[i1]
  return { x: lerp(a.anchorX, b.anchorX, f), y: lerp(a.anchorY, b.anchorY, f) }
}
function warpAt(pos: number) {
  const { i0, i1, f } = viewPair(pos)
  const a = currentPart.views[i0].warp, b = currentPart.views[i1].warp
  return {
    rotateY: lerp(a.rotateY, b.rotateY, f),
    rotateX: lerp(a.rotateX, b.rotateX, f),
    skewY: lerp(a.skewY, b.skewY, f),
    squeezeX: lerp(a.squeezeX, b.squeezeX, f),
    shade: lerp(a.shade, b.shade, f),
  }
}

function designWidthCm() {
  return (state.scale / 100) * state.photoWidthCm
}

/** Paint the design into the stage canvas. */
function paintDesign() {
  if (!designCanvas) return
  const shown = designCanvas
  designEl.width = shown.width
  designEl.height = shown.height
  const ctx = designEl.getContext('2d')!
  ctx.drawImage(shown, 0, 0)
  // Curvature shading baked onto the ink itself: 'source-atop' paints
  // only where ink already exists, so the body's shadow can never spill
  // past the design onto skin or the white backdrop as a grey halo.
  const shade = warpAt(viewPos).shade
  const grad = ctx.createLinearGradient(0, 0, shown.width, 0)
  grad.addColorStop(0, `rgba(60,35,20,${(shade * 0.9).toFixed(3)})`)
  grad.addColorStop(0.26, 'rgba(60,35,20,0)')
  grad.addColorStop(0.5, 'rgba(255,255,255,0.06)')
  grad.addColorStop(0.74, 'rgba(60,35,20,0)')
  grad.addColorStop(1, `rgba(60,35,20,${shade.toFixed(3)})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, shown.width, shown.height)
  ctx.globalCompositeOperation = 'source-over'
}

/** Largest sensible scale on a part. */
function scaleCap(part: BodyPart): number {
  return part.maxScale
}

function visibleDesigns(): SampleDesign[] {
  return category === 'All' ? SAMPLE_DESIGNS : SAMPLE_DESIGNS.filter((d) => d.category === category)
}

function render() {
  const aging = AGING[state.aging]
  designWrap.style.width = state.scale + '%'
  designWrap.style.left = state.x + '%'
  designWrap.style.top = state.y + '%'
  const walkPx = (walk.x / 100) * stage.clientWidth
  designWrap.style.transform =
    `translate(-50%,-50%) translateX(${walkPx.toFixed(1)}px) translateY(${walk.bob.toFixed(1)}px) rotate(${state.rotation}deg) scale(${walk.scale.toFixed(3)})`
  // bend the ink to the body part's curvature so it hugs the skin
  // instead of floating flat: perspective tilt + edge squeeze per part.
  const warp = warpAt(viewPos)
  designEl.style.transform =
    `perspective(620px) rotateY(${warp.rotateY}deg) rotateX(${warp.rotateX}deg) skewY(${warp.skewY}deg) scaleX(${warp.squeezeX})`
  designEl.style.opacity = String(state.opacity * aging.opacity * walk.opacity)
  // No transition blur and no circular clip: the ink stays crisp while
  // looks crossfade (the old bloom read as a blurred coloured blob).
  designEl.style.filter =
    `blur(${(state.softness + aging.blur).toFixed(2)}px) contrast(${1 - aging.fade * 0.45}) brightness(${1 + aging.fade * 0.55}) saturate(${(1 - aging.fade * 0.5) * (COLOR_CATEGORIES.has(current.category) ? 1.18 : 1)})`
  designLayer.style.clipPath = `inset(0 ${100 - state.compare}% 0 0)`
  compareLine.style.left = state.compare + '%'
  compareLine.style.opacity = state.compare > 0 && state.compare < 100 ? '1' : '0'

  const cm = designWidthCm()
  const aspect = designCanvas ? designCanvas.height / designCanvas.width : 1
  $('lookSize').textContent =
    `${cm.toFixed(1)} × ${(cm * aspect).toFixed(1)} cm · ${t(state.aging)}`
  $('sizeVal').textContent = `${cm.toFixed(1)} ${t('cmWide')}`
  $('rotVal').textContent = `${state.rotation}°`
  $('opVal').textContent = `${Math.round(state.opacity * 100)}%`
  $('softVal').textContent = state.softness.toFixed(1)
  ;($('size') as HTMLInputElement).value = String(state.scale)
  ;($('rotation') as HTMLInputElement).value = String(state.rotation)
  ;($('opacity') as HTMLInputElement).value = String(Math.round(state.opacity * 100))
  ;($('softness') as HTMLInputElement).value = String(Math.round(state.softness * 10))
}

function renderQueue() {
  const list = visibleDesigns()
  const pos0 = list.findIndex((d) => d.id === state.designId)
  const nextDesign = list.length > 1 ? list[(Math.max(0, pos0) + 1) % list.length] : null
  $('queue').innerHTML = list.map((d) => `
    <button class="queue-item ${d.id === state.designId ? 'active' : ''} ${nextDesign && d.id === nextDesign.id ? 'next' : ''}" data-id="${d.id}"
      aria-label="${d.index} ${d.name}">
      <span class="queue-thumb"><img alt="" src="${d.src}" /></span>
      <span class="queue-label">${d.index} · ${d.name}</span>
      ${nextDesign && d.id === nextDesign.id ? `<span class="queue-next-tag">${t('next')}</span>` : ''}
    </button>`).join('')
  const nextUp = $('nextUp')
  if (nextDesign) {
    nextUp.classList.add('show')
    ;($('nextUpImg') as HTMLImageElement).src = nextDesign.src
    $('nextUpName').textContent = `${nextDesign.index} · ${nextDesign.name}`
  } else {
    nextUp.classList.remove('show')
  }
  const pos = Math.max(0, pos0)
  const label = `${String(pos + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`
  $('progress').textContent = label
  $('progressTop').textContent = label
  // twenty-six looks no longer fit side by side: the queue scrolls, keeping
  // the current look (and the NEXT one behind it) in view as the show runs
  const queueEl = $('queue')
  const activeEl = queueEl.querySelector<HTMLElement>('.queue-item.active')
  if (activeEl) {
    const target = activeEl.offsetLeft - queueEl.clientWidth / 2 + activeEl.clientWidth / 2
    queueEl.scrollTo({ left: Math.max(0, target), behavior: reducedMotion ? 'auto' : 'smooth' })
  }
}

/* ---------- the auto showcase ----------
   The next look is preloaded and processed ahead of time, then the two
   looks crossfade: the old ink slides away and fades while the new ink
   slides in — transform/opacity only, no blur, no clip, no flash.
   Any touch takes over; the show resumes after a quiet spell. */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const HOLD_MS = 2300
const ENTER_MS = 700
const CROSSFADE_MS = 620
const RESUME_MS = 14000

interface Walk { x: number; scale: number; opacity: number; bob: number }
const walk: Walk = { x: 0, scale: 1, opacity: 1, bob: 0 }
let showOn = !reducedMotion
let showPaused = false // user has taken over / drawer open / hovering
let holdElapsed = 0
let lastTick = 0
let rafId = 0
let resumeTimer = 0
let animating = false
let hoverHold = false

function setProgress(frac: number) {
  ;($('showProgress') as HTMLElement).style.width = `${Math.min(100, Math.max(0, frac * 100)).toFixed(1)}%`
}

function riseInfo() {
  const info = $('lookInfo')
  info.classList.remove('leaving', 'rise')
  void info.offsetWidth
  info.classList.add('rise')
}

interface Stop { t: number; x: number; scale: number; opacity: number }

/** Per-frame motion only: transform + opacity, no label/input writes,
 *  so transitions hold 60fps. Full render() runs once per look change. */
function renderMotion() {
  const walkPx = (walk.x / 100) * stage.clientWidth
  designWrap.style.transform =
    `translate(-50%,-50%) translateX(${walkPx.toFixed(1)}px) translateY(${walk.bob.toFixed(1)}px) rotate(${state.rotation}deg) scale(${walk.scale.toFixed(3)})`
  designEl.style.opacity = String(state.opacity * AGING[state.aging].opacity * walk.opacity)
}

function animateWalk(stops: Stop[], duration: number, done: () => void) {
  if (reducedMotion || duration <= 0) {
    const last = stops[stops.length - 1]
    Object.assign(walk, { x: last.x, scale: last.scale, opacity: last.opacity, bob: 0 })
    render()
    done()
    return
  }
  animating = true
  const start = performance.now()
  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    let a = stops[0], b = stops[stops.length - 1]
    for (let i = 0; i < stops.length - 1; i++) {
      if (t >= stops[i].t && t <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break }
    }
    const local = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t)
    const e = 1 - Math.pow(1 - local, 3) // easeOutCubic per segment
    walk.x = a.x + (b.x - a.x) * e
    walk.scale = a.scale + (b.scale - a.scale) * e
    walk.opacity = a.opacity + (b.opacity - a.opacity) * e
    walk.bob = Math.sin(t * Math.PI * 4) * 1.6 * (1 - t) // little steps
    renderMotion()
    if (t < 1) requestAnimationFrame(frame)
    else { animating = false; walk.bob = 0; renderMotion(); done() }
  }
  requestAnimationFrame(frame)
}

function enterLook(dir: 1 | -1 = 1, done: () => void = () => {}) {
  riseInfo()
  animateWalk([
    { t: 0, x: dir * 16, scale: 0.96, opacity: 0 },
    { t: 0.72, x: dir * -0.8, scale: 1.008, opacity: 1 },
    { t: 1, x: 0, scale: 1, opacity: 1 },
  ], ENTER_MS, done)
}

/* The outgoing look, snapshotted into a ghost layer so it can slide
   away and fade while the new look slides in over the same skin. */
let ghostAnim: Animation | null = null
function snapshotGhost() {
  ghostAnim?.cancel()
  ghostAnim = null
  designGhostCanvas.width = designEl.width
  designGhostCanvas.height = designEl.height
  designGhostCanvas.getContext('2d')!.drawImage(designEl, 0, 0)
  designGhostCanvas.style.transform = designEl.style.transform
  designGhostCanvas.style.filter = designEl.style.filter
  designGhostCanvas.style.opacity = designEl.style.opacity
  designGhost.style.width = designWrap.style.width
  designGhost.style.left = designWrap.style.left
  designGhost.style.top = designWrap.style.top
  designGhost.style.transform = designWrap.style.transform
  designGhost.hidden = false
}
function fadeGhost(dir: 1 | -1) {
  if (designGhost.hidden) return
  const base = designGhost.style.transform
  const drift = (-dir * 0.1 * stage.clientWidth).toFixed(1)
  ghostAnim = designGhost.animate([
    { transform: base, opacity: 1, offset: 0 },
    { transform: `${base} translateX(${(Number(drift) * 0.6).toFixed(1)}px) scale(0.985)`, opacity: 0.22, offset: 0.55 },
    { transform: `${base} translateX(${drift}px) scale(0.97)`, opacity: 0, offset: 1 },
  ], { duration: CROSSFADE_MS, easing: 'cubic-bezier(0.22, 0.8, 0.26, 1)', fill: 'forwards' })
  ghostAnim.onfinish = () => { designGhost.hidden = true; ghostAnim = null }
}
function hideGhost() {
  ghostAnim?.cancel()
  ghostAnim = null
  designGhost.hidden = true
}

function snapWalk() {
  Object.assign(walk, { x: 0, scale: 1, opacity: 1, bob: 0 })
  animating = false
  hideGhost()
  render()
}

function showTick(now: number) {
  rafId = requestAnimationFrame(showTick)
  const dt = lastTick ? now - lastTick : 0
  lastTick = now
  if (!showOn || showPaused || animating || hoverHold || document.hidden) return
  if ($('drawer').classList.contains('open')) return
  if (!visibleDesigns().some((d) => d.id === state.designId)) return
  holdElapsed += dt
  setProgress(holdElapsed / HOLD_MS)
  if (holdElapsed >= HOLD_MS) {
    holdElapsed = 0
    setProgress(0)
    const list = visibleDesigns()
    if (list.length < 2) return
    const i = list.findIndex((d) => d.id === state.designId)
    const next = list[(i + 1) % list.length]
    void setDesign(next, true, 1)
  }
}

function startShow() {
  cancelAnimationFrame(rafId)
  lastTick = 0
  rafId = requestAnimationFrame(showTick)
  updateShowToggle()
}

function updateShowToggle() {
  const btn = $('showToggle')
  btn.classList.toggle('off', !showOn)
  btn.setAttribute('aria-pressed', String(showOn))
  $('showToggleText').textContent = showOn
    ? (showPaused ? t('autoResume') : t('autoPause'))
    : t('autoPlay')
}

/** User touched something: pause the show, resume after a quiet spell. */
function takeOver() {
  if (!showOn) return
  showPaused = true
  holdElapsed = 0
  setProgress(0)
  updateShowToggle()
  window.clearTimeout(resumeTimer)
  resumeTimer = window.setTimeout(() => {
    showPaused = false
    updateShowToggle()
  }, RESUME_MS)
}

function walkIn() { enterLook(1) }

/* Processed ink canvases are cached and the next looks preloaded, so a
   switch never waits on decode + white-removal mid-transition. */
const processedCache = new Map<string, HTMLCanvasElement>()
async function processedDesign(design: SampleDesign): Promise<HTMLCanvasElement> {
  const hit = processedCache.get(design.id)
  if (hit) return hit
  const canvas = removeWhite(await loadImage(design.src))
  processedCache.set(design.id, canvas)
  return canvas
}
function preloadUpcoming() {
  const list = visibleDesigns()
  const i = list.findIndex((d) => d.id === state.designId)
  if (i < 0) return
  for (const ahead of [1, 2]) {
    const d = list[(i + ahead) % list.length]
    if (d && !processedCache.has(d.id)) void processedDesign(d).catch(() => {})
  }
}

let designToken = 0
async function setDesign(design: SampleDesign, animate = true, dir: 1 | -1 = 1) {
  if (rotActive) finalizeRotation(Math.round(viewPos))
  const token = ++designToken
  const canvas = await processedDesign(design)
  if (token !== designToken) return // a newer switch superseded this one
  const crossfade = animate && !reducedMotion && designCanvas !== null
  if (crossfade) snapshotGhost()
  isUpload = false
  current = design
  state.designId = design.id
  designName = design.name
  state.y = view().anchorY
  state.x = view().anchorX
  state.rotation = 0
  designCanvas = canvas
  state.scale = Math.min(scaleCap(currentPart), Math.max(10,
    (design.defaultScale / 100) * 18 / currentPart.photoWidthCm * 100))
  paintDesign()
  $('lookIndex').textContent = design.index
  $('lookName').textContent = design.name
  $('lookMeta').textContent = metaText()
  $('drawerIndex').textContent = design.index
  $('drawerName').textContent = design.name
  $('drawerMeta').textContent = metaText()
  renderQueue()
  if (crossfade) {
    // start the new ink offset + transparent, then crossfade both layers
    Object.assign(walk, { x: dir * 16, scale: 0.96, opacity: 0, bob: 0 })
    render()
    riseInfo()
    fadeGhost(dir)
    animateWalk([
      { t: 0, x: dir * 16, scale: 0.96, opacity: 0 },
      { t: 0.72, x: dir * -0.8, scale: 1.008, opacity: 1 },
      { t: 1, x: 0, scale: 1, opacity: 1 },
    ], CROSSFADE_MS, () => {})
  } else {
    render()
    if (animate) walkIn()
  }
  preloadUpcoming()
}

async function setSkin(toneId: string) {
  currentSkin = toneId
  customPhoto = false
  stage.classList.remove('custom-photo')
  const tone = SKIN_TONES.find((t) => t.id === toneId) ?? SKIN_TONES[0]
  preloadViews()
  // skin tones are forearm front-view canvases; other angles keep their photo
  if (currentPart.id === 'forearm' && currentView === 0 && !rotActive) {
    photoImg = await loadImage(tone.src)
    layerSrc.bottom = tone.src
    drawPhoto()
  }
  document.querySelectorAll('#skins button').forEach((b) =>
    b.classList.toggle('active', (b as HTMLElement).dataset.id === toneId))
}

async function setPart(partId: string) {
  const part = BODY_PARTS.find((b) => b.id === partId) ?? BODY_PARTS[0]
  const cm = designWidthCm() // keep the same real size on the new canvas
  cancelRotationTween()
  rotActive = false
  customPhoto = false
  stage.classList.remove('custom-photo')
  currentPart = part
  currentView = 0
  viewPos = 0
  rotOffset = { x: 0, y: 0 }
  preloadViews()
  renderAngleDots()
  state.photoWidthCm = part.photoWidthCm
  ;($('photoWidthCm') as HTMLInputElement).value = String(part.photoWidthCm)
  state.x = view().anchorX
  state.y = view().anchorY
  state.scale = Math.min(scaleCap(part), Math.max(8, (cm / part.photoWidthCm) * 100))
  paintDesign()
  document.querySelectorAll('#parts button').forEach((b) =>
    b.classList.toggle('active', (b as HTMLElement).dataset.part === part.id))
  if (part.id === 'forearm') {
    await setSkin(currentSkin)
  } else {
    photoImg = await loadImage(view().src)
    layerSrc.bottom = view().src
    drawPhoto()
  }
  $('lookMeta').textContent = metaText()
  $('drawerMeta').textContent = metaText()
  render()
  enterLook()
}

/* ---------- drag to rotate the canvas: three viewpoints per part ----------
   Press the skin and drag sideways to turn the body part around in
   your hand. Between the three angle photos the turn is continuous:
   the two neighbouring photos crossfade while sliding past each
   other with a slight squeeze, and the ink's anchor, bend and
   shading interpolate along, so the piece wraps around the part.
   Release and it settles onto the nearest angle (a flick carries it
   one angle further). The arrows/dots are just an assist. The auto
   showcase never rotates the canvas — only the user does. */
function viewSrc(i: number): string {
  // skin tones are forearm front-view canvases; other angles keep their photo
  if (currentPart.id === 'forearm' && i === 0) {
    return (SKIN_TONES.find((t) => t.id === currentSkin) ?? SKIN_TONES[0]).src
  }
  return currentPart.views[i].src
}

const viewImageCache = new Map<string, HTMLImageElement>()
function preloadViews() {
  for (let i = 0; i < currentPart.views.length; i++) {
    const src = viewSrc(i)
    if (!viewImageCache.has(src)) {
      void loadImage(src).then((img) => viewImageCache.set(src, img)).catch(() => {})
    }
  }
}

/* Two stacked photo layers crossfade during a turn. A layer's canvas
   is only repainted when the angle it shows changes; per frame we
   write transform/opacity only, so dragging holds 60fps. */
const layerSrc = { bottom: '', top: '' }
function ensureLayer(canvas: HTMLCanvasElement, layer: 'bottom' | 'top', viewIndex: number) {
  const src = viewSrc(viewIndex)
  if (layerSrc[layer] === src) return
  layerSrc[layer] = src
  const img = viewImageCache.get(src)
  if (img) { drawInto(canvas, img); return }
  void loadImage(src).then((loaded) => {
    viewImageCache.set(src, loaded)
    if (layerSrc[layer] === src) drawInto(canvas, loaded)
    if (layer === 'bottom' && src === viewSrc(currentView)) photoImg = loaded
  }).catch(() => {})
}

/** ink offset from the anchor, preserved while the part turns */
let rotOffset = { x: 0, y: 0 }
function captureRotOffset() {
  const a = anchorAt(viewPos)
  rotOffset = { x: state.x - a.x, y: state.y - a.y }
}
/** if a turn was interrupted mid-way, sync state to what is on screen */
function syncStateToTurn() {
  if (!rotActive) return
  const a = anchorAt(viewPos)
  state.x = Math.min(98, Math.max(2, a.x + rotOffset.x))
  state.y = Math.min(98, Math.max(2, a.y + rotOffset.y))
}

function renderRotation() {
  const { i0, i1, f } = viewPair(viewPos)
  ensureLayer(photoCanvas, 'bottom', i0)
  ensureLayer(photoTop, 'top', i1)
  // outgoing photo slides away in the drag direction, incoming slides
  // in from the other side; both squeeze a touch mid-turn, like the
  // surface foreshortening as it rolls around
  const slide = 4.5 // % of stage width
  const squeeze = (1 - 0.035 * Math.sin(Math.PI * f)).toFixed(4)
  photoCanvas.style.transform = `translateX(${(-f * slide).toFixed(2)}%) scaleX(${squeeze})`
  photoCanvas.style.opacity = '1'
  photoTop.style.transform = `translateX(${((1 - f) * slide).toFixed(2)}%) scaleX(${squeeze})`
  photoTop.style.opacity = f.toFixed(3)
  const a = anchorAt(viewPos)
  designWrap.style.left = `${Math.min(98, Math.max(2, a.x + rotOffset.x)).toFixed(2)}%`
  designWrap.style.top = `${Math.min(98, Math.max(2, a.y + rotOffset.y)).toFixed(2)}%`
  const warp = warpAt(viewPos)
  designEl.style.transform =
    `perspective(620px) rotateY(${warp.rotateY.toFixed(2)}deg) rotateX(${warp.rotateX.toFixed(2)}deg) skewY(${warp.skewY.toFixed(2)}deg) scaleX(${warp.squeezeX.toFixed(3)})`
  const n = currentPart.views.length
  updateAngleDots(((Math.round(viewPos) % n) + n) % n)
}

function finalizeRotation(target: number) {
  cancelRotationTween()
  const n = currentPart.views.length
  currentView = ((target % n) + n) % n
  viewPos = currentView
  rotActive = false
  const a = view()
  state.x = Math.min(98, Math.max(2, a.anchorX + rotOffset.x))
  state.y = Math.min(98, Math.max(2, a.anchorY + rotOffset.y))
  const src = viewSrc(currentView)
  const img = viewImageCache.get(src)
  if (img) photoImg = img
  layerSrc.bottom = ''
  ensureLayer(photoCanvas, 'bottom', currentView)
  photoCanvas.style.transform = ''
  photoCanvas.style.opacity = '1'
  photoTop.style.opacity = '0'
  photoTop.style.transform = ''
  paintDesign() // rebake curvature shading for the settled angle
  render()
  updateAngleDots(currentView)
}

let rotTweenId = 0
function cancelRotationTween() {
  rotTweenId++
}
function animateViewPos(target: number, duration = 480) {
  const token = ++rotTweenId
  rotActive = true
  if (reducedMotion || duration <= 0) {
    viewPos = target
    renderRotation()
    finalizeRotation(target)
    return
  }
  const from = viewPos
  const start = performance.now()
  const frame = (now: number) => {
    if (token !== rotTweenId) return
    const t = Math.min(1, (now - start) / duration)
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    viewPos = from + (target - from) * e
    renderRotation()
    if (t < 1) requestAnimationFrame(frame)
    else finalizeRotation(target)
  }
  requestAnimationFrame(frame)
}

/** arrows/dots: smooth-turn to an angle along the shortest way round */
function turnToAngle(index: number) {
  if (customPhoto) return
  takeOver()
  syncStateToTurn()
  cancelRotationTween()
  snapWalk()
  captureRotOffset()
  const n = currentPart.views.length
  let delta = ((index - Math.round(viewPos)) % n + n) % n
  if (delta > n / 2) delta -= n
  if (delta === 0 && Number.isInteger(viewPos)) return
  animateViewPos(Math.round(viewPos) + delta)
}
function rotateView(dir: 1 | -1) {
  if (customPhoto) return
  takeOver()
  syncStateToTurn()
  cancelRotationTween()
  snapWalk()
  captureRotOffset()
  animateViewPos(Math.round(viewPos) + dir)
}

function renderAngleDots() {
  $('angleDots').innerHTML = currentPart.views
    .map((_, i) => `<button type="button" data-angle="${i}" class="${i === currentView ? 'active' : ''}" aria-label="${t('rotateView')} ${i + 1}"></button>`)
    .join('')
}
function updateAngleDots(active: number) {
  document.querySelectorAll<HTMLElement>('#angleDots button').forEach((b) =>
    b.classList.toggle('active', Number(b.dataset.angle) === active))
}

function step(dir: 1 | -1) {
  const list = visibleDesigns()
  const i = list.findIndex((d) => d.id === state.designId)
  const next = list[(i + dir + list.length) % list.length]
  if (next) void setDesign(next, true, dir)
}


/* ---------- language ---------- */
const CAT_KEYS: Record<string, StringKey> = {
  All: 'catAll', 'Old School': 'catOldSchool', 'Neo-Traditional': 'catNeoTrad',
  'New School': 'catNewSchool', Dark: 'catDark', Realism: 'catRealism',
  'Chinese Traditional': 'catChineseTrad',
}
const META_KEYS: Record<string, StringKey> = {
  'Black & grey': 'metaBlackGrey', 'Fine line': 'metaFineLine', Japanese: 'metaJapanese',
  Traditional: 'metaTraditional', Dotwork: 'metaDotwork', Script: 'metaScript',
  Geometry: 'metaGeometry', 'Traditional color': 'metaTradColor', Chinese: 'metaChinese',
  'Old School': 'catOldSchool', 'Neo-Traditional': 'catNeoTrad', 'New School': 'catNewSchool',
  Dark: 'catDark', Realism: 'catRealism', 'Chinese Traditional': 'catChineseTrad',
  'Bold color': 'metaBoldColor', 'Cartoon color': 'metaCartoonColor',
  Blackwork: 'metaBlackwork', 'Jewel color': 'metaJewelColor',
}
const partName = (id: string) => t(id as StringKey)
const skinName = (id: string) =>
  t((id === 'light' ? 'skinLight' : id === 'medium' ? 'skinMedium' : 'skinDeep') as StringKey)

function metaText(): string {
  if (isUpload) return `${t('yourOwnPiece')} · ${t('uploadedNow')}`
  const parts = current.meta.split('·').map((x) => x.trim())
  const head = parts.slice(0, 2).map((x) => (META_KEYS[x] ? t(META_KEYS[x]) : x))
  return [...head, partName(currentPart.id)].join(' · ')
}

function updateSaveNote() {
  $('saveNote').textContent =
    saveNoteState === 'savedCloud' ? t('savedCloud')
    : saveNoteState === 'savedLocalFail' ? t('savedLocalFail').replace('{reason}', saveFailReason)
    : backendEnabled ? t('saveNoteCloud') : t('saveNoteLocal')
}

function applyLang(next: Lang) {
  lang = next
  try { localStorage.setItem('inkpreview-lang', lang) } catch { /* ignore */ }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
  const sel = $('langSelect') as HTMLSelectElement
  sel.value = lang
  sel.setAttribute('aria-label', t('language'))
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as StringKey)
  })
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria as StringKey))
  })
  document.querySelectorAll<HTMLElement>('#parts button').forEach((b) => {
    b.textContent = partName(b.dataset.part!)
  })
  document.querySelectorAll<HTMLElement>('#categories button').forEach((b) => {
    const label = b.querySelector('[data-cat-label]')
    if (label) label.textContent = t(CAT_KEYS[b.dataset.cat!])
  })
  document.querySelectorAll<HTMLElement>('#aging button').forEach((b) => {
    b.textContent = t(b.dataset.aging as StringKey)
  })
  document.querySelectorAll<HTMLElement>('#skins button').forEach((b) => {
    const id = b.dataset.skin!
    const label = b.querySelector('[data-skin-label]')
    if (label) label.textContent = skinName(id)
    b.setAttribute('aria-label', `${skinName(id)} ${t('skinSuffix')}`)
  })
  $('lookMeta').textContent = metaText()
  $('drawerMeta').textContent = metaText()
  renderAngleDots()
  updateSaveNote()
  updateShowToggle()
  renderQueue()
  renderSaved()
  render()
}

$('langSelect').innerHTML = LANGS.map(
  (l) => `<option value="${l.code}">${l.label}</option>`,
).join('')
$('langSelect').addEventListener('change', (e) => {
  applyLang((e.target as HTMLSelectElement).value as Lang)
})

// queue + categories
$('queue').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  const design = SAMPLE_DESIGNS.find((d) => d.id === btn?.dataset.id)
  if (design && design.id !== state.designId) {
    takeOver()
    const list = visibleDesigns()
    const from = list.findIndex((d) => d.id === state.designId)
    const to = list.findIndex((d) => d.id === design.id)
    void setDesign(design, true, to >= from ? 1 : -1)
  }
})
$('parts').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (btn && btn.dataset.part !== currentPart.id) { takeOver(); void setPart(btn.dataset.part!) }
})
$('anglePrev').addEventListener('click', (e) => { e.stopPropagation(); rotateView(-1) })
$('angleNext').addEventListener('click', (e) => { e.stopPropagation(); rotateView(1) })
$('angleDots').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (btn) { e.stopPropagation(); turnToAngle(Number(btn.dataset.angle)) }
})

/* Press the skin and drag sideways to turn the part around.
   Dragging left turns it left (next angle slides in from the right);
   release settles on the nearest angle, a flick carries further.
   Grabbing the ink itself still drags the ink — the design layer
   sits above the photo and takes its own pointer events. */
interface RotDrag {
  pointerId: number
  startX: number
  startPos: number
  lastPos: number
  lastT: number
  vel: number // viewpoints per second
  moved: boolean
}
let rotDrag: RotDrag | null = null
let rotRafPending = false
photoCanvas.addEventListener('pointerdown', (e) => {
  if (customPhoto || (e.pointerType === 'mouse' && e.button !== 0)) return
  takeOver() // showcase pauses while turning, resumes after a quiet spell
  syncStateToTurn()
  cancelRotationTween()
  snapWalk()
  captureRotOffset()
  rotActive = true
  rotDrag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startPos: viewPos,
    lastPos: viewPos,
    lastT: performance.now(),
    vel: 0,
    moved: false,
  }
  photoCanvas.setPointerCapture(e.pointerId)
  stage.classList.add('rotating')
})
photoCanvas.addEventListener('pointermove', (e) => {
  if (!rotDrag || e.pointerId !== rotDrag.pointerId) return
  const dx = e.clientX - rotDrag.startX
  if (Math.abs(dx) > 3) rotDrag.moved = true
  if (!rotDrag.moved) return
  // dragging across ~55% of the stage width turns one full angle
  const pxPerView = Math.max(120, stage.clientWidth * 0.55)
  viewPos = rotDrag.startPos - dx / pxPerView
  const now = performance.now()
  const dt = (now - rotDrag.lastT) / 1000
  if (dt > 0.016) {
    const instVel = (viewPos - rotDrag.lastPos) / dt
    rotDrag.vel = rotDrag.vel * 0.7 + instVel * 0.3
    rotDrag.lastPos = viewPos
    rotDrag.lastT = now
  }
  if (!rotRafPending) {
    rotRafPending = true
    requestAnimationFrame(() => { rotRafPending = false; if (rotDrag) renderRotation() })
  }
})
function endRotDrag(e: PointerEvent) {
  if (!rotDrag || e.pointerId !== rotDrag.pointerId) return
  const { moved, lastT } = rotDrag
  // holding still before release kills the flick momentum
  const vel = performance.now() - lastT > 120 ? 0 : rotDrag.vel
  rotDrag = null
  stage.classList.remove('rotating')
  if (!moved) {
    // a plain press without dragging: settle back, no angle change
    if (!Number.isInteger(viewPos)) animateViewPos(Math.round(viewPos), 260)
    else rotActive = false
    return
  }
  // flick momentum carries the turn a little past the release point
  const carry = Math.max(-1, Math.min(1, vel * 0.14))
  animateViewPos(Math.round(viewPos + carry), 320)
}
photoCanvas.addEventListener('pointerup', endRotDrag)
photoCanvas.addEventListener('pointercancel', endRotDrag)
$('showToggle').addEventListener('click', () => {
  showOn = !showOn
  showPaused = false
  holdElapsed = 0
  setProgress(0)
  if (!showOn) snapWalk()
  updateShowToggle()
})
$('categories').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (!btn) return
  takeOver()
  category = btn.dataset.cat!
  document.querySelectorAll('#categories button').forEach((b) =>
    b.classList.toggle('active', b === btn))
  const list = visibleDesigns()
  if (!list.some((d) => d.id === state.designId)) void setDesign(list[0])
  else renderQueue()
})
$('nextUp').addEventListener('click', () => {
  // tapping the NEXT card jumps to that look and restarts the
  // auto-showcase clock, so the new piece gets its full hold
  holdElapsed = 0
  setProgress(0)
  step(1)
})
$('prevBtn').addEventListener('click', () => { takeOver(); step(-1) })
$('nextBtn').addEventListener('click', () => { takeOver(); step(1) })
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { takeOver(); step(-1) }
  if (e.key === 'ArrowRight') { takeOver(); step(1) }
  if (e.key === 'Escape') closeDrawer()
})

// drawer
function openDrawer() {
  takeOver()
  $('drawer').classList.add('open')
  $('scrim').classList.add('open')
}
function closeDrawer() {
  $('drawer').classList.remove('open')
  $('scrim').classList.remove('open')
}
$('openDrawer').addEventListener('click', openDrawer)
$('closeDrawer').addEventListener('click', closeDrawer)
$('scrim').addEventListener('click', closeDrawer)

// skins
$('skins').innerHTML = SKIN_TONES.map(
  (t) => `<button data-id="${t.id}" aria-label="${t.name}" data-skin="${t.id}"><img alt="" src="${t.src}" /><span data-skin-label>${t.name}</span></button>`,
).join('')
$('skins').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (btn) { takeOver(); void setSkin(btn.dataset.id!) }
})

// uploads
$('designUpload').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  takeOver()
  const img = await fileToImage(file)
  designCanvas = removeWhite(img)
  state.scale = Math.min(state.scale, scaleCap(currentPart))
  paintDesign()
  state.designId = 'upload'
  isUpload = true
  designName = file.name.replace(/\.[^.]+$/, '')
  $('lookIndex').textContent = '—'
  $('lookName').textContent = designName
  $('lookMeta').textContent = metaText()
  $('drawerIndex').textContent = '—'
  $('drawerName').textContent = designName
  $('drawerMeta').textContent = metaText()
  renderQueue()
  render()
  walkIn()
})
$('photoUpload').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  takeOver()
  if (rotActive) finalizeRotation(Math.round(viewPos))
  customPhoto = true // own photo has no other angles: rotation off
  stage.classList.add('custom-photo')
  photoImg = await fileToImage(file)
  layerSrc.bottom = ''
  drawPhoto()
  document.querySelectorAll('#skins button').forEach((b) => b.classList.remove('active'))
})
$('photoWidthCm').addEventListener('input', (e) => {
  state.photoWidthCm = Number((e.target as HTMLInputElement).value) || 18
  render()
})

// sliders
$('size').addEventListener('input', (e) => { state.scale = Number((e.target as HTMLInputElement).value); render() })
$('rotation').addEventListener('input', (e) => { state.rotation = Number((e.target as HTMLInputElement).value); render() })
$('opacity').addEventListener('input', (e) => { state.opacity = Number((e.target as HTMLInputElement).value) / 100; render() })
$('softness').addEventListener('input', (e) => { state.softness = Number((e.target as HTMLInputElement).value) / 10; render() })
$('compare').addEventListener('input', (e) => { state.compare = Number((e.target as HTMLInputElement).value); render() })
$('aging').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (!btn) return
  state.aging = btn.dataset.aging as Aging
  document.querySelectorAll('#aging button').forEach((b) => b.classList.toggle('active', b === btn))
  render()
})

// drag / wheel / reset — a clean click (no drag) opens the details drawer
let dragging: { dx: number; dy: number; moved: boolean } | null = null
designWrap.addEventListener('pointerdown', (e) => {
  takeOver()
  if (rotActive) finalizeRotation(Math.round(viewPos))
  snapWalk()
  const r = stage.getBoundingClientRect()
  dragging = {
    dx: state.x - ((e.clientX - r.left) / r.width) * 100,
    dy: state.y - ((e.clientY - r.top) / r.height) * 100,
    moved: false,
  }
  designWrap.setPointerCapture(e.pointerId)
})
designWrap.addEventListener('pointermove', (e) => {
  if (!dragging) return
  const r = stage.getBoundingClientRect()
  const nx = Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100 + dragging.dx))
  const ny = Math.min(98, Math.max(2, ((e.clientY - r.top) / r.height) * 100 + dragging.dy))
  if (Math.abs(nx - state.x) + Math.abs(ny - state.y) > 0.4) dragging.moved = true
  state.x = nx; state.y = ny
  render()
})
designWrap.addEventListener('pointerup', () => {
  if (dragging && !dragging.moved) openDrawer()
  dragging = null
})
stage.addEventListener('wheel', (e) => {
  e.preventDefault()
  takeOver()
  state.scale = Math.min(90, Math.max(12, state.scale - Math.sign(e.deltaY) * 2))
  render()
}, { passive: false })
designWrap.addEventListener('dblclick', () => {
  Object.assign(state, { x: view().anchorX, y: view().anchorY, rotation: 0 })
  render()
})

// hovering the stage holds the pose; gentle parallax for depth
stage.addEventListener('pointerenter', () => { hoverHold = true })
stage.addEventListener('pointerleave', () => {
  hoverHold = false
  stage.style.transform = ''
})
if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
  document.querySelector('.stage-area')!.addEventListener('pointermove', (e) => {
    if (rotDrag) return // don't tilt the stage while turning the part
    const r = stage.getBoundingClientRect()
    const dx = ((e as PointerEvent).clientX - (r.left + r.width / 2)) / r.width
    const dy = ((e as PointerEvent).clientY - (r.top + r.height / 2)) / r.height
    stage.style.transform =
      `perspective(1400px) rotateY(${(dx * 2.2).toFixed(2)}deg) rotateX(${(-dy * 1.6).toFixed(2)}deg)`
  })
}

// export
function download(canvas: HTMLCanvasElement, name: string) {
  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = name
  a.click()
}

function exportPreview() {
  if (!designCanvas) return
  const W = photoCanvas.width, H = photoCanvas.height
  const out = document.createElement('canvas')
  out.width = W; out.height = H
  const ctx = out.getContext('2d')!
  ctx.drawImage(photoCanvas, 0, 0)
  const aging = AGING[state.aging]
  const ink = designCanvas
  const dw = (state.scale / 100) * W
  const dh = dw * (ink.height / ink.width)
  ctx.save()
  ctx.translate((state.x / 100) * W, (state.y / 100) * H)
  ctx.rotate((state.rotation * Math.PI) / 180)
  ctx.transform(warpAt(viewPos).squeezeX, Math.tan((warpAt(viewPos).skewY * Math.PI) / 180), 0, 1, 0, 0)
  ctx.globalAlpha = state.opacity * aging.opacity
  ctx.globalCompositeOperation = 'multiply'
  ctx.filter = `blur(${((state.softness + aging.blur) * W) / 1000}px) contrast(${1 - aging.fade * 0.45}) brightness(${1 + aging.fade * 0.55})`
  ctx.drawImage(ink, -dw / 2, -dh / 2, dw, dh)
  ctx.restore()
  ctx.filter = 'none'
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 0.9
  ctx.fillStyle = '#111'
  ctx.font = '500 30px Georgia, serif'
  const cm = designWidthCm()
  ctx.fillText(`${current.index}  ${designName} — ${cm.toFixed(1)} cm · ${t(state.aging)}`, 40, H - 44)
  ctx.font = '600 20px system-ui, sans-serif'
  ctx.fillText('I N K P R E V I E W', 40, 56)
  download(out, 'inkpreview-preview.png')
}

function exportStencil() {
  if (!designCanvas) return
  const out = document.createElement('canvas')
  out.width = designCanvas.width; out.height = designCanvas.height
  const ctx = out.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, out.width, out.height)
  const src = designCanvas.getContext('2d')!.getImageData(0, 0, out.width, out.height)
  const dst = ctx.createImageData(out.width, out.height)
  for (let i = 0; i < src.data.length; i += 4) {
    const ink = src.data[i + 3] > 90
    dst.data[i] = dst.data[i + 1] = dst.data[i + 2] = ink ? 20 : 255
    dst.data[i + 3] = 255
  }
  ctx.putImageData(dst, 0, 0)
  download(out, 'inkpreview-stencil.png')
}
$('exportPreview').addEventListener('click', exportPreview)
$('exportStencil').addEventListener('click', exportStencil)

// save (local now, cloud when backend is deployed)
interface SavedDesign { name: string; at: string; state: State }
function loadSaved(): SavedDesign[] {
  try { return JSON.parse(localStorage.getItem('inkpreview-designs') ?? '[]') } catch { return [] }
}
function renderSaved() {
  const list = loadSaved()
  $('savedList').innerHTML = list.length
    ? `<h3>${t('savedLooks')}</h3>` + list.map((s, i) =>
        `<button class="saved-item" data-i="${i}">${s.name} · ${((s.state.scale / 100) * s.state.photoWidthCm).toFixed(1)} cm</button>`).join('')
    : ''
}
$('savedList').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (!btn) return
  const saved = loadSaved()[Number(btn.dataset.i)]
  if (!saved) return
  const design = SAMPLE_DESIGNS.find((d) => d.id === saved.state.designId)
  Object.assign(state, saved.state)
  if (design) {
    void setDesign(design, false).then(() => { Object.assign(state, saved.state); render() })
  }
  document.querySelectorAll('#aging button').forEach((b) =>
    b.classList.toggle('active', (b as HTMLElement).dataset.aging === state.aging))
  render()
})
$('saveDesign').addEventListener('click', async () => {
  const entry: SavedDesign = { name: designName, at: new Date().toISOString(), state: { ...state } }
  const list = [entry, ...loadSaved()].slice(0, 12)
  localStorage.setItem('inkpreview-designs', JSON.stringify(list))
  renderSaved()
  if (backendEnabled) {
    const res = await saveDesignToCloud(designName, {
      designId: state.designId, x: state.x, y: state.y, scale: state.scale,
      rotation: state.rotation, opacity: state.opacity, softness: state.softness,
      aging: state.aging, widthCm: designWidthCm(),
    })
    saveNoteState = res.ok ? 'savedCloud' : 'savedLocalFail'
    saveFailReason = res.reason ?? ''
    updateSaveNote()
  } else {
    saveNoteState = 'default'
    updateSaveNote()
  }
})

applyLang(lang)
renderAngleDots()
preloadViews()
void (async () => {
  await setSkin('light')
  await setDesign(SAMPLE_DESIGNS[0])
  renderSaved()
  render()
  startShow()
})()
