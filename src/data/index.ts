import type { Species } from '../types'
import batch01 from './species/batch-01-tetras-characins.json'
import batch02 from './species/batch-02-rasboras-danios-barbs.json'
import batch03 from './species/batch-03-livebearers-killifish-rainbowfish.json'
import batch04 from './species/batch-04-bettas-gouramis-cichlids.json'
import batch05 from './species/batch-05-catfish-loaches.json'
import batch06 from './species/batch-06-african-american-cichlids.json'
import batch07 from './species/batch-07-coldwater-oddballs-invertebrates.json'

/**
 * All species, merged from the batch files in ./species.
 * To add a batch: create the JSON file, import it here and add it to the list.
 */
export const SPECIES: readonly Species[] = [...batch01, ...batch02, ...batch03, ...batch04, ...batch05, ...batch06, ...batch07] as Species[]

const byId = new Map(SPECIES.map((s) => [s.id, s]))

export function getSpecies(id: string): Species | undefined {
  return byId.get(id)
}
