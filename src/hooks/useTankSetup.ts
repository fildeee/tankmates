import { useEffect, useState } from 'react'
import type { TankSetup } from '../types'
import { getSpecies } from '../data'
import { DEFAULT_SETUP } from '../lib/setup'
import { loadSavedSetup, saveSetup } from '../lib/storage'
import { decodeSetup, encodeSetup } from '../lib/urlState'

const isKnown = (id: string) => getSpecies(id) !== undefined

/** A shared link wins over the saved setup, which wins over the defaults. */
function initialSetup(): TankSetup {
  return decodeSetup(window.location.search, isKnown) ?? loadSavedSetup(isKnown) ?? DEFAULT_SETUP
}

/**
 * The single source of truth for the user's tank. Every change is saved to
 * localStorage and mirrored into the address bar so the URL is always shareable.
 */
export function useTankSetup() {
  const [setup, setSetup] = useState<TankSetup>(initialSetup)

  useEffect(() => {
    saveSetup(setup)
    try {
      const url = `${window.location.pathname}?${encodeSetup(setup)}${window.location.hash}`
      window.history.replaceState(window.history.state, '', url)
    } catch {
      // Some embedded browsers block history updates; the copy link button still works.
    }
  }, [setup])

  return [setup, setSetup] as const
}
