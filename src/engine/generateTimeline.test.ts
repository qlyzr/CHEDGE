import { describe, expect, it } from 'vitest'
import { generateTimeline } from './generateTimeline'
import type { GenerationRule, LevelConfig } from '../types/timeline'
import { createDefaultGlobalRules, createDefaultLevelConfig } from '../config/defaultLevelConfig'

function uniformLevel(): LevelConfig {
  const row = [{ durationSeconds: 10, weightPercent: 100 }]
  return {
    durations: {
      Stop: row,
      Slow: row,
      Medium: row,
      Fast: row,
      Tease: row,
      Edge: row,
    },
    rules: [],
    useGlobalRules: false,
  }
}

/** Deterministic RNG: linear congruential, returns [0,1) */
function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

describe('generateTimeline', () => {
  it('covers full duration with no gaps', () => {
    const levels: LevelConfig[] = [uniformLevel(), uniformLevel()]
    const T = 100
    const segs = generateTimeline(levels, T, [], makeSeededRng(42))
    expect(segs.length).toBeGreaterThan(0)
    expect(segs[0]!.start).toBeCloseTo(0, 6)
    expect(segs[segs.length - 1]!.end).toBeCloseTo(T, 5)
    for (let i = 0; i < segs.length - 1; i++) {
      expect(segs[i + 1]!.start).toBeCloseTo(segs[i]!.end, 8)
    }
    const sum = segs.reduce((a, s) => a + (s.end - s.start), 0)
    expect(sum).toBeCloseTo(T, 5)
  })

  it('truncates last segment when duration exceeds remaining level time', () => {
    const cfg = uniformLevel()
    cfg.durations.Stop = [{ durationSeconds: 1000, weightPercent: 100 }]
    cfg.durations.Slow = [{ durationSeconds: 1000, weightPercent: 100 }]
    cfg.durations.Medium = [{ durationSeconds: 1000, weightPercent: 100 }]
    cfg.durations.Fast = [{ durationSeconds: 1000, weightPercent: 100 }]
    cfg.durations.Tease = [{ durationSeconds: 1000, weightPercent: 100 }]
    cfg.durations.Edge = [{ durationSeconds: 1000, weightPercent: 100 }]
    const rng = () => 0
    const segs = generateTimeline([cfg], 5, [], rng)
    expect(segs.length).toBe(1)
    expect(segs[0]!.end - segs[0]!.start).toBeCloseTo(5, 8)
  })

  it('keeps each level window contiguous and full', () => {
    const cfg = uniformLevel()
    const T = 12
    const N = 3
    const levels = Array.from({ length: N }, () => JSON.parse(JSON.stringify(cfg)) as LevelConfig)
    const segs = generateTimeline(levels, T, [], makeSeededRng(99))
    for (let L = 0; L < N; L++) {
      const t0 = (T * L) / N
      const t1 = (T * (L + 1)) / N
      const forLevel = segs.filter((s) => s.start >= t0 - 1e-8 && s.end <= t1 + 1e-8)
      const sum = forLevel.reduce((a, s) => a + (s.end - s.start), 0)
      expect(sum).toBeCloseTo(t1 - t0, 5)
    }
  })

  it('prevents consecutive same-state with global no-repeat rules', () => {
    const cfg = uniformLevel()
    cfg.useGlobalRules = true
    const globalRules = createDefaultGlobalRules()
    const segs = generateTimeline([cfg], 200, globalRules, makeSeededRng(1))
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i]!.state).not.toBe(segs[i - 1]!.state)
    }
  })

  it('allows consecutive when no blocking rules exist', () => {
    const cfg = uniformLevel()
    const segs = generateTimeline([cfg], 200, [], makeSeededRng(7))
    const hasConsecutive = segs.some((s, i) => i > 0 && s.state === segs[i - 1]!.state)
    expect(hasConsecutive).toBe(true)
  })

  it('respects force_state rule', () => {
    const cfg = uniformLevel()
    const forceRule: GenerationRule = {
      id: 'force-edge',
      enabled: true,
      condition: { type: 'prev_state_is', state: 'Stop' },
      action: { type: 'force_state', state: 'Edge' },
      chance: 100,
    }
    cfg.rules = [forceRule]
    const segs = generateTimeline([cfg], 100, [], makeSeededRng(42))
    for (let i = 1; i < segs.length; i++) {
      if (segs[i - 1]!.state === 'Stop') {
        expect(segs[i]!.state).toBe('Edge')
      }
    }
  })

  it('works with createDefaultLevelConfig', () => {
    const cfg = createDefaultLevelConfig()
    const globalRules = createDefaultGlobalRules()
    const segs = generateTimeline([cfg], 60, globalRules, makeSeededRng(42))
    expect(segs.length).toBeGreaterThan(0)
    expect(segs[segs.length - 1]!.end).toBeCloseTo(60, 5)
  })
})
