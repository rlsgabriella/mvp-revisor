import { useEffect, useRef } from 'react'

export default function PixelTrail({ pixelSize = 6, fadeDuration = 600 }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas  = canvasRef.current
    const ctx     = canvas.getContext('2d')
    const pixels  = []
    let   raf

    function resize() {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    function onMove(e) {
      const cx = e.clientX
      const cy = e.clientY
      for (let i = 0; i < 4; i++) {
        pixels.push({
          x:    cx + (Math.random() - .5) * 16,
          y:    cy + (Math.random() - .5) * 16,
          size: pixelSize * (.55 + Math.random() * .9),
          born: performance.now(),
          // alternate indigo and purple pixels
          hue:  Math.random() > .5 ? '#818cf8' : '#c084fc',
        })
      }
    }
    window.addEventListener('mousemove', onMove)

    function draw(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let i = pixels.length
      while (i--) {
        const p = pixels[i]
        const t = (now - p.born) / fadeDuration
        if (t >= 1) { pixels.splice(i, 1); continue }
        ctx.globalAlpha = (1 - t) * .72
        ctx.fillStyle   = p.hue
        ctx.fillRect(
          Math.round(p.x - p.size / 2),
          Math.round(p.y - p.size / 2),
          Math.ceil(p.size),
          Math.ceil(p.size),
        )
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [pixelSize, fadeDuration])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed', inset: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none',
        zIndex: 2,
      }}
    />
  )
}
