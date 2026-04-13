import type { CustomCard } from '../types/timeline'

type Props = {
  cards: CustomCard[]
  onChange: (cards: CustomCard[]) => void
}

let idCounter = 0
function nextCardId(): string {
  return `cc-${Date.now()}-${++idCounter}`
}

const inputCls =
  'rounded border border-white/15 bg-black/40 px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-sky-500'

function blankCard(): CustomCard {
  return {
    id: nextCardId(),
    label: '',
    maxAppearances: 1,
    showChance: 50,
    durationMin: 5,
    durationMax: 10,
    color: '#6366f1',
  }
}

export function CustomCardEditor({ cards, onChange }: Props) {
  const update = (idx: number, patch: Partial<CustomCard>) => {
    const next = cards.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    onChange(next)
  }

  const remove = (idx: number) => {
    onChange(cards.filter((_, i) => i !== idx))
  }

  const add = () => onChange([...cards, blankCard()])

  return (
    <div className="space-y-3">
      {cards.length === 0 && (
        <p className="text-xs text-white/40 italic">No custom cards yet.</p>
      )}

      {cards.map((card, i) => (
        <div
          key={card.id}
          className="flex flex-wrap items-end gap-2 rounded-lg border border-white/10 bg-zinc-900/50 p-3"
        >
          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Label</span>
            <input
              type="text"
              placeholder="Card text…"
              className={`${inputCls} min-w-[120px]`}
              value={card.label}
              onChange={(e) => update(i, { label: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Max shows</span>
            <input
              type="number"
              min={1}
              max={100}
              className={`${inputCls} w-16`}
              value={card.maxAppearances}
              onChange={(e) =>
                update(i, { maxAppearances: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Chance %</span>
            <input
              type="number"
              min={0}
              max={100}
              className={`${inputCls} w-16`}
              value={card.showChance}
              onChange={(e) =>
                update(i, {
                  showChance: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Min sec</span>
            <input
              type="number"
              min={1}
              step={1}
              className={`${inputCls} w-16`}
              value={card.durationMin}
              onChange={(e) =>
                update(i, { durationMin: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Max sec</span>
            <input
              type="number"
              min={1}
              step={1}
              className={`${inputCls} w-16`}
              value={card.durationMax}
              onChange={(e) =>
                update(i, {
                  durationMax: Math.max(card.durationMin, Number(e.target.value) || 1),
                })
              }
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] text-white/50">Color</span>
            <input
              type="color"
              className="h-8 w-8 cursor-pointer rounded border border-white/15 bg-transparent"
              value={card.color}
              onChange={(e) => update(i, { color: e.target.value })}
            />
          </label>

          <button
            type="button"
            className="mb-0.5 text-xs text-rose-400 hover:text-rose-300"
            onClick={() => remove(i)}
          >
            Remove
          </button>
        </div>
      ))}

      <button
        type="button"
        className="rounded-lg border border-dashed border-white/20 px-3 py-1.5 text-xs text-white/60 hover:border-white/40 hover:text-white/80"
        onClick={add}
      >
        + Add custom card
      </button>
    </div>
  )
}
