import type { PlantLevel, TankSetup } from '../types'
import { sanitizeSetup, type IsKnownSpecies } from './setup'

/*
 * Share links use short, readable query parameters that never need escaping:
 *   ?u=m&d=60x30x36&v=55&p=m&f=400_200&s=neon-tetra.10_bronze-cory.6
 *   u = units (m | i), d = length x width x height in cm, v = water volume override in L,
 *   p = plants (n | l | m | h, left out when none),
 *   f = filter flows in L/h ("t" = typical, flow unknown), s = species id.quantity pairs.
 * Values are always metric so a link means the same thing whatever unit the viewer prefers.
 */

const KEYS = ['u', 'd', 'v', 'p', 'f', 's'] as const

const PLANT_CODES: Record<PlantLevel, string> = { none: 'n', low: 'l', moderate: 'm', heavy: 'h' }

const num = (n: number) => String(Math.round(n * 10) / 10)

export function encodeSetup(setup: TankSetup): string {
  const params = new URLSearchParams()
  params.set('u', setup.units === 'imperial' ? 'i' : 'm')
  params.set('d', [setup.lengthCm, setup.widthCm, setup.heightCm].map(num).join('x'))
  if (setup.waterVolumeOverrideL != null) params.set('v', num(setup.waterVolumeOverrideL))
  if (setup.plants !== 'none') params.set('p', PLANT_CODES[setup.plants])
  params.set('f', setup.filtersLph.map((f) => (f == null ? 't' : num(f))).join('_'))
  if (setup.stock.length > 0) {
    params.set('s', setup.stock.map((e) => `${e.speciesId}.${e.quantity}`).join('_'))
  }
  return params.toString()
}

export function hasSetupParams(search: string): boolean {
  const params = new URLSearchParams(search)
  return KEYS.some((k) => params.has(k))
}

/** Rebuild a setup from a query string, or null if the URL does not describe one. */
export function decodeSetup(search: string, isKnown: IsKnownSpecies): TankSetup | null {
  if (!hasSetupParams(search)) return null
  const params = new URLSearchParams(search)
  const [lengthCm, widthCm, heightCm] = (params.get('d') ?? '').split('x')
  const stock = (params.get('s') ?? '')
    .split('_')
    .filter(Boolean)
    .map((pair) => {
      const dot = pair.lastIndexOf('.')
      return dot > 0 ? { speciesId: pair.slice(0, dot), quantity: pair.slice(dot + 1) } : null
    })
  return sanitizeSetup(
    {
      units: params.get('u') === 'i' ? 'imperial' : 'metric',
      lengthCm,
      widthCm,
      heightCm,
      waterVolumeOverrideL: params.get('v'),
      plants: (Object.keys(PLANT_CODES) as PlantLevel[]).find((k) => PLANT_CODES[k] === params.get('p')),
      filtersLph: params.get('f')?.split('_').map((f) => (f === 't' ? null : f)),
      stock,
    },
    isKnown,
  )
}

/** Full shareable URL for a setup, based on the current page (or a given base URL). */
export function buildShareUrl(setup: TankSetup, base: string): string {
  const url = new URL(base)
  url.search = encodeSetup(setup)
  url.hash = ''
  return url.toString()
}
