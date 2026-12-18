// Sample artwork created for InkPreview (AI-generated flash sheets, no
// third-party designs). Designs sit on white, exactly like a flash-sheet
// scan, so the white-removal pipeline treats samples and user uploads the
// same way. The twenty-six sample looks are the shop window and a source of
// inspiration, grouped by tattoo style the way clients actually choose —
// style first, then design. The main event is the client's own uploaded
// design. Skin canvases are studio-style photographs on a white seamless
// background, matching the gallery look.

import {
  osSwallowRoseUrl,
  osAnchorUrl,
  osPantherUrl,
  osDaggerHeartUrl,
  ntFoxPeonyUrl,
  ntMothMoonUrl,
  ntSerpentUrl,
  ntOwlUrl,
  nsFrogUrl,
  nsOctopusUrl,
  nsSharkUrl,
  nsSpaceCatUrl,
  darkMothUrl,
  darkRavenUrl,
  darkMaskUrl,
  darkBatUrl,
  realLionUrl,
  realStatueUrl,
  realRoseUrl,
  realWolfUrl,
  azureDragonUrl,
  qilinUrl,
  tigerPeonyUrl,
  colorKoiUrl,
  cranePineUrl,
  phoenixPeonyUrl,
  skinLightUrl,
  skinMediumUrl,
  skinDeepUrl,
  skinThighUrl,
  skinUpperArmUrl,
  skinLegUrl,
  skinForearmAngle2Url,
  skinForearmAngle3Url,
  skinUpperArmAngle2Url,
  skinUpperArmAngle3Url,
  skinThighAngle2Url,
  skinThighAngle3Url,
  skinLegAngle2Url,
  skinLegAngle3Url,
} from './assets-data'

export interface SampleDesign {
  id: string
  index: string
  name: string
  category: string
  meta: string
  src: string
  /** design width as % of stage width when it first walks on */
  defaultScale: number
  defaultY: number
}

export const CATEGORIES = [
  'All',
  'Old School',
  'Neo-Traditional',
  'New School',
  'Dark',
  'Realism',
  'Chinese Traditional',
] as const

