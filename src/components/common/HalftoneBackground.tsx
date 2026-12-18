import { useEffect, useRef } from 'react'
 
type HalftoneBackgroundProps = {
  /** Looping video sampled into a halftone dot field. */
  src: string
  /** Distance between dot centres, in CSS pixels. */
  spacing?: number
  /** Radius of the cursor's area of influence, in CSS pixels. */
  radius?: number
  /** Smallest dot radius (dark areas). */
  minDot?: number
  /** Largest dot radius from brightness alone (bright areas). */
  maxDot?: number
  /** Whether the cursor changes nearby dot sizes. */
  interactive?: boolean
  className?: string
}
 
const TAU = Math.PI * 2
 
/** Used when the image can't be loaded, so the page never looks empty. */
function paintFallback(ctx: CanvasRenderingContext2D, cols: number, rows: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, cols, rows)
  const blobs: Array<[number, number, number, number]> = [
    [0.18, 0.4, 0.22, 0.9],
    [0.82, 0.3, 0.26, 0.8],
    [0.55, 0.85, 0.3, 0.5],
    [0.5, 0.15, 0.2, 0.35],
  ]
  for (const [x, y, r, a] of blobs) {
    const cx = x * cols
    const cy = y * rows
    const rad = r * Math.max(cols, rows)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, cols, rows)
  }
}
 
export function HalftoneBackground({
  src,
  spacing = 10,
  radius = 130,
  minDot = 0.7,
  maxDot = 4.4,
  interactive = true,
  className,
}: HalftoneBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
 
  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !video) return
    const sampleCanvas = document.createElement('canvas')
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
    if (!sampleCtx) return
 
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ease = reduceMotion ? 1 : 0.2
    const dotCap = spacing * 0.56 // dots never overlap their neighbours' centres
    const grow = spacing * 0.5 // extra radius added at the cursor's centre
 
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let base = new Float32Array(0) // resting radius per dot (from the image)
    let current = new Float32Array(0) // animated radius per dot
    let lastSample = 0
    let lastDraw = 0
    let raf = 0
    let disposed = false
    const pointer = { x: -9999, y: -9999 }
 
    /** Sample the current video frame at one pixel per dot. */
    const buildField = () => {
      if (!cols || !rows) return
      sampleCanvas.width = cols
      sampleCanvas.height = rows
 
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth) {
        // "object-fit: cover" behaviour
        const scale = Math.max(cols / video.videoWidth, rows / video.videoHeight)
        const dw = video.videoWidth * scale
        const dh = video.videoHeight * scale
        sampleCtx.fillStyle = '#000'
        sampleCtx.fillRect(0, 0, cols, rows)
        sampleCtx.drawImage(video, (cols - dw) / 2, (rows - dh) / 2, dw, dh)
      } else {
        paintFallback(sampleCtx, cols, rows)
      }
 
      const { data } = sampleCtx.getImageData(0, 0, cols, rows)
      if (base.length !== cols * rows) {
        base = new Float32Array(cols * rows)
        current = new Float32Array(cols * rows)
      }
      for (let i = 0; i < base.length; i++) {
        const o = i * 4
        const lum = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255
        // Curve keeps the dark areas quiet so the bright shapes stand out.
        base[i] = minDot + Math.pow(lum, 1.6) * (maxDot - minDot)
      }
    }
 
    const draw = (): boolean => {
      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#ededed'
      ctx.beginPath()
 
      let moving = false
      const r2 = radius * radius
 
      for (let row = 0; row < rows; row++) {
        const cy = row * spacing + spacing / 2
        const dy = interactive ? cy - pointer.y : 0
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col
          const cx = col * spacing + spacing / 2
          let target = base[i]
          if (interactive) {
            const dx = cx - pointer.x
            const d2 = dx * dx + dy * dy
            if (d2 < r2) {
              const t = 1 - Math.sqrt(d2) / radius
              const smooth = t * t * (3 - 2 * t)
              target = Math.min(dotCap, target + smooth * grow)
            }
          }
 
          const diff = target - current[i]
          if (Math.abs(diff) > 0.01) {
            current[i] += diff * ease
            moving = true
          } else {
            current[i] = target
          }
 
          const r = current[i]
          if (r > 0.15) {
            ctx.moveTo(cx + r, cy)
            ctx.arc(cx, cy, r, 0, TAU)
          }
        }
      }
      ctx.fill()
      return moving
    }
 
    const tick = (now: number) => {
      raf = 0
      if (disposed) return
      if (now - lastDraw < 32) { raf = requestAnimationFrame(tick); return }
      lastDraw = now
      // The original GIF is 10 fps. Sampling more often only repeats frames.
      if (!video.paused && now - lastSample >= 90) {
        buildField()
        lastSample = now
      }
      const moving = draw()
      if (moving || (!video.paused && document.visibilityState === 'visible')) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(tick)
    }
 
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / spacing)
      rows = Math.ceil(height / spacing)
      buildField()
      kick()
    }
 
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      kick()
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
      kick()
    }
 
    resize()
    const onLoaded = () => { buildField(); kick(); if (!reduceMotion) void video.play().catch(() => {}) }
    const onVisibility = () => { if (document.visibilityState === 'visible') kick() }
    video.addEventListener('loadeddata', onLoaded)
    video.addEventListener('playing', kick)
    document.addEventListener('visibilitychange', onVisibility)
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onLoaded()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    window.addEventListener('resize', resize)
    if (interactive) {
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerdown', onMove)
      document.documentElement.addEventListener('pointerleave', onLeave)
      window.addEventListener('blur', onLeave)
    }
 
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      video.pause()
      video.removeEventListener('loadeddata', onLoaded)
      video.removeEventListener('playing', kick)
      document.removeEventListener('visibilitychange', onVisibility)
      resizeObserver.disconnect()
      window.removeEventListener('resize', resize)
      if (interactive) {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerdown', onMove)
        document.documentElement.removeEventListener('pointerleave', onLeave)
        window.removeEventListener('blur', onLeave)
      }
    }
  }, [src, spacing, radius, minDot, maxDot, interactive])
 
  return <><canvas ref={canvasRef} className={className} aria-hidden="true" /><video ref={videoRef} src={src} muted loop playsInline preload="auto" style={{ display: 'none' }} aria-hidden="true" /></>
}
 
