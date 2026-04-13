import { STATES, type LevelConfig } from '../types/timeline'

export const WEIGHT_SUM_EPS = 0.01

export function sumWeights(rows: { weightPercent: number }[]): number {
  return rows.reduce((s, r) => s + r.weightPercent, 0)
}

export function isValidStateRows(rows: { weightPercent: number }[]): boolean {
  return rows.length > 0 && Math.abs(sumWeights(rows) - 100) <= WEIGHT_SUM_EPS
}

export function isValidLevelConfig(level: LevelConfig): boolean {
  return STATES.every((st) => isValidStateRows(level.durations[st]))
}

export function isValidAllLevels(levels: LevelConfig[]): boolean {
  return levels.length > 0 && levels.every(isValidLevelConfig)
}