// Runway order rotates through the six styles so the opening looks already
// show the full contrast: bold flat colour, cartoon saturation, Chinese
// traditional colour, blackwork dark, jewel-tone neo-traditional, and
// outline-free realism.
export const SAMPLE_DESIGNS: SampleDesign[] = [
  { id: 'os-swallow-rose', index: '01', name: 'Swallow & Rose', category: 'Old School', meta: 'Old School · Bold color · Forearm', src: osSwallowRoseUrl, defaultScale: 42, defaultY: 46 },
  { id: 'ns-frog', index: '02', name: 'Skate Frog', category: 'New School', meta: 'New School · Cartoon color · Forearm', src: nsFrogUrl, defaultScale: 40, defaultY: 46 },
  { id: 'azure-dragon', index: '03', name: 'Azure Dragon', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: azureDragonUrl, defaultScale: 40, defaultY: 46 },
  { id: 'dark-mask', index: '04', name: 'Demon Mask', category: 'Dark', meta: 'Dark · Blackwork · Forearm', src: darkMaskUrl, defaultScale: 38, defaultY: 46 },
  { id: 'nt-fox-peony', index: '05', name: 'Fox & Peonies', category: 'Neo-Traditional', meta: 'Neo-Traditional · Jewel color · Forearm', src: ntFoxPeonyUrl, defaultScale: 40, defaultY: 46 },
  { id: 'real-lion', index: '06', name: 'Lion', category: 'Realism', meta: 'Realism · Black & grey · Forearm', src: realLionUrl, defaultScale: 40, defaultY: 46 },
  { id: 'os-panther', index: '07', name: 'Black Panther', category: 'Old School', meta: 'Old School · Bold color · Forearm', src: osPantherUrl, defaultScale: 42, defaultY: 46 },
  { id: 'ns-shark', index: '08', name: 'Gold Chain Shark', category: 'New School', meta: 'New School · Cartoon color · Forearm', src: nsSharkUrl, defaultScale: 40, defaultY: 46 },
  { id: 'tiger-peony', index: '09', name: 'Tiger & Peony', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: tigerPeonyUrl, defaultScale: 38, defaultY: 46 },
  { id: 'dark-raven', index: '10', name: 'Raven & Eye', category: 'Dark', meta: 'Dark · Blackwork · Forearm', src: darkRavenUrl, defaultScale: 38, defaultY: 46 },
  { id: 'nt-moth-moon', index: '11', name: 'Moth & Moon Phases', category: 'Neo-Traditional', meta: 'Neo-Traditional · Jewel color · Forearm', src: ntMothMoonUrl, defaultScale: 42, defaultY: 46 },
  { id: 'real-rose', index: '12', name: 'Rose with Dew', category: 'Realism', meta: 'Realism · Black & grey · Forearm', src: realRoseUrl, defaultScale: 38, defaultY: 46 },
  { id: 'os-anchor', index: '13', name: 'Anchor & Rope', category: 'Old School', meta: 'Old School · Bold color · Forearm', src: osAnchorUrl, defaultScale: 36, defaultY: 46 },
  { id: 'ns-octopus', index: '14', name: 'Octopus Chef', category: 'New School', meta: 'New School · Cartoon color · Forearm', src: nsOctopusUrl, defaultScale: 40, defaultY: 46 },
  { id: 'qilin', index: '15', name: 'Qilin', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: qilinUrl, defaultScale: 38, defaultY: 46 },
  { id: 'dark-moth', index: '16', name: 'Skull Moth', category: 'Dark', meta: 'Dark · Blackwork · Forearm', src: darkMothUrl, defaultScale: 42, defaultY: 46 },
  { id: 'nt-serpent', index: '17', name: 'Serpent & Blooms', category: 'Neo-Traditional', meta: 'Neo-Traditional · Jewel color · Forearm', src: ntSerpentUrl, defaultScale: 38, defaultY: 46 },
  { id: 'real-wolf', index: '18', name: 'Wolf', category: 'Realism', meta: 'Realism · Black & grey · Forearm', src: realWolfUrl, defaultScale: 38, defaultY: 46 },
  { id: 'os-dagger-heart', index: '19', name: 'Dagger & Heart', category: 'Old School', meta: 'Old School · Bold color · Forearm', src: osDaggerHeartUrl, defaultScale: 38, defaultY: 46 },
  { id: 'ns-spacecat', index: '20', name: 'Space Cat', category: 'New School', meta: 'New School · Cartoon color · Forearm', src: nsSpaceCatUrl, defaultScale: 40, defaultY: 46 },
  { id: 'phoenix-peony', index: '21', name: 'Phoenix & Peony', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: phoenixPeonyUrl, defaultScale: 36, defaultY: 46 },
  { id: 'dark-bat', index: '22', name: 'Bat & Rose Window', category: 'Dark', meta: 'Dark · Blackwork · Forearm', src: darkBatUrl, defaultScale: 40, defaultY: 46 },
  { id: 'nt-owl', index: '23', name: 'Owl in Frame', category: 'Neo-Traditional', meta: 'Neo-Traditional · Jewel color · Forearm', src: ntOwlUrl, defaultScale: 38, defaultY: 46 },
  { id: 'real-statue', index: '24', name: 'Classical Statue', category: 'Realism', meta: 'Realism · Black & grey · Forearm', src: realStatueUrl, defaultScale: 36, defaultY: 46 },
  { id: 'color-koi', index: '25', name: 'Koi & Lotus', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: colorKoiUrl, defaultScale: 36, defaultY: 46 },
  { id: 'crane-pine', index: '26', name: 'Crane & Pine', category: 'Chinese Traditional', meta: 'Chinese Traditional · Traditional color · Forearm', src: cranePineUrl, defaultScale: 38, defaultY: 46 },
]

export const SKIN_TONES = [
  { id: 'light', name: 'Light', src: skinLightUrl },
  { id: 'medium', name: 'Medium', src: skinMediumUrl },
  { id: 'deep', name: 'Deep', src: skinDeepUrl },
]

export interface PartView {
  src: string
  anchorX: number
  anchorY: number
  warp: { rotateY: number; rotateX: number; skewY: number; squeezeX: number; shade: number }
}

export interface BodyPart {
  id: string
  name: string
  src: string
  /** where a design lands on this canvas, % of stage */
  anchorX: number
  anchorY: number
  /** real-world width of the photo frame, for centimetre calibration */
  photoWidthCm: number
  /** largest sensible design width on this canvas, % of stage */
  maxScale: number
  note: string
  /** surface curvature: the design is bent to hug this body part */
  warp: { rotateY: number; rotateX: number; skewY: number; squeezeX: number; shade: number }
  /** three viewpoints of the same part — tap the canvas to rotate */
  views: PartView[]
}

