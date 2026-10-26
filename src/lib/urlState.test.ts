import { describe, expect, it } from 'vitest'
import { buildShareUrl, decodeSetup, encodeSetup, hasSetupParams } from './urlState'
import { DEFAULT_SETUP } from './setup'
import { makeSetup } from '../test/makeSpecies'
import type { TankSetup } from '../types'

const known = new Set(['neon-tetra', 'bronze-cory', 'betta'])
const isKnown = (id: string) => known.has(id)
const roundTrip = (setup: TankSetup) => decodeSetup(encodeSetup(setup), isKnown)

describe('URL state', () => {
  it('round-trips the default setup', () => {
    expect(roundTrip(DEFAULT_SETUP)).toEqual(DEFAULT_SETUP)
  })

  it('round-trips a full setup exactly', () => {
    const setup = makeSetup({
      units: 'imperial',
      lengthCm: 76.2,
      widthCm: 30.5,
      heightCm: 40.6,
      waterVolumeOverrideL: 75.7,
      plants: 'moderate',
      filtersLph: [378.5, 200],
      stock: [
        { speciesId: 'neon-tetra', quantity: 12 },
        { speciesId: 'bronze-cory', quantity: 6 },
        { speciesId: 'betta', quantity: 1 },
      ],
    })
    expect(roundTrip(setup)).toEqual(setup)
  })

  it('produces a compact query string that needs no escaping', () => {
    const qs = encodeSetup(makeSetup({ stock: [{ speciesId: 'neon-tetra', quantity: 10 }] }))
    expect(qs).toBe('u=m&d=60x30x36&f=400&s=neon-tetra.10')
  })

  it('encodes the plant level only when the tank is planted', () => {
    expect(encodeSetup(makeSetup())).not.toContain('p=')
    expect(encodeSetup(makeSetup({ plants: 'heavy' }))).toContain('p=h')
    expect(decodeSetup('?p=zzz', isKnown)?.plants).toBe('none')
  })

  it('encodes an unknown (typical) filter as "t"', () => {
    const setup = makeSetup({ filtersLph: [null, 200] })
    expect(encodeSetup(setup)).toContain('f=t_200')
    expect(roundTrip(setup)?.filtersLph).toEqual([null, 200])
  })

  it('rounds values to one decimal place', () => {
    const decoded = roundTrip(makeSetup({ lengthCm: 60.96, filtersLph: [378.54118] }))
    expect(decoded?.lengthCm).toBe(61)
    expect(decoded?.filtersLph).toEqual([378.5])
  })

  it('returns null when the URL has no setup', () => {
    expect(decodeSetup('', isKnown)).toBeNull()
    expect(decodeSetup('?utm_source=x', isKnown)).toBeNull()
    expect(hasSetupParams('?s=betta.1')).toBe(true)
  })

  it('survives tampered or partial links', () => {
    const setup = decodeSetup('?d=abc&f=-5_nope&s=unknown-fish.3_neon-tetra.0_betta.2_betta.1_garbage', isKnown)
    expect(setup).toEqual({
      ...DEFAULT_SETUP,
      filtersLph: [0, 0],
      stock: [{ speciesId: 'betta', quantity: 3 }],
    })
  })

  it('builds a full share URL on the current page', () => {
    const url = buildShareUrl(DEFAULT_SETUP, 'https://example.com/app/?old=1#top')
    expect(url).toBe(`https://example.com/app/?${encodeSetup(DEFAULT_SETUP)}`)
  })
})
