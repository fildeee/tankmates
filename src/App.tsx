import { useCallback, useId, useMemo, useState } from 'react'
import type { Species } from './types'
import { getSpecies } from './data'
import { calculateMetrics } from './lib/calculations'
import { buildWarnings, resolveStock, sharedRange } from './lib/compatibility'
import { addSpecies, clearStock, removeSpecies, setQuantity } from './lib/setup'
import { useTankSetup } from './hooks/useTankSetup'
import { useMediaQuery } from './hooks/useMediaQuery'
import { Header } from './components/Header'
import { TankForm } from './components/TankForm'
import { FilterForm } from './components/FilterForm'
import { PlantForm } from './components/PlantForm'
import { SpeciesSearch } from './components/SpeciesSearch'
import { StockList } from './components/StockList'
import { ResultsPanel } from './components/ResultsPanel'
import { SummaryStrip } from './components/SummaryStrip'
import { Tabs, type TabItem } from './components/Tabs'
import { panelId, tabId } from './components/tabIds'
import { Footer } from './components/Footer'

type TabKey = 'tank' | 'fish' | 'results'

export default function App() {
  const [setup, setSetup] = useTankSetup()
  const tabsId = useId()
  // Wide screens show results beside the tabs; narrow ones get a Results tab instead.
  const isWide = useMediaQuery('(min-width: 1024px)')
  const [tab, setTab] = useState<TabKey>(() => (setup.stock.length > 0 ? 'fish' : 'tank'))
  const activeTab: TabKey = isWide && tab === 'results' ? 'fish' : tab

  const metrics = useMemo(() => calculateMetrics(setup, getSpecies), [setup])
  const warnings = useMemo(() => buildWarnings(setup, metrics, getSpecies), [setup, metrics])
  const stocked = useMemo(() => resolveStock(setup, getSpecies), [setup])
  const stockedIds = useMemo(() => new Set(setup.stock.map((e) => e.speciesId)), [setup.stock])
  const problems = warnings.filter((w) => w.severity === 'problem').length

  const add = useCallback((species: Species) => setSetup((prev) => addSpecies(prev, species)), [setSetup])

  const results = (
    <ResultsPanel
      setup={setup}
      metrics={metrics}
      warnings={warnings}
      tempRange={sharedRange(stocked, 'temp')}
      phRange={sharedRange(stocked, 'ph')}
      onClear={() => setSetup(clearStock)}
    />
  )

  const tabs: TabItem<TabKey>[] = [
    { id: 'tank', label: 'Tank' },
    {
      id: 'fish',
      label: (
        <>
          Fish
          {setup.stock.length > 0 && (
            <span className="rounded-full bg-surface-2 px-1.5 text-xs text-muted tabular-nums">{setup.stock.length}</span>
          )}
        </>
      ),
    },
  ]
  if (!isWide) {
    tabs.push({
      id: 'results',
      label: (
        <>
          Results
          {problems > 0 && (
            <span className="rounded-full bg-bad-soft px-1.5 text-xs font-semibold text-bad tabular-nums">{problems}</span>
          )}
        </>
      ),
    })
  }

  const panelProps = (key: TabKey) => ({
    role: 'tabpanel' as const,
    id: panelId(tabsId, key),
    'aria-labelledby': tabId(tabsId, key),
  })

  return (
    <div className="flex h-dvh flex-col">
      <Header />
      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 p-3 sm:p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:grid-rows-[minmax(0,1fr)] lg:gap-4">
        {!isWide && <SummaryStrip metrics={metrics} warnings={warnings} onOpen={() => setTab('results')} />}

        <div className="card flex min-h-0 flex-1 flex-col">
          <Tabs idPrefix={tabsId} tabs={tabs} active={activeTab} onChange={setTab} label="Tank setup" />

          {activeTab === 'tank' && (
            <div {...panelProps('tank')} tabIndex={0} className="relative min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
              <TankForm setup={setup} onChange={setSetup} />
              <div className="border-t border-line" />
              <PlantForm setup={setup} onChange={setSetup} />
              <div className="border-t border-line" />
              <FilterForm setup={setup} onChange={setSetup} />
            </div>
          )}

          {activeTab === 'fish' && (
            <div {...panelProps('fish')} className="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
              <SpeciesSearch stockedIds={stockedIds} onAdd={add} />
              <div className="relative -mx-1 mt-4 min-h-0 flex-1 overflow-y-auto px-1">
                <StockList
                  stock={setup.stock}
                  lookup={getSpecies}
                  units={setup.units}
                  onQuantity={(id, q) => setSetup((prev) => setQuantity(prev, id, q))}
                  onRemove={(id) => setSetup((prev) => removeSpecies(prev, id))}
                />
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <div {...panelProps('results')} className="flex min-h-0 flex-1 flex-col">
              {results}
            </div>
          )}
        </div>

        {isWide && <aside className="card min-h-0" aria-label="Results">{results}</aside>}
      </main>
      <Footer />
    </div>
  )
}