export const BODY_PARTS: BodyPart[] = [
  // anchors calibrated against the canvas photos: forearm centred on the
  // inner arm, upper arm centred on the outer arm (the classic tattoo
  // spot, so pieces land big), thigh centred on the outer thigh (a broad
  // canvas left of frame, so pieces land big and crisp), leg centred on
  // the calf belly (the calf sits left of frame)
  { id: 'forearm', name: 'Forearm', src: skinLightUrl, anchorX: 50, anchorY: 45, photoWidthCm: 18, maxScale: 56, note: 'Inner forearm', warp: { rotateY: -7, rotateX: 2, skewY: 0, squeezeX: 0.96, shade: 0.16 }, views: [
    { src: skinLightUrl, anchorX: 50, anchorY: 45, warp: { rotateY: -7, rotateX: 2, skewY: 0, squeezeX: 0.96, shade: 0.16 } },
    { src: skinForearmAngle2Url, anchorX: 46, anchorY: 50, warp: { rotateY: 22, rotateX: 2, skewY: 2, squeezeX: 0.86, shade: 0.3 } },
    { src: skinForearmAngle3Url, anchorX: 48, anchorY: 50, warp: { rotateY: -14, rotateX: 2, skewY: -1, squeezeX: 0.92, shade: 0.24 } },
  ] },
  { id: 'upperArm', name: 'Upper arm', src: skinUpperArmUrl, anchorX: 48, anchorY: 42, photoWidthCm: 24, maxScale: 34, note: 'Outer upper arm', warp: { rotateY: 8, rotateX: 1, skewY: 0.5, squeezeX: 0.94, shade: 0.2 }, views: [
    { src: skinUpperArmUrl, anchorX: 48, anchorY: 42, warp: { rotateY: 8, rotateX: 1, skewY: 0.5, squeezeX: 0.94, shade: 0.2 } },
    { src: skinUpperArmAngle2Url, anchorX: 64, anchorY: 44, warp: { rotateY: -18, rotateX: 1, skewY: -1, squeezeX: 0.9, shade: 0.26 } },
    { src: skinUpperArmAngle3Url, anchorX: 50, anchorY: 48, warp: { rotateY: 20, rotateX: 1, skewY: 1, squeezeX: 0.88, shade: 0.28 } },
  ] },
  { id: 'thigh', name: 'Thigh', src: skinThighUrl, anchorX: 32, anchorY: 45, photoWidthCm: 28, maxScale: 40, note: 'Outer thigh', warp: { rotateY: 9, rotateX: 1, skewY: 0.5, squeezeX: 0.93, shade: 0.2 }, views: [
    { src: skinThighUrl, anchorX: 32, anchorY: 45, warp: { rotateY: 9, rotateX: 1, skewY: 0.5, squeezeX: 0.93, shade: 0.2 } },
    { src: skinThighAngle2Url, anchorX: 50, anchorY: 45, warp: { rotateY: -6, rotateX: 1, skewY: 0, squeezeX: 0.96, shade: 0.16 } },
    { src: skinThighAngle3Url, anchorX: 38, anchorY: 53, warp: { rotateY: 24, rotateX: 1, skewY: 2, squeezeX: 0.85, shade: 0.32 } },
  ] },
  { id: 'leg', name: 'Leg', src: skinLegUrl, anchorX: 40, anchorY: 42, photoWidthCm: 22, maxScale: 40, note: 'Calf', warp: { rotateY: 11, rotateX: 2, skewY: 1.5, squeezeX: 0.92, shade: 0.24 }, views: [
    { src: skinLegUrl, anchorX: 40, anchorY: 42, warp: { rotateY: 11, rotateX: 2, skewY: 1.5, squeezeX: 0.92, shade: 0.24 } },
    { src: skinLegAngle2Url, anchorX: 42, anchorY: 45, warp: { rotateY: -8, rotateX: 2, skewY: 0, squeezeX: 0.94, shade: 0.2 } },
    { src: skinLegAngle3Url, anchorX: 45, anchorY: 42, warp: { rotateY: 14, rotateX: 2, skewY: 1, squeezeX: 0.9, shade: 0.26 } },
  ] },
]
