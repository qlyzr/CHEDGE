import { useEffect, useState } from 'react'
import type Player from 'video.js/dist/types/player.js'
import type { State } from '../types/timeline'
import type { TimelineSegment } from '../types/timeline'
import { findSegmentAtTime } from './useTimelineLookup'

const DEFAULT_STATE: State = 'Stop'

export interface OverlayInfo {
  state: State
  remainingSeconds: number
  segmentDuration: number
  currentTime: number
  customLabel?: string
  customColor?: string
}

const DEFAULT_INFO: OverlayInfo = {
  state: DEFAULT_STATE,
  remainingSeconds: 0,
  segmentDuration: 0,
  currentTime: 0,
}

export function usePlaybackOverlay(
  player: Player | null,
  segments: TimelineSegment[] | null,
): OverlayInfo {
  const [info, setInfo] = useState<OverlayInfo>(DEFAULT_INFO)

  useEffect(() => {
    if (!player || !segments?.length) return

    const read = () => {
      const t = player.currentTime() ?? 0
      const seg = findSegmentAtTime(segments, t)
      if (seg) {
        setInfo({
          state: seg.state,
          remainingSeconds: Math.max(0, seg.end - t),
          segmentDuration: seg.end - seg.start,
          currentTime: t,
          customLabel: seg.customLabel,
          customColor: seg.customColor,
        })
      } else {
        setInfo({ ...DEFAULT_INFO, currentTime: t })
      }
    }

    let raf = 0
    const loop = () => {
      read()
      raf = requestAnimationFrame(loop)
    }

    const onPlay = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(loop)
    }

    const onPause = () => {
      cancelAnimationFrame(raf)
      read()
    }

    const onSeeked = () => read()

    player.on('play', onPlay)
    player.on('pause', onPause)
    player.on('seeked', onSeeked)
    player.on('timeupdate', onSeeked)

    read()
    if (!player.paused()) onPlay()

    return () => {
      cancelAnimationFrame(raf)
      player.off('play', onPlay)
      player.off('pause', onPause)
      player.off('seeked', onSeeked)
      player.off('timeupdate', onSeeked)
    }
  }, [player, segments])

  if (!player || !segments?.length) return DEFAULT_INFO
  return info
}
