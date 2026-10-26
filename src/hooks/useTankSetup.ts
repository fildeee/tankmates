import { useEffect, useState } from 'react'
import type { TankSetup } from '../types'
import { DEFAULT_SETUP } from '../lib/setup'

/** Saved by earlier versions; removed so no old tank can come back. */
const LEGACY_STORAGE_KEY = 'tankmates:setup:v1'

/** The user's tank. Every visit starts empty and nothing is kept between visits. */
export function useTankSetup() {
  const [setup, setSetup] = useState<TankSetup>(DEFAULT_SETUP)

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
      // Storage may be blocked; there is nothing to clean up then.
    }
    // Drop setup parameters left in old links so the address bar matches the empty tank.
    if (window.location.search) {
      try {
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.hash}`)
      } catch {
        // Some embedded browsers block history updates.
      }
    }
  }, [])

  return [setup, setSetup] as const
}
