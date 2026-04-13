import { useEffect, useRef } from 'react'
import videojs from 'video.js'
import '@videojs/http-streaming'
import 'video.js/dist/video-js.css'
import type Player from 'video.js/dist/types/player.js'

export interface VideoSource {
  url: string
  type: string
}

type Props = {
  source: VideoSource | null
  className?: string
  /** Element to use as the fullscreen target (so overlays stay visible). */
  fullscreenContainer?: HTMLElement | null
  onPlayerReady: (player: Player) => void
  onDuration: (seconds: number) => void
  onPlayerError: (message: string) => void
}

export function VideoStage({
  source,
  className = '',
  fullscreenContainer,
  onPlayerReady,
  onDuration,
  onPlayerError,
}: Props) {
  const sourceRef = useRef(source)
  sourceRef.current = source

  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const playerRef = useRef<Player | null>(null)
  const readyRef = useRef(onPlayerReady)
  const durationRef = useRef(onDuration)
  const errorRef = useRef(onPlayerError)
  const fsContainerRef = useRef(fullscreenContainer)
  fsContainerRef.current = fullscreenContainer

  useEffect(() => {
    readyRef.current = onPlayerReady
    durationRef.current = onDuration
    errorRef.current = onPlayerError
  }, [onPlayerReady, onDuration, onPlayerError])

  useEffect(() => {
    const el = videoRef.current
    if (!el) return

    let disposed = false

    const initPlayer = () => {
      if (disposed || !el.isConnected) return

      const player = videojs(el, {
        controls: true,
        fluid: false,
        preload: 'auto',
        responsive: true,
        audioPosterMode: false,
        audioOnlyMode: false,
      })

      if (disposed) {
        player.dispose()
        return
      }

      playerRef.current = player

      const applyFillLayout = () => {
        player.fill(true)
        player.trigger('playerresize')
      }

      const applySourceFromRef = () => {
        const s = sourceRef.current
        if (!s) return
        player.src({ src: s.url, type: s.type })
        player.load()
        queueMicrotask(() => {
          if (disposed || !playerRef.current) return
          playerRef.current.fill(true)
          playerRef.current.trigger('playerresize')
        })
      }

      applySourceFromRef()
      player.ready(applyFillLayout)
      readyRef.current(player)

      const updateAspectRatio = () => {
        const techEl = player.tech(true)?.el() as HTMLVideoElement | undefined
        const vw = techEl?.videoWidth ?? 0
        const vh = techEl?.videoHeight ?? 0
        if (vw > 0 && vh > 0 && containerRef.current) {
          containerRef.current.style.aspectRatio = `${vw} / ${vh}`
        }
      }

      const onMeta = () => {
        const d = player.duration()
        if (typeof d !== 'number' || !Number.isFinite(d) || d <= 0) {
          errorRef.current(
            'Duration is not available. Live streams are not supported for timeline generation.',
          )
          return
        }
        durationRef.current(d)
        applyFillLayout()
        updateAspectRatio()
      }

      const onErr = () => {
        const err = player.error()
        errorRef.current(
          err?.message ??
            'Video failed to load. Remote URLs are often blocked by CORS — download the file and use local upload.',
        )
      }

      const onPlaying = () => {
        void Promise.resolve(player.audioPosterMode(false)).catch(() => {})
        void Promise.resolve(player.audioOnlyMode(false)).catch(() => {})
        try {
          player.tech(true)?.show?.()
        } catch {
          /* noop */
        }
        applyFillLayout()
        updateAspectRatio()
      }

      player.on('loadedmetadata', onMeta)
      player.on('error', onErr)
      player.on('playing', onPlaying)

      /*
       * Override fullscreen: when a fullscreenContainer is provided, fullscreen
       * that element instead of the .video-js wrapper so sibling overlays remain visible.
       */
      const origRequestFullscreen = player.requestFullscreen.bind(player)
      player.requestFullscreen = function () {
        const target = fsContainerRef.current
        if (target?.requestFullscreen) {
          return target.requestFullscreen() as unknown as Promise<void>
        }
        return origRequestFullscreen()
      }
    }

    let rafOuter = 0
    let rafInner = 0
    rafOuter = requestAnimationFrame(() => {
      rafInner = requestAnimationFrame(() => {
        if (!disposed && el.isConnected) initPlayer()
      })
    })

    return () => {
      disposed = true
      cancelAnimationFrame(rafOuter)
      if (rafInner) cancelAnimationFrame(rafInner)
      if (playerRef.current) {
        playerRef.current.dispose()
        playerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const player = playerRef.current
    if (!player || !source) return
    player.src({ src: source.url, type: source.type })
    player.load()
    queueMicrotask(() => {
      const p = playerRef.current
      if (!p) return
      p.fill(true)
      p.trigger('playerresize')
    })
  }, [source])

  return (
    <div
      ref={containerRef}
      className={`relative z-0 w-full aspect-video ${className}`}
      data-vjs-player
    >
      <video
        ref={videoRef}
        className="video-js vjs-big-play-centered"
        playsInline
      />
    </div>
  )
}
