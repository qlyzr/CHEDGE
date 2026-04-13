import { useState } from 'react'
import { STATES, type LevelConfig, type State, type DurationWeight, type GenerationRule } from '../types/timeline'
import { StateDurationWeights } from './StateDurationWeights'
import { RuleBuilder } from './RuleBuilder'

type Props = {
  levelIndex: number
  config: LevelConfig
  onChange: (next: LevelConfig) => void
}

export function LevelPanel({ levelIndex, config, onChange }: Props) {
  const [rulesOpen, setRulesOpen] = useState(false)

  const setStateRows = (state: State, rows: DurationWeight[]) => {
    onChange({ ...config, durations: { ...config.durations, [state]: rows } })
  }

  const setLevelRules = (rules: GenerationRule[]) => {
    onChange({ ...config, rules })
  }

  return (
    <section className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
      <h3 className="mb-3 text-lg font-semibold text-white">Level {levelIndex + 1}</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {STATES.map((state) => (
          <StateDurationWeights
            key={state}
            levelIndex={levelIndex}
            state={state}
            rows={config.durations[state]}
            onChange={(rows) => setStateRows(state, rows)}
          />
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
        <button
          type="button"
          className="flex w-full items-center justify-between text-left text-sm"
          onClick={() => setRulesOpen((v) => !v)}
        >
          <span className="font-semibold text-white">Level Rules</span>
          <span className="text-xs text-white/50">
            {rulesOpen ? '▾' : '▸'} {config.rules.length} rules
          </span>
        </button>

        {rulesOpen && (
          <div className="mt-2 space-y-2">
            <label className="flex items-center gap-1.5 text-xs text-white/70">
              <input
                type="checkbox"
                className="accent-emerald-500"
                checked={config.useGlobalRules}
                onChange={(e) =>
                  onChange({ ...config, useGlobalRules: e.target.checked })
                }
              />
              Also apply global rules
            </label>
            <RuleBuilder rules={config.rules} onChange={setLevelRules} />
          </div>
        )}
      </div>
    </section>
  )
}
