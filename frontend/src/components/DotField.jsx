import { useEffect, useRef } from 'react'
import './DotField.css'

export default function DotField({
  dotRadius    = 1.5,
  dotSpacing   = 14,
  bulgeStrength = 60,
  glowRadius   = 180,
  sparkle      = true,
  gradientFrom = 'rgba(99, 102, 241, 0.3)',
  gradientTo   = 'rgba(168, 85, 247, 0.2)',
  baseColor    = 'rgba(255, 255, 255, 0.1)',
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')

    const mouse   = { x: -9999, y: -9999 }
    const sparks  = []
    let rafId, dots = [], W = 0, H = 0

    // ── helpers ──────────────────────────────────────────────────
    const lerp = (a, b, t) => a + (b - a) * t

    function parseRgba(str) {
      const m = str.match(/[\d.]+/g)
      return m ? [+m[0], +m[1], +m[2], +m[3]] : [255, 255, 255, 0.1]
    }

    const cBase = parseRgba(baseColor)
    const cFrom = parseRgba(gradientFrom)
    const cTo   = parseRgba(gradientTo)

    // ── grid ────────────────────────────────────────────────────
    function rebuild() {
      const rect = canvas.getBoundingClientRect()
      W = canvas.width  = rect.width
      H = canvas.height = rect.height
      dots = []
      const cols = Math.ceil(W / dotSpacing) + 1
      const rows = Math.ceil(H / dotSpacing) + 1
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          dots.push([c * dotSpacing, r * dotSpacing])
    }

    // ── draw loop ────────────────────────────────────────────────
    function draw() {
      ctx.clearRect(0, 0, W, H)

      // sparkle spawn
      if (sparkle && Math.random() < 0.05 && dots.length)
        sparks.push({ i: (Math.random() * dots.length) | 0, p: 0 })

      // sparkle advance + prune
      for (let s = sparks.length - 1; s >= 0; s--) {
        sparks[s].p += 0.045
        if (sparks[s].p >= 1) sparks.splice(s, 1)
      }

      const sparkMap = new Map(sparks.map(s => [s.i, s.p]))

      for (let i = 0; i < dots.length; i++) {
        const [ox, oy] = dots[i]
        const dx   = ox - mouse.x
        const dy   = oy - mouse.y
        const dist = Math.hypot(dx, dy)
        const inf  = Math.max(0, 1 - dist / glowRadius)

        // bulge: push dot away from cursor
        let x = ox, y = oy
        if (inf > 0) {
          const push = inf * inf * bulgeStrength
          const ang  = Math.atan2(dy, dx)
          x += Math.cos(ang) * push
          y += Math.sin(ang) * push
        }

        // colour interpolation: base → gradientFrom → gradientTo
        let r, g, b, a
        if (inf > 0) {
          const t2 = Math.min(inf * 2, 1)
          const t1 = Math.max(inf * 2 - 1, 0)
          r = lerp(lerp(cBase[0], cFrom[0], t2), cTo[0], t1)
          g = lerp(lerp(cBase[1], cFrom[1], t2), cTo[1], t1)
          b = lerp(lerp(cBase[2], cFrom[2], t2), cTo[2], t1)
          a = lerp(lerp(cBase[3], cFrom[3], t2), cTo[3], t1)
        } else {
          ;[r, g, b, a] = cBase
        }

        // sparkle overlay
        const sp = sparkMap.get(i)
        if (sp !== undefined) {
          const bright = Math.sin(sp * Math.PI)
          r = lerp(r, 255, bright * 0.55)
          g = lerp(g, 255, bright * 0.55)
          b = lerp(b, 255, bright * 0.55)
          a = Math.min(a + bright * 0.5, 1)
        }

        ctx.beginPath()
        ctx.arc(x, y, dotRadius * (1 + inf * 0.55), 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`
        ctx.fill()
      }

      rafId = requestAnimationFrame(draw)
    }

    // ── mouse tracking (global — não bloqueia cliques na UI) ────
    const onMove = e => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
    }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999 }

    const ro = new ResizeObserver(rebuild)
    ro.observe(canvas)
    rebuild()

    window.addEventListener('mousemove', onMove)
    document.addEventListener('mouseleave', onLeave)
    rafId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [dotRadius, dotSpacing, bulgeStrength, glowRadius, sparkle, gradientFrom, gradientTo, baseColor])

  return (
    <div className="dotfield-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="dotfield-canvas" />
    </div>
  )
}
