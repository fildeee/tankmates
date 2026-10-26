import { describe, expect, it } from 'vitest'
import { addSpecies, clearStock, DEFAULT_SETUP, removeSpecies, setQuantity } from './setup'
import { MAX_QUANTITY } from './constants'
import { makeSpecies } from '../test/makeSpecies'

const schooler = makeSpecies({ id: 'schooler', minGroupSize: 6 })
const solo = makeSpecies({ id: 'solo' })

describe('stock updates', () => {
  it('adds one of a new species, whatever its group size', () => {
    expect(addSpecies(DEFAULT_SETUP, schooler).stock).toEqual([{ speciesId: 'schooler', quantity: 1 }])
    expect(addSpecies(DEFAULT_SETUP, solo).stock).toEqual([{ speciesId: 'solo', quantity: 1 }])
  })

  it('adds one more when the species is already present', () => {
    const once = addSpecies(DEFAULT_SETUP, schooler)
    expect(addSpecies(once, schooler).stock).toEqual([{ speciesId: 'schooler', quantity: 2 }])
  })

  it('clamps quantities', () => {
    const s = addSpecies(DEFAULT_SETUP, solo)
    expect(setQuantity(s, 'solo', 0).stock[0].quantity).toBe(1)
    expect(setQuantity(s, 'solo', 5000).stock[0].quantity).toBe(MAX_QUANTITY)
    expect(setQuantity(s, 'solo', NaN).stock[0].quantity).toBe(1)
  })

  it('removes and clears species but keeps the tank', () => {
    const s = addSpecies(addSpecies(DEFAULT_SETUP, solo), schooler)
    expect(removeSpecies(s, 'solo').stock.map((e) => e.speciesId)).toEqual(['schooler'])
    expect(clearStock(s)).toEqual(DEFAULT_SETUP)
  })
})
