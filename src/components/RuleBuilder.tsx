import {
  STATES,
  type GenerationRule,
  type RuleAction,
  type RuleCondition,
  type State,
} from '../types/timeline'
import { createRuleId } from '../config/defaultLevelConfig'

type Props = {
  rules: GenerationRule[]
  onChange: (next: GenerationRule[]) => void
}

const CONDITION_LABELS: Record<RuleCondition['type'], string> = {
  prev_state_is: 'Previous state is',
  prev_state_is_not: 'Previous state is not',
  appeared_in_last_n: 'State appeared in last N',
  not_appeared_in_last_n: 'State not appeared in last N',
}

const ACTION_LABELS: Record<RuleAction['type'], string> = {
  block_state: 'Block state',
  force_state: 'Force state',
  weight_multiply: 'Multiply weight by',
}

const CONDITION_TYPES = Object.keys(CONDITION_LABELS) as RuleCondition['type'][]
const ACTION_TYPES = Object.keys(ACTION_LABELS) as RuleAction['type'][]

function hasN(type: RuleCondition['type']): boolean {
  return type === 'appeared_in_last_n' || type === 'not_appeared_in_last_n'
}

function hasFactor(type: RuleAction['type']): boolean {
  return type === 'weight_multiply'
}

function buildCondition(
  type: RuleCondition['type'],
  state: State,
  n: number,
): RuleCondition {
  if (type === 'appeared_in_last_n') return { type, state, n }
  if (type === 'not_appeared_in_last_n') return { type, state, n }
  return { type, state }
}

function buildAction(
  type: RuleAction['type'],
  state: State,
  factor: number,
): RuleAction {
  if (type === 'weight_multiply') return { type, state, factor }
  return { type, state }
}

function getCondN(cond: RuleCondition): number {
  if ('n' in cond) return cond.n
  return 3
}

function getActionFactor(action: RuleAction): number {
  if ('factor' in action) return action.factor
  return 0.5
}

const selectCls =
  'rounded border border-white/15 bg-black/40 px-1.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500'
const numCls =
  'w-14 rounded border border-white/15 bg-black/40 px-1.5 py-1 text-xs tabular-nums'

export function RuleBuilder({ rules, onChange }: Props) {
  const update = (id: string, patch: Partial<GenerationRule>) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  const remove = (id: string) => {
    onChange(rules.filter((r) => r.id !== id))
  }

  const add = () => {
    const newRule: GenerationRule = {
      id: createRuleId(),
      enabled: true,
      condition: { type: 'prev_state_is', state: 'Stop' },
      action: { type: 'block_state', state: 'Stop' },
      chance: 100,
    }
    onChange([...rules, newRule])
  }

  return (
    <div className="space-y-2">
      {rules.map((rule) => (
        <div
          key={rule.id}
          className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs"
        >
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              className="accent-emerald-500"
              checked={rule.enabled}
              onChange={(e) => update(rule.id, { enabled: e.target.checked })}
            />
          </label>

          <span className="text-white/50">IF</span>

          <select
            className={selectCls}
            value={rule.condition.type}
            onChange={(e) => {
              const type = e.target.value as RuleCondition['type']
              update(rule.id, {
                condition: buildCondition(type, rule.condition.state, getCondN(rule.condition)),
              })
            }}
          >
            {CONDITION_TYPES.map((t) => (
              <option key={t} value={t}>
                {CONDITION_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            className={selectCls}
            value={rule.condition.state}
            onChange={(e) => {
              const state = e.target.value as State
              update(rule.id, {
                condition: buildCondition(rule.condition.type, state, getCondN(rule.condition)),
              })
            }}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasN(rule.condition.type) && (
            <input
              type="number"
              min={1}
              max={50}
              className={numCls}
              value={getCondN(rule.condition)}
              onChange={(e) => {
                const n = Math.max(1, Number(e.target.value) || 1)
                update(rule.id, {
                  condition: buildCondition(rule.condition.type, rule.condition.state, n),
                })
              }}
            />
          )}

          <span className="text-white/50">&rarr;</span>

          <select
            className={selectCls}
            value={rule.action.type}
            onChange={(e) => {
              const type = e.target.value as RuleAction['type']
              update(rule.id, {
                action: buildAction(type, rule.action.state, getActionFactor(rule.action)),
              })
            }}
          >
            {ACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {ACTION_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            className={selectCls}
            value={rule.action.state}
            onChange={(e) => {
              const state = e.target.value as State
              update(rule.id, {
                action: buildAction(rule.action.type, state, getActionFactor(rule.action)),
              })
            }}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasFactor(rule.action.type) && (
            <>
              <span className="text-white/40">&times;</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                className={numCls}
                value={getActionFactor(rule.action)}
                onChange={(e) => {
                  const factor = Math.max(0, Number(e.target.value) || 0)
                  update(rule.id, {
                    action: buildAction(rule.action.type, rule.action.state, factor),
                  })
                }}
              />
            </>
          )}

          <span className="text-white/40">@</span>
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            className={numCls}
            value={rule.chance}
            onChange={(e) =>
              update(rule.id, {
                chance: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
              })
            }
          />
          <span className="text-white/40">%</span>

          <button
            type="button"
            className="ml-auto rounded px-1.5 py-0.5 text-white/40 hover:bg-white/10 hover:text-white"
            onClick={() => remove(rule.id)}
            title="Delete rule"
          >
            &times;
          </button>
        </div>
      ))}

      <button
        type="button"
        className="text-xs text-sky-400 hover:underline"
        onClick={add}
      >
        + Add rule
      </button>
    </div>
  )
}
