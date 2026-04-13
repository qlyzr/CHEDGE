import type { DurationWeight, State } from '../types/timeline'
import { sumWeights } from '../lib/validation'

type Props = {
  levelIndex: number
  state: State
  rows: DurationWeight[]
  onChange: (next: DurationWeight[]) => void
}

export function StateDurationWeights({
  levelIndex,
  state,
  rows,
  onChange,
}: Props) {
  const sum = sumWeights(rows)
  const valid = Math.abs(sum - 100) <= 0.01

  const updateRow = (i: number, patch: Partial<DurationWeight>) => {
    const next = rows.map((r, j) => (j === i ? { ...r, ...patch } : r))
    onChange(next)
  }

  const addRow = () => {
    onChange([...rows, { durationSeconds: 5, weightPercent: 0 }])
  }

  const removeRow = (i: number) => {
    if (rows.length <= 1) return
    onChange(rows.filter((_, j) => j !== i))
  }

  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold text-white">{state}</h4>
        <span
          className={`text-xs font-medium ${valid ? 'text-emerald-400' : 'text-amber-400'}`}
        >
          Weights sum: {sum.toFixed(2)}%{valid ? ' (ok)' : ' (need 100%)'}
        </span>
      </div>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={`${levelIndex}-${state}-${i}`} className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`dur-${levelIndex}-${state}-${i}`}>
              Duration seconds
            </label>
            <input
              id={`dur-${levelIndex}-${state}-${i}`}
              type="number"
              min={0.1}
              step={0.1}
              className="w-28 rounded border border-white/15 bg-black/40 px-2 py-1 text-sm"
              value={row.durationSeconds}
              onChange={(e) =>
                updateRow(i, { durationSeconds: Number(e.target.value) || 0 })
              }
            />
            <span className="text-xs text-white/60">seconds</span>
            <label className="sr-only" htmlFor={`w-${levelIndex}-${state}-${i}`}>
              Weight percent
            </label>
            <input
              id={`w-${levelIndex}-${state}-${i}`}
              type="number"
              min={0}
              max={100}
              step={0.1}
              className="w-24 rounded border border-white/15 bg-black/40 px-2 py-1 text-sm"
              value={row.weightPercent}
              onChange={(e) =>
                updateRow(i, { weightPercent: Number(e.target.value) || 0 })
              }
            />
            <span className="text-xs text-white/60">%</span>
            <button
              type="button"
              className="ml-auto rounded border border-white/20 px-2 py-0.5 text-xs text-white/80 hover:bg-white/10 disabled:opacity-40"
              disabled={rows.length <= 1}
              onClick={() => removeRow(i)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="mt-2 text-xs text-sky-400 hover:underline"
        onClick={addRow}
      >
        + Add duration option
      </button>
    </div>
  )
}
