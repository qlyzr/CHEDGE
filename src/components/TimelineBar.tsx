import { useRef, useState } from 'react'
import { STATES, type State, type TimelineSegment } from '../types/timeline'
import { STATE_COLORS } from '../lib/stateColors'

type Props = {
  segments: TimelineSegment[]
  duration: number
  levelCount: number
  currentTime?: number
  onSegmentsChange?: (segs: TimelineSegment[]) => void
  readOnly?: boolean
}

function fmt(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function recomputeTimes(segs: TimelineSegment[]): TimelineSegment[] {
  let t = 0
  return segs.map((seg) => {
    const dur = seg.end - seg.start
    const next = { ...seg, start: t, end: t + dur }
    t += dur
    return next
  })
}

function getLevelForTime(time: number, duration: number, levelCount: number): number {
  if (duration <= 0 || levelCount <= 0) return 0
  const lvl = Math.floor((time / duration) * levelCount)
  return Math.min(lvl, levelCount - 1)
}

interface EditState {
  index: number
  state: State
  duration: string
}

const selectCls =
  'rounded border border-white/20 bg-zinc-800 px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-sky-500'

export function TimelineBar({
  segments,
  duration,
  levelCount,
  currentTime,
  onSegmentsChange,
  readOnly = false,
}: Props) {
  const [tooltip, setTooltip] = useState<{
    x: number
    y: number
    text: string
  } | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const dragIdx = useRef<number | null>(null)
  const barRef = useRef<HTMLDivElement | null>(null)

  const [zoom, setZoom] = useState(1)
  const [viewLevel, setViewLevel] = useState<number | 'all'>('all')
  const [editing, setEditing] = useState<EditState | null>(null)

  const canDrag = !readOnly && !!onSegmentsChange && !editing

  const visibleSegments =
    viewLevel === 'all'
      ? segments
      : segments.filter((seg) => {
          const lvl = getLevelForTime(seg.start, duration, levelCount)
          return lvl === viewLevel
        })

  const viewStart =
    viewLevel === 'all' ? 0 : (duration * (viewLevel as number)) / levelCount
  const viewEnd =
    viewLevel === 'all'
      ? duration
      : (duration * ((viewLevel as number) + 1)) / levelCount
  const viewDuration = viewEnd - viewStart

  const onDragStart = (e: React.DragEvent, idx: number) => {
    dragIdx.current = idx
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(idx))
  }

  const onDragOverBlock = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOver(idx)
  }

  const onDragLeave = () => setDragOver(null)

  const onDrop = (e: React.DragEvent, toIdx: number) => {
    e.preventDefault()
    setDragOver(null)
    const fromIdx = dragIdx.current
    dragIdx.current = null
    if (fromIdx == null || fromIdx === toIdx || !onSegmentsChange) return

    const arr = [...segments]
    const [removed] = arr.splice(fromIdx, 1)
    arr.splice(toIdx, 0, removed!)
    onSegmentsChange(recomputeTimes(arr))
  }

  const onDragEnd = () => {
    dragIdx.current = null
    setDragOver(null)
  }

  const showTooltip = (e: React.MouseEvent, seg: TimelineSegment) => {
    if (editing) return
    const rect = barRef.current?.getBoundingClientRect()
    if (!rect) return
    const segDur = seg.end - seg.start
    const tipLabel = seg.customLabel ?? seg.state
    setTooltip({
      x: e.clientX - rect.left,
      y: -8,
      text: `${tipLabel} \u2014 ${segDur.toFixed(1)}s (${fmt(seg.start)} \u2013 ${fmt(seg.end)})`,
    })
  }

  const hideTooltip = () => setTooltip(null)

  const handleDoubleClick = (globalIdx: number) => {
    if (readOnly || !onSegmentsChange) return
    const seg = segments[globalIdx]
    if (!seg) return
    setEditing({
      index: globalIdx,
      state: seg.state,
      duration: (seg.end - seg.start).toFixed(1),
    })
    setTooltip(null)
  }

  const commitEdit = () => {
    if (!editing || !onSegmentsChange) return
    const newDur = Math.max(0.1, Number(editing.duration) || 0.1)
    const arr = segments.map((seg, i) => {
      if (i !== editing.index) return seg
      return { ...seg, state: editing.state, end: seg.start + newDur }
    })
    onSegmentsChange(recomputeTimes(arr))
    setEditing(null)
  }

  const cancelEdit = () => setEditing(null)

  const levelBoundaries: number[] = []
  if (viewLevel === 'all' && levelCount > 1 && duration > 0) {
    for (let i = 1; i < levelCount; i++) {
      levelBoundaries.push((i / levelCount) * 100)
    }
  }

  const innerWidth = zoom * 100

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5 text-white/60">
          Zoom
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-24 accent-sky-500"
          />
          <span className="w-8 tabular-nums text-white/80">{zoom}x</span>
        </label>

        <label className="flex items-center gap-1.5 text-white/60">
          View
          <select
            className="rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-xs text-white"
            value={viewLevel === 'all' ? 'all' : String(viewLevel)}
            onChange={(e) => {
              const v = e.target.value
              setViewLevel(v === 'all' ? 'all' : Number(v))
            }}
          >
            <option value="all">All levels</option>
            {Array.from({ length: levelCount }, (_, i) => (
              <option key={i} value={String(i)}>
                Level {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div ref={barRef} className="relative select-none overflow-x-auto rounded-lg border border-white/10 bg-zinc-900">
        {tooltip && (
          <div
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full rounded bg-zinc-800 px-2 py-1 text-xs text-white shadow-lg whitespace-nowrap"
            style={{ left: tooltip.x, top: -8 }}
          >
            {tooltip.text}
          </div>
        )}

        <div className="relative h-10" style={{ width: `${innerWidth}%` }}>
          {visibleSegments.map((seg) => {
            const globalIdx = segments.indexOf(seg)
            const left = ((seg.start - viewStart) / viewDuration) * 100
            const width = ((seg.end - seg.start) / viewDuration) * 100
            const isCustom = !!seg.customLabel
            const colors = STATE_COLORS[seg.state]
            const bgColor = isCustom ? (seg.customColor ?? '#334155') : colors.bg
            const borderColor = isCustom ? (seg.customColor ?? '#64748b') : colors.border
            const textColor = isCustom ? '#fff' : colors.text
            const displayLabel = seg.customLabel ?? seg.state
            const showLabel = width * zoom > 3

            return (
              <div
                key={`${globalIdx}-${seg.state}-${seg.start}`}
                className={`absolute inset-y-0 flex items-center justify-center overflow-hidden text-[10px] font-semibold transition-opacity ${
                  canDrag ? 'cursor-grab active:cursor-grabbing' : ''
                } ${dragOver === globalIdx ? 'opacity-60' : ''}`}
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  backgroundColor: bgColor,
                  borderLeft: `1px solid ${borderColor}`,
                  color: textColor,
                }}
                draggable={canDrag}
                onDragStart={canDrag ? (e) => onDragStart(e, globalIdx) : undefined}
                onDragOver={canDrag ? (e) => onDragOverBlock(e, globalIdx) : undefined}
                onDragLeave={canDrag ? onDragLeave : undefined}
                onDrop={canDrag ? (e) => onDrop(e, globalIdx) : undefined}
                onDragEnd={canDrag ? onDragEnd : undefined}
                onMouseMove={(e) => showTooltip(e, seg)}
                onMouseLeave={hideTooltip}
                onDoubleClick={() => handleDoubleClick(globalIdx)}
              >
                {showLabel && (
                  <span className="truncate px-0.5">{displayLabel}</span>
                )}
              </div>
            )
          })}

          {levelBoundaries.map((pct) => (
            <div
              key={`lvl-${pct}`}
              className="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-white/30"
              style={{ left: `${pct}%` }}
            />
          ))}

          {currentTime != null && viewDuration > 0 && currentTime >= viewStart && currentTime <= viewEnd && (
            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_4px_rgba(255,255,255,0.6)]"
              style={{ left: `${((currentTime - viewStart) / viewDuration) * 100}%` }}
            />
          )}
        </div>
      </div>

      {editing && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/80 p-2 text-sm">
          <span className="text-white/50">Edit segment {editing.index + 1}:</span>
          <select
            className={selectCls}
            value={editing.state}
            onChange={(e) => setEditing({ ...editing, state: e.target.value as State })}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="flex items-center gap-1 text-white/60">
            <input
              type="number"
              min={0.1}
              step={0.1}
              className="w-20 rounded border border-white/15 bg-black/40 px-2 py-1 text-sm text-white"
              value={editing.duration}
              onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit()
                if (e.key === 'Escape') cancelEdit()
              }}
            />
            sec
          </label>
          <button
            type="button"
            className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500"
            onClick={commitEdit}
          >
            Apply
          </button>
          <button
            type="button"
            className="rounded px-2 py-1 text-xs text-white/50 hover:text-white"
            onClick={cancelEdit}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
