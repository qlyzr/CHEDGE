export const STATES = [
  'Stop',
  'Slow',
  'Medium',
  'Fast',
  'Tease',
  'Edge',
] as const

export type State = (typeof STATES)[number]

export interface DurationWeight {
  durationSeconds: number
  weightPercent: number
}

// --------------- Generation rule system ---------------

export type RuleCondition =
  | { type: 'prev_state_is'; state: State }
  | { type: 'prev_state_is_not'; state: State }
  | { type: 'appeared_in_last_n'; state: State; n: number }
  | { type: 'not_appeared_in_last_n'; state: State; n: number }

export type RuleAction =
  | { type: 'block_state'; state: State }
  | { type: 'force_state'; state: State }
  | { type: 'weight_multiply'; state: State; factor: number }

export interface GenerationRule {
  id: string
  enabled: boolean
  condition: RuleCondition
  action: RuleAction
  /** Probability (0-100) that this rule fires when its condition is met. */
  chance: number
}

// --------------- Config ---------------

export interface LevelConfig {
  durations: Record<State, DurationWeight[]>
  rules: GenerationRule[]
  useGlobalRules: boolean
}

export interface TimelineSegment {
  start: number
  end: number
  state: State
  customLabel?: string
  customColor?: string
}

// --------------- Custom cards ---------------

export interface CustomCard {
  id: string
  label: string
  maxAppearances: number
  /** Probability (0-100) that this card is included at all when generating. */
  showChance: number
  durationMin: number
  durationMax: number
  /** Hex background color for the card overlay and timeline block. */
  color: string
}
