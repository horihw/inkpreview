// Amplify Gen 3 backend access (managed Postgres + sign-in + Data API).
// Follows the aws-amplify skill: browser code uses createClient(url, key)
// with both values inlined at build time (see vite.config.ts). When the app
// is not deployed with a backend yet, these are empty and InkPreview runs
// fully locally — photos never leave the browser either way.
import { createClient } from '@aws-amplifygen3/backend-client-js'

export interface DesignSettings {
  designId: string
  x: number
  y: number
  scale: number
  rotation: number
  opacity: number
  softness: number
  aging: string
  widthCm: number
}

const url = __AMPLIFY_BACKEND_URL__
const publishableKey = __AMPLIFY_BACKEND_PUBLISHABLE_KEY__

export const backendEnabled = Boolean(url && publishableKey)
const backend = backendEnabled ? createClient(url, publishableKey) : null

export async function saveDesignToCloud(name: string, settings: DesignSettings) {
  if (!backend) return { ok: false, reason: 'local-only' as const }
  const { data, error } = await backend
    .from('designs')
    .insert({ name, settings })
    .select('id, share_token')
    .single()
  if (error) return { ok: false, reason: error.message }
  return { ok: true as const, id: data.id, shareToken: data.share_token }
}

export async function loadSharedDesign(shareToken: string) {
  if (!backend) return null
  const { data, error } = await backend
    .from('designs')
    .select('name, settings')
    .eq('share_token', shareToken)
    .eq('is_public', true)
    .maybeSingle()
  if (error || !data) return null
  return data as { name: string; settings: DesignSettings }
}
