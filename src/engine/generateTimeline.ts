import {
  type CustomCard,
  type DurationWeight,
  type GenerationRule,
  type LevelConfig,
  type RuleCondition,
  type State,
  STATES,
  type TimelineSegment,
} from '../types/timeline'

const EPS = 1e-9

function sampleDuration(rows: DurationWeight[], rng: () => number): number {
  if (rows.length === 0) {
    throw new Error('Cannot sample duration from empty rows')
  }
  const totalWeight = rows.reduce((s, r) => s + r.weightPercent, 0)
  if (totalWeight <= 0) {
    throw new Error('Total weight must be positive')
  }
  let u = rng() * totalWeight
  for (const row of rows) {
    u -= row.weightPercent
    if (u <= 0) {
      return row.durationSeconds
    }
  }
  return rows[rows.length - 1]!.durationSeconds
}

// --------------- Rule evaluation ---------------

function evalCondition(cond: RuleCondition, history: State[]): boolean {
  const prev = history.length > 0 ? history[history.length - 1] : null

  switch (cond.type) {
    case 'prev_state_is':
      return prev === cond.state
    case 'prev_state_is_not':
      return prev !== cond.state
    case 'appeared_in_last_n': {
      const window = history.slice(-cond.n)
      return window.includes(cond.state)
    }
    case 'not_appeared_in_last_n': {
      const window = history.slice(-cond.n)
      return !window.includes(cond.state)
    }
  }
}

interface WeightedCandidate {
  state: State
  weight: number
}

/**
 * Pick a state by evaluating rules against segment history.
 * Rules are processed in order. `force_state` short-circuits.
 * `block_state` sets weight to 0. `weight_multiply` scales weight.
 */
function pickState(
  rng: () => number,
  activeRules: GenerationRule[],
  history: State[],
): State {
  const candidates: WeightedCandidate[] = STATES.map((s) => ({ state: s, weight: 1 }))

  let forced: State | null = null

  for (const rule of activeRules) {
    if (!rule.enabled) continue
    if (!evalCondition(rule.condition, history)) continue
    if (rule.chance < 100 && rng() * 100 >= rule.chance) continue

    const action = rule.action
    switch (action.type) {
      case 'block_state': {
        const c = candidates.find((c) => c.state === action.state)
        if (c) c.weight = 0
        break
      }
      case 'force_state':
        forced = action.state
        break
      case 'weight_multiply': {
        const c = candidates.find((c) => c.state === action.state)
        if (c) c.weight *= action.factor
        break
      }
    }
    if (forced) break
  }

  if (forced) return forced

  const viable = candidates.filter((c) => c.weight > 0)
  if (viable.length === 0) {
    const i = Math.floor(rng() * STATES.length)
    return STATES[Math.min(i, STATES.length - 1)]!
  }

  const totalW = viable.reduce((s, c) => s + c.weight, 0)
  let u = rng() * totalW
  for (const c of viable) {
    u -= c.weight
    if (u <= 0) return c.state
  }
  return viable[viable.length - 1]!.state
}

function mergeRules(
  levelRules: GenerationRule[],
  globalRules: GenerationRule[],
  useGlobal: boolean,
): GenerationRule[] {
  if (!useGlobal) return levelRules
  return [...levelRules, ...globalRules]
}

// --------------- Custom card injection ---------------

function injectCustomCards(
  segments: TimelineSegment[],
  customCards: CustomCard[],
  rng: () => number,
): TimelineSegment[] {
  if (customCards.length === 0 || segments.length === 0) return segments

  let result = [...segments]

  for (const card of customCards) {
    if (rng() * 100 >= card.showChance) continue

    const count = 1 + Math.floor(rng() * card.maxAppearances)
    for (let n = 0; n < count; n++) {
      const dur =
        card.durationMin === card.durationMax
          ? card.durationMin
          : card.durationMin + rng() * (card.durationMax - card.durationMin)

      const splitIdx = Math.floor(rng() * result.length)
      const target = result[splitIdx]!
      const targetDur = target.end - target.start

      if (dur >= targetDur) {
        result[splitIdx] = {
          start: target.start,
          end: target.end,
          state: target.state,
          customLabel: card.label,
          customColor: card.color,
        }
        continue
      }

      const maxOffset = targetDur - dur
      const offset = rng() * maxOffset
      const insertStart = target.start + offset

      const before: TimelineSegment = { ...target, end: insertStart }
      const custom: TimelineSegment = {
        start: insertStart,
        end: insertStart + dur,
        state: target.state,
        customLabel: card.label,
        customColor: card.color,
      }
      const after: TimelineSegment = { ...target, start: insertStart + dur }

      const replacement: TimelineSegment[] = []
      if (before.end - before.start > EPS) replacement.push(before)
      replacement.push(custom)
      if (after.end - after.start > EPS) replacement.push(after)

      result.splice(splitIdx, 1, ...replacement)
    }
  }

  return result
}

/**
 * Builds a master timeline: for each level window, randomly picks states
 * and durations until the level time is filled. Rules constrain which
 * states can follow one another. Custom cards are injected afterward.
 */
export function generateTimeline(
  levelConfigs: LevelConfig[],
  totalDurationSeconds: number,
  globalRules: GenerationRule[] = [],
  rng: () => number = Math.random,
  customCards: CustomCard[] = [],
): TimelineSegment[] {
  const N = levelConfigs.length
  if (N === 0) {
    throw new Error('At least one level is required')
  }
  const T = totalDurationSeconds
  if (!Number.isFinite(T) || T <= 0) {
    throw new Error('Video duration must be a finite positive number')
  }

  const segments: TimelineSegment[] = []

  for (let L = 0; L < N; L++) {
    const t0 = (T * L) / N
    const t1 = (T * (L + 1)) / N
    let remaining = t1 - t0
    const cfg = levelConfigs[L]!
    const activeRules = mergeRules(cfg.rules, globalRules, cfg.useGlobalRules)
    const history: State[] = []

    while (remaining > EPS) {
      const state = pickState(rng, activeRules, history)
      const rows = cfg.durations[state]
      if (!rows?.length) {
        throw new Error(`No duration rows for state "${state}" in level ${L + 1}`)
      }
      const sampled = sampleDuration(rows, rng)
      const segmentLen = Math.min(sampled, remaining)
      const start = t1 - remaining
      const end = start + segmentLen
      segments.push({ start, end, state })
      remaining -= segmentLen
      history.push(state)
    }
  }

  return injectCustomCards(segments, customCards, rng)
}
