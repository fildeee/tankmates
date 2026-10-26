import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadSavedSetup, saveSetup, STORAGE_KEY } from './storage'
import { DEFAULT_SETUP } from './setup'
import { makeSetup } from '../test/makeSpecies'

function fakeStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('storage', () => {
  it('saves and loads a setup', () => {
    vi.stubGlobal('window', { localStorage: fakeStorage() })
    const setup = makeSetup({ stock: [{ speciesId: 'betta', quantity: 1 }] })
    saveSetup(setup)
    expect(loadSavedSetup(() => true)).toEqual(setup)
  })

  it('returns null when nothing is saved', () => {
    vi.stubGlobal('window', { localStorage: fakeStorage() })
    expect(loadSavedSetup(() => true)).toBeNull()
  })

  it('ignores corrupt data', () => {
    const storage = fakeStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    vi.stubGlobal('window', { localStorage: storage })
    expect(loadSavedSetup(() => true)).toBeNull()
  })

  it('never throws when storage is unavailable', () => {
    const throwing = {
      get localStorage(): Storage {
        throw new Error('blocked')
      },
    }
    vi.stubGlobal('window', throwing)
    expect(() => saveSetup(DEFAULT_SETUP)).not.toThrow()
    expect(loadSavedSetup(() => true)).toBeNull()

    vi.stubGlobal('window', {
      localStorage: { ...fakeStorage(), setItem: () => { throw new Error('quota') }, getItem: () => { throw new Error('nope') } },
    })
    expect(() => saveSetup(DEFAULT_SETUP)).not.toThrow()
    expect(loadSavedSetup(() => true)).toBeNull()
  })
})
