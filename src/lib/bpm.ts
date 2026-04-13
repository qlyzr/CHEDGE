import type { State } from '../types/timeline'

export const BPM_RANGES: Record<State, [min: number, max: number]> = {
  Stop:   [10, 10],
  Slow:   [50, 60],
  Medium: [70, 80],
  Fast:   [130, 160],
  Tease:  [30, 90],
  Edge:   [200, 200],
}

export function pickBpm(state: State): number {
  const [min, max] = BPM_RANGES[state]
  if (min === max) return min
  return min + Math.floor(Math.random() * (max - min + 1))
}

export function bpmToDurationMs(bpm: number): number {
  return 60_000 / bpm
}
