// Lightweight renderer for browsers without a WebGL 2 context.
export function canvasUniverse(canvas) {
  const ctx = canvas.getContext('2d')
  const pose = { x: 0, y: 0, zoom: 1, depth: 1, roll: 0, spin: 0, tilt: 0, panX: 0, panY: 0 }
  const count = 9000
  const tau = Math.PI * 2
  const seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random()])
  let time = 0,
    trail = []
  function resize() {
    canvas.width = innerWidth
    canvas.height = innerHeight
  }
  resize()
  addEventListener('resize', resize)
  function glow(r, colors) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [at, color] of colors) g.addColorStop(at, color)
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, 2 * r, 2 * r)
  }
  function frame(dt, mode, age, collapse = 1) {
    time += dt
    const { width: w, height: h } = canvas
    ctx.clearRect(0, 0, w, h)
    const fade = (1 - Math.exp(-age * 4.5)) * collapse
    const R = Math.min(h * 0.149, w * 0.228) * pose.zoom * pose.depth * (0.32 + 0.68 * fade)
    ctx.save()
    ctx.fillStyle = '#ffecd1'
    for (let i = 0; i < 1300; i++) {
      const [x, y, z] = seeds[i]
      ctx.globalAlpha = 0.1 + z * z * 0.7
      ctx.fillRect(w * x + pose.x * z * 20, h * y - pose.y * z * 20, 1 + z * z, 1 + z * z)
    }
    ctx.translate(w * (0.5 + pose.panX + pose.x * 0.04), h * (0.47 - pose.panY - pose.y * 0.05))
    ctx.rotate((mode === 7 ? 0 : -0.24) - pose.roll - pose.x * 0.08)
    ctx.globalAlpha = fade
    if (mode === 0)
      glow(R * 3, [
        [0, '#fff9bb'],
        [0.33, '#ffbb44'],
        [0.34, '#ff8c22aa'],
        [1, '#ef550000'],
      ])
    if (mode === 1 || mode === 3)
      glow(R * 2, [
        [0, '#fff6bd'],
        [0.17, '#ee892988'],
        [1, '#ef650000'],
      ])
    if (mode === 2) {
      ctx.save()
      ctx.scale(4, 0.48)
      glow(R * 1.65, [
        [0, '#ffcd77'],
        [0.32, '#fe9a3688'],
        [1, '#fa721100'],
      ])
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = '#ffb956'
    const tilt = 0.18 + pose.tilt + pose.y * 0.055
    if (mode === 6) {
      const g = ctx.createRadialGradient(R * 0.66, -R * 0.56, 0, 0, 0, 1.24 * R)
      ;['#fff6d1', '#fea944', '#744738', '#152546', '#396293'].forEach((color, i) =>
        g.addColorStop(i / 4, color),
      )
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, tau)
      ctx.fill()
      ctx.fillStyle = '#f9c58a'
    }
    if (mode === 7) ctx.fillStyle = '#ff558e'
    if (mode === 8) ctx.fillStyle = '#86beff'
    for (let i = 1300; i < count && mode !== 5; i++) {
      const [x, y, z] = seeds[i]
      let r = 4 * y,
        a = tau * x + pose.spin,
        k = 1
      if (mode === 0) {
        r = 1 + 1.5 * y ** 5
        a += time * 0.22
      }
      if (mode === 1) {
        r = (age * (0.6 + x * 2)) % 6
        a = y * tau + pose.spin
      }
      if (mode === 2) {
        r = 0.18 + 6 * y * y
        a += time / (1 + r)
        k = tilt + (z - 0.5) ** 3
      }
      if (mode === 3) {
        a =
          (Math.floor(4 * x) * tau) / 4 -
          3.7 * Math.log(0.3 + r) +
          time * 0.17 +
          pose.spin +
          (z - 0.5) * 0.68
        k = 0.52 + tilt
      }
      if (mode === 4) {
        r = 1 + Math.floor(y * 6) * 0.4
        a += time * 0.35
        k = tilt + 0.16
      }
      if (mode === 6) {
        r = 1.32 + y * 2
        a += time * 0.18
        k = tilt + 0.088
      }
      if (mode === 8) {
        r = 0.43 / Math.max(0.01, (y + 1 - ((time * 0.36) % 1)) % 1)
        a += time * 0.25
      }
      let dx = Math.cos(a) * r,
        dy = Math.sin(a) * r * k
      if (mode === 6 && dy < 0 && Math.hypot(dx, dy) < 1) continue
      if (mode === 7) {
        const pulse = (1 + 0.07 * Math.sin(time * 7)) * 0.086 * (1 - 0.7 * y ** 4 + 0.09 * z)
        dx = 16 * Math.sin(a) ** 3 * pulse
        dy =
          -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) * pulse
      }
      if (mode === 2) {
        const lens = 0.5 + Math.sqrt(0.25 + 1 / (dx * dx + dy * dy))
        dx *= lens
        dy *= lens
      }
      if (mode === 4) {
        const angle = Math.floor(y * 6) * 0.45
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        ;[dx, dy] = [dx * cos - dy * sin, dx * sin + dy * cos]
      }
      ctx.globalAlpha = fade * (0.24 + z * 0.74) * Math.max(0.1, 1 - r * 0.14)
      ctx.fillRect(R * dx, R * dy, 1 + z, 1 + z)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = fade
    if (mode === 2)
      glow(R * 1.7, [
        [0, '#010102'],
        [0.575, '#040302'],
        [0.588, '#fff2ac'],
        [0.61, '#ff982988'],
        [1, '#fa721100'],
      ])
    ctx.restore()
    if (pose.flight) {
      ctx.fillStyle = '#02050b99'
      ctx.fillRect(0, 0, w, h)
    }
    trail = trail.filter((p) => time - p.time < 3)
    if (mode === 4) {
      ctx.save()
      ctx.strokeStyle = '#ffe9a9'
      ctx.shadowColor = '#ff9315'
      ctx.shadowBlur = 9
      ctx.lineWidth = 3
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1],
          b = trail[i]
        if (b.time - a.time > 0.2) continue
        ctx.globalAlpha = (1 - (time - b.time) / 3) * fade
        ctx.beginPath()
        ctx.moveTo(a.x * w, a.y * h)
        ctx.lineTo(b.x * w, b.y * h)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  return {
    frame,
    pose,
    count,
    reduce() {},
    draw(x, y) {
      trail.push({ x, y, time })
    },
  }
}
