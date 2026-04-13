import type { TimelineSegment } from '../types/timeline'

/**
 * Finds the segment active at time `t` using contiguous [start, end) intervals;
 * the last segment may include `t === end` within a small epsilon.
 */
export function findSegmentAtTime(
  segments: TimelineSegment[],
  t: number,
): TimelineSegment | null {
  if (segments.length === 0) return null
  let lo = 0
  let hi = segments.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (segments[mid]!.start <= t) lo = mid
    else hi = mid - 1
  }
  const s = segments[lo]!
  if (t < s.start) return null
  const isLast = lo === segments.length - 1
  if (isLast) {
    if (t <= s.end + 1e-4) return s
    return null
  }
  if (t < s.end) return s
  return null
}
