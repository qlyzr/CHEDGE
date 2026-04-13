import { describe, expect, it } from 'vitest'
import { findSegmentAtTime } from './useTimelineLookup'
import type { TimelineSegment } from '../types/timeline'

describe('findSegmentAtTime', () => {
  const segments: TimelineSegment[] = [
    { start: 0, end: 10, state: 'Stop' },
    { start: 10, end: 20, state: 'Slow' },
    { start: 20, end: 30, state: 'Fast' },
  ]

  it('returns correct segment for interior times', () => {
    expect(findSegmentAtTime(segments, 0)?.state).toBe('Stop')
    expect(findSegmentAtTime(segments, 9.99)?.state).toBe('Stop')
    expect(findSegmentAtTime(segments, 10)?.state).toBe('Slow')
    expect(findSegmentAtTime(segments, 19.99)?.state).toBe('Slow')
  })

  it('maps end-of-timeline to last segment', () => {
    expect(findSegmentAtTime(segments, 30)?.state).toBe('Fast')
    expect(findSegmentAtTime(segments, 29.999)?.state).toBe('Fast')
  })
})
