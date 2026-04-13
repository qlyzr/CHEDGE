import { useMemo } from 'react'
import type { State } from '../types/timeline'
import { STATE_COLORS } from '../lib/stateColors'
import { pickBpm, bpmToDurationMs } from '../lib/bpm'

type Props = {
  state: State
  remainingSeconds: number
  customLabel?: string
  customColor?: string
  className?: string
}

export function StateOverlay({
  state,
  remainingSeconds,
  customLabel,
  customColor,
  className = '',
}: Props) {
  const { tw } = STATE_COLORS[state]
  const remaining = Math.ceil(remainingSeconds)

  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-pick BPM each time the state or label changes
  const pulseDurationMs = useMemo(() => {
    const bpm = pickBpm(state)
    return bpmToDurationMs(bpm)
  }, [state, customLabel])

  const isCustom = !!customLabel
  const label = customLabel ?? state

  return (
    <div
      className={`pointer-events-none absolute bottom-12 right-4 z-20 ${className}`}
      aria-live="polite"
    >
      <div
        className={`rounded-lg border-2 px-5 py-3 text-center shadow-lg backdrop-blur-sm ${isCustom ? '' : tw}`}
        style={{
          animation: `pulse-beat ${pulseDurationMs}ms ease-in-out infinite`,
          ...(isCustom
            ? {
                backgroundColor: customColor ?? '#334155',
                borderColor: customColor ?? '#64748b',
                color: '#fff',
              }
            : {}),
        }}
      >
        <p className="text-sm font-semibold uppercase tracking-widest opacity-80">{label}</p>
        <p className="text-4xl font-bold tabular-nums tracking-tight">{remaining}s</p>
      </div>
    </div>
  )
}
