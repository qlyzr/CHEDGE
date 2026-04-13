import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  createDefaultGlobalRules,
  createDefaultLevelConfig,
  createDefaultLevels,
} from './config/defaultLevelConfig'
import { generateTimeline } from './engine/generateTimeline'
import { usePlaybackOverlay } from './hooks/usePlaybackOverlay'
import { isValidAllLevels } from './lib/validation'
import type { CustomCard, GenerationRule, LevelConfig, TimelineSegment } from './types/timeline'
import { CustomCardEditor } from './components/CustomCardEditor'
import { LevelPanel } from './components/LevelPanel'
import { RuleBuilder } from './components/RuleBuilder'
import { StateOverlay } from './components/StateOverlay'
import { TimelineBar } from './components/TimelineBar'
import { VideoStage, type VideoSource } from './components/VideoStage'
import type Player from 'video.js/dist/types/player.js'

type Phase = 'setup' | 'load' | 'run'

export default function App() {
  const [phase, setPhase] = useState<Phase>('setup')
  const [levelCount, setLevelCount] = useState(3)
  const [levels, setLevels] = useState<LevelConfig[]>(() => createDefaultLevels(3))
  const [globalRules, setGlobalRules] = useState<GenerationRule[]>(() =>
    createDefaultGlobalRules(),
  )
  const [customCards, setCustomCards] = useState<CustomCard[]>([])

  const [source, setSource] = useState<VideoSource | null>(null)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [duration, setDuration] = useState<number | null>(null)
  const [mediaError, setMediaError] = useState<string | null>(null)

  const [player, setPlayer] = useState<Player | null>(null)
  const [segments, setSegments] = useState<TimelineSegment[] | null>(null)
  const [genError, setGenError] = useState<string | null>(null)

  const validConfig = useMemo(() => isValidAllLevels(levels), [levels])

  const setLevelCountSafe = (n: number) => {
    const c = Math.max(1, Math.min(20, Math.floor(n)))
    setLevelCount(c)
    setLevels((prev) => {
      const next = [...prev]
      while (next.length < c) next.push(createDefaultLevelConfig())
      next.length = c
      return next
    })
  }

  const updateLevel = (i: number, cfg: LevelConfig) => {
    setLevels((prev) => {
      const next = [...prev]
      next[i] = cfg
      return next
    })
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (blobUrl) URL.revokeObjectURL(blobUrl)
    const url = URL.createObjectURL(file)
    setBlobUrl(url)
    setMediaError(null)
    setDuration(null)
    setSegments(null)
    setSource({ url, type: file.type || 'video/mp4' })
  }

  const applyUrl = () => {
    const t = urlInput.trim()
    if (!t) return
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl)
      setBlobUrl(null)
    }
    setMediaError(null)
    setDuration(null)
    setSegments(null)
    const isHls = /\.m3u8($|\?)/i.test(t)
    setSource({
      url: t,
      type: isHls ? 'application/x-mpegURL' : 'video/mp4',
    })
  }

  const onDurationCb = useCallback((d: number) => {
    setDuration(d)
    setMediaError(null)
  }, [])

  const onPlayerErrorCb = useCallback((msg: string) => {
    setMediaError(msg)
    setDuration(null)
  }, [])

  const playerRef = useRef<Player | null>(null)

  const onPlayerReadyCb = useCallback((p: Player) => {
    setPlayer(p)
    playerRef.current = p
  }, [])

  const generate = () => {
    if (duration == null || !validConfig) return
    setGenError(null)
    try {
      const segs = generateTimeline(levels, duration, globalRules, Math.random, customCards)
      setSegments(segs)
    } catch (e) {
      setGenError(e instanceof Error ? e.message : 'Generation failed')
    }
  }

  const handleStartPlaybackView = () => {
    setPhase('run')
    const p = playerRef.current
    if (!p) return
    void p.play()?.catch(() => {})
  }

  const overlayInfo = usePlaybackOverlay(
    phase === 'run' ? player : null,
    phase === 'run' ? segments : null,
  )

  const videoShellRef = useRef<HTMLDivElement | null>(null)
  const [globalRulesOpen, setGlobalRulesOpen] = useState(true)
  const [customCardsOpen, setCustomCardsOpen] = useState(true)

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-white/10 px-4 py-4">
        <h1 className="text-xl font-semibold tracking-tight">
          DGE — Procedural video timeline
        </h1>
        <p className="text-sm text-white/60">
          Weighted random states per level; local file upload is the most reliable source.
        </p>
      </header>

      {phase === 'setup' && (
        <div className="mx-auto max-w-6xl space-y-6 p-4">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-sm text-white/70">Number of levels</span>
              <input
                type="number"
                min={1}
                max={20}
                className="w-24 rounded border border-white/15 bg-black/40 px-2 py-1"
                value={levelCount}
                onChange={(e) => setLevelCountSafe(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
              disabled={!validConfig}
              onClick={() => setPhase('load')}
            >
              Continue to media
            </button>
          </div>
          {!validConfig && (
            <p className="text-sm text-amber-400">
              Each state must have weights summing to 100%.
            </p>
          )}

          <section className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => setGlobalRulesOpen((v) => !v)}
            >
              <h3 className="text-lg font-semibold text-white">
                Global Rules
              </h3>
              <span className="text-sm text-white/50">
                {globalRulesOpen ? '▾' : '▸'} {globalRules.length} rules
              </span>
            </button>
            {globalRulesOpen && (
              <div className="mt-3">
                <p className="mb-2 text-xs text-white/50">
                  These rules apply to all levels unless a level opts out.
                </p>
                <RuleBuilder rules={globalRules} onChange={setGlobalRules} />
              </div>
            )}
          </section>

          <section className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => setCustomCardsOpen((v) => !v)}
            >
              <h3 className="text-lg font-semibold text-white">
                Custom Cards
              </h3>
              <span className="text-sm text-white/50">
                {customCardsOpen ? '▾' : '▸'} {customCards.length} cards
              </span>
            </button>
            {customCardsOpen && (
              <div className="mt-3">
                <p className="mb-2 text-xs text-white/50">
                  Add random cards with custom text. Each card&apos;s show chance is rolled once per
                  generation — e.g. 50% means it appears in about half of all generated timelines.
                </p>
                <CustomCardEditor cards={customCards} onChange={setCustomCards} />
              </div>
            )}
          </section>

          <div className="space-y-6">
            {levels.map((cfg, i) => (
              <LevelPanel
                key={i}
                levelIndex={i}
                config={cfg}
                onChange={(c) => updateLevel(i, c)}
              />
            ))}
          </div>
        </div>
      )}

      {(phase === 'load' || phase === 'run') && (
        <div className="mx-auto max-w-4xl space-y-4 p-4">
          <div
            ref={videoShellRef}
            className="video-shell relative z-0 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-black"
          >
            <div className="relative flex-1">
              <VideoStage
                source={source}
                fullscreenContainer={videoShellRef.current}
                onPlayerReady={onPlayerReadyCb}
                onDuration={onDurationCb}
                onPlayerError={onPlayerErrorCb}
              />
              {phase === 'run' && segments && segments.length > 0 && (
                <StateOverlay
                  state={overlayInfo.state}
                  remainingSeconds={overlayInfo.remainingSeconds}
                  customLabel={overlayInfo.customLabel}
                  customColor={overlayInfo.customColor}
                />
              )}
            </div>

            {segments && segments.length > 0 && duration != null && (
              <div className="video-shell-timeline shrink-0 border-t border-white/10 bg-zinc-950 px-2 py-2">
                <TimelineBar
                  segments={segments}
                  duration={duration}
                  levelCount={levelCount}
                  currentTime={phase === 'run' ? overlayInfo.currentTime : undefined}
                  onSegmentsChange={phase === 'load' ? setSegments : undefined}
                  readOnly={phase === 'run'}
                />
              </div>
            )}
          </div>

          {phase === 'load' && (
            <>
              <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                <h2 className="font-semibold">Load video</h2>
                <p className="text-sm text-white/60">
                  Prefer <strong className="text-white">local file upload</strong> — remote URLs
                  often fail in the browser due to CORS.
                </p>
                <div className="flex flex-wrap gap-4">
                  <label className="cursor-pointer rounded-lg border border-dashed border-white/25 px-4 py-3 hover:bg-white/5">
                    <span className="text-sm">Choose file</span>
                    <input type="file" accept="video/*" className="hidden" onChange={onFile} />
                  </label>
                  <div className="flex min-w-[200px] flex-1 flex-wrap gap-2">
                    <input
                      type="url"
                      placeholder="https://…mp4 or .m3u8"
                      className="min-w-[200px] flex-1 rounded border border-white/15 bg-black/40 px-2 py-1 text-sm"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="rounded-lg bg-white/10 px-3 py-1 text-sm hover:bg-white/15"
                      onClick={applyUrl}
                    >
                      Load URL
                    </button>
                  </div>
                </div>
                {mediaError && <p className="text-sm text-rose-400">{mediaError}</p>}
                {duration != null && (
                  <p className="text-sm text-emerald-400">Duration: {duration.toFixed(2)}s</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                  disabled={duration == null || !validConfig}
                  onClick={generate}
                >
                  Generate timeline
                </button>
                {segments && (
                  <span className="text-sm text-white/70">{segments.length} segments</span>
                )}
                {genError && <span className="text-sm text-rose-400">{genError}</span>}
                <button
                  type="button"
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40"
                  disabled={!segments?.length}
                  onClick={handleStartPlaybackView}
                >
                  Start playback view
                </button>
                <button
                  type="button"
                  className="text-sm text-white/50 hover:text-white"
                  onClick={() => setPhase('setup')}
                >
                  &larr; Back to setup
                </button>
              </div>
            </>
          )}

          {phase === 'run' && (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
                onClick={() => setPhase('load')}
              >
                &larr; Back to media
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
