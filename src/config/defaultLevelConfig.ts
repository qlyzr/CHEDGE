import { STATES, type DurationWeight, type GenerationRule, type LevelConfig, type State } from '../types/timeline'

function dw(sec: number, pct: number): DurationWeight {
  return { durationSeconds: sec, weightPercent: pct }
}

let ruleCounter = 0
function nextId(prefix: string) {
  return `${prefix}-${++ruleCounter}`
}

function rule(
  condition: GenerationRule['condition'],
  action: GenerationRule['action'],
  chance = 100,
): GenerationRule {
  return { id: nextId('rule'), enabled: true, condition, action, chance }
}

/** Block each state from appearing twice in a row. */
export function createDefaultGlobalRules(): GenerationRule[] {
  return STATES.map((s) => ({
    id: nextId('no-repeat'),
    enabled: true,
    condition: { type: 'prev_state_is' as const, state: s },
    action: { type: 'block_state' as const, state: s },
    chance: 100,
  }))
}

function threeDurations(w5: number, w10: number, w30: number): DurationWeight[] {
  return [dw(5, w5), dw(10, w10), dw(30, w30)]
}

// ──────────────────────────────────────────────
// Level 1 — Easy / warmup
// ──────────────────────────────────────────────
function createLevel1(): LevelConfig {
  return {
    durations: {
      Stop:   threeDurations(50, 40, 10),
      Slow:   threeDurations(40, 40, 20),
      Medium: threeDurations(50, 40, 10),
      Fast:   threeDurations(60, 30, 10),
      Tease:  threeDurations(40, 40, 20),
      Edge:   threeDurations(34, 33, 33),
    },
    rules: [
      rule(
        { type: 'prev_state_is_not', state: 'Edge' },
        { type: 'block_state', state: 'Edge' },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Slow' },
        { type: 'force_state', state: 'Slow' },
        60,
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Fast' },
        { type: 'weight_multiply', state: 'Fast', factor: 0.2 },
      ),
    ],
    useGlobalRules: true,
  }
}

// ──────────────────────────────────────────────
// Level 2 — Medium / building up
// ──────────────────────────────────────────────
function createLevel2(): LevelConfig {
  return {
    durations: {
      Stop:   threeDurations(30, 40, 30),
      Slow:   threeDurations(40, 40, 20),
      Medium: threeDurations(30, 40, 30),
      Fast:   threeDurations(30, 40, 30),
      Tease:  threeDurations(20, 40, 40),
      Edge:   threeDurations(40, 40, 20),
    },
    rules: [
      rule(
        { type: 'prev_state_is_not', state: 'Fast' },
        { type: 'weight_multiply', state: 'Fast', factor: 1.5 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Edge' },
        { type: 'weight_multiply', state: 'Edge', factor: 0.5 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Slow' },
        { type: 'weight_multiply', state: 'Slow', factor: 0.5 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Stop' },
        { type: 'weight_multiply', state: 'Stop', factor: 0.4 },
      ),
    ],
    useGlobalRules: true,
  }
}

// ──────────────────────────────────────────────
// Level 3 — Hard / intense
// ──────────────────────────────────────────────
function createLevel3(): LevelConfig {
  return {
    durations: {
      Stop:   threeDurations(20, 30, 50),
      Slow:   threeDurations(30, 40, 30),
      Medium: threeDurations(20, 30, 50),
      Fast:   threeDurations(15, 35, 50),
      Tease:  threeDurations(10, 30, 60),
      Edge:   threeDurations(10, 30, 60),
    },
    rules: [
      rule(
        { type: 'prev_state_is_not', state: 'Fast' },
        { type: 'weight_multiply', state: 'Fast', factor: 2.0 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Edge' },
        { type: 'weight_multiply', state: 'Edge', factor: 2.5 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Slow' },
        { type: 'weight_multiply', state: 'Slow', factor: 0.2 },
      ),
      rule(
        { type: 'prev_state_is_not', state: 'Stop' },
        { type: 'weight_multiply', state: 'Stop', factor: 0.3 },
      ),
    ],
    useGlobalRules: true,
  }
}

const PRESET_LEVELS = [createLevel1, createLevel2, createLevel3]

/** Generic fallback for levels beyond the first three. */
export function createDefaultLevelConfig(): LevelConfig {
  const durations = {} as Record<State, DurationWeight[]>
  for (const s of STATES) {
    durations[s] = threeDurations(34, 33, 33)
  }
  return { durations, rules: [], useGlobalRules: true }
}

export function createDefaultLevels(count: number): LevelConfig[] {
  return Array.from({ length: count }, (_, i) =>
    i < PRESET_LEVELS.length ? PRESET_LEVELS[i]!() : createDefaultLevelConfig(),
  )
}

export function createRuleId(): string {
  return nextId('rule')
}
