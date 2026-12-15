import { hazardAt } from './race.js'

const tau = Math.PI * 2
function polygon(c, points, fill, edge) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.stroke()
  }
}

function halo(c, r, color) {
  const light = c.createRadialGradient(0, 0, 0, 0, 0, r)
  light.addColorStop(0, color)
  light.addColorStop(1, 'transparent')
  c.fillStyle = light
  c.fillRect(-r, -r, r * 2, r * 2)
}

export function energyCore(c, r, time) {
  c.save()
  c.scale(r, r)
  halo(c, 2.25, '#009fffec')
  c.strokeStyle = '#75eeff'
  c.lineWidth = 0.058
  for (let i = 0; i < 2; i++) {
    const a = time * 2.3 + Math.PI * i
    c.beginPath()
    c.arc(0, 0, 1.1, a, a + 2.18)
    c.stroke()
    c.fillStyle = '#d2ffff'
    c.beginPath()
    c.arc(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.09, 0, tau)
    c.fill()
  }
  const k = 0.94 + 0.075 * Math.sin(time * 5)
  c.scale(k, k)
  polygon(
    c,
    [
      [0, -1],
      [0.83, -0.46],
      [0.83, 0.46],
      [0, 1],
      [-0.83, 0.46],
      [-0.83, -0.46],
    ],
    '#07538e',
    '#64edff',
  )
  polygon(
    c,
    [
      [0, -1],
      [0.83, -0.46],
      [0, -0.12],
      [-0.83, -0.46],
    ],
    '#299ede',
  )
  c.shadowColor = '#14f3ff'
  c.shadowBlur = 9
  polygon(
    c,
    [
      [0.05, -0.72],
      [-0.49, 0.12],
      [-0.06, 0.12],
      [-0.24, 0.72],
      [0.5, -0.15],
      [0.08, -0.15],
      [0.37, -0.72],
    ],
    '#e1ffff',
  )
  c.restore()
}

// Irregular rock meshes have fixed vertices. Rotate those vertices in 3D,
// then shade the visible facets against a stationary light.
const meshes = new Map()
function rockMesh(seed) {
  if (meshes.has(seed)) return meshes.get(seed)
  const pts = [[0, -0.88, 0]],
    faces = []
  const hash = (i) => Math.sin(i * 41.17 + seed * 33.92) * 0.5 + 0.5
  const n = 10
  for (let j = 0; j < 5; j++) {
    const lat = (j - 2) * 0.52
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + (j % 2) * 0.5)) / n
      const r = 0.72 + hash(pts.length) * 0.33
      pts.push([Math.cos(a) * Math.cos(lat) * r, Math.sin(lat) * r, Math.sin(a) * Math.cos(lat) * r])
    }
  }
  pts.push([0, 0.93, 0])
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n
    faces.push([0, 1 + i, 1 + next], [pts.length - 1, 41 + next, 41 + i])
    for (let j = 0; j < 4; j++) {
      const a = 1 + j * n + i,
        b = 1 + j * n + next
      const seam = j % 2 === 0 ? a + n : b + n
      faces.push([a, seam, b], [a + n, b + n, j % 2 === 0 ? b : a])
    }
  }
  const result = { pts, faces }
  meshes.set(seed, result)
  return result
}
function meteor(c, seed, t) {
  const mesh = rockMesh(seed % 7)
  const a = t * 0.91 + seed,
    b = t * 1.46 + seed
  const cos = Math.cos(a),
    sin = Math.sin(a),
    u = Math.cos(b),
    v = Math.sin(b)
  const points = mesh.pts.map(([x, y, z]) => {
    const h = x * sin + z * cos
    return [x * cos - z * sin, y * u - h * v, y * v + h * u]
  })
  c.lineWidth = 0.014
  for (const tri of mesh.faces) {
    const [p, q, r] = tri.map((i) => points[i])
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2]
    const ex = r[0] - p[0],
      ey = r[1] - p[1],
      ez = r[2] - p[2]
    const nz = dx * ey - dy * ex
    if (nz <= 0) continue
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez
    const len = Math.hypot(nx, ny, nz)
    const l = Math.max(0, (-0.66 * nx - 0.72 * ny + 0.22 * nz) / len)
    const limb = (1 - nz / len) ** 2
    const color = `rgb(${31 + 132 * l + 116 * limb},${21 + 70 * l + 27 * limb},${32 + 49 * l})`
    polygon(c, [p, q, r], color, limb > 0.49 ? '#ff8651' : color)
    if ((tri[0] + seed) % 8 === 0) {
      c.strokeStyle = '#ff7f43'
      c.lineWidth = 0.026
      c.beginPath()
      c.moveTo(p[0], p[1])
      c.lineTo(q[0], q[1])
      c.stroke()
      c.lineWidth = 0.014
    }
  }
}

function wreckage(c, seed, t) {
  c.rotate(t * 1.94 + seed)
  c.scale(1, 0.71 + 0.26 * Math.cos(seed + t * 3))
  c.lineWidth = 0.035
  c.fillStyle = '#b4a799'
  c.fillRect(-1, -0.075, 2, 0.15)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    const w = side === -1 ? 0.62 : 0.39
    polygon(
      c,
      [
        [0.46, -0.38],
        [0.46 + w, -0.38],
        [0.46 + w, 0.1],
        [0.32 + w, 0.38],
        [0.46, 0.38],
      ],
      '#34263b',
      '#ff834e',
    )
    c.fillStyle = '#ba6953'
    for (let i = 1; i <= 2; i++) c.fillRect(0.46 + (w * i) / 3, -0.35, 0.022, 0.68)
    c.fillRect(0.47, -0.08, w, 0.025)
    c.restore()
  }
  polygon(
    c,
    [
      [-0.32, -0.52],
      [0.32, -0.52],
      [0.38, 0.31],
      [0.13, 0.52],
      [-0.34, 0.43],
    ],
    '#7a432d',
    '#ff784e',
  )
  c.fillStyle = '#ffb966'
  c.fillRect(-0.32, -0.52, 0.64, 0.13)
  c.fillStyle = '#191d29'
  c.fillRect(-0.2, -0.3, 0.4, 0.52)
  c.strokeStyle = '#f4ae86'
  c.beginPath()
  c.moveTo(0, -0.5)
  c.lineTo(0.14, -0.99)
  c.stroke()
  c.fillStyle = '#ff4d2b'
  c.fillRect(0.06, -1.08, 0.16, 0.16)
  c.shadowBlur = 10
  c.shadowColor = '#f42'
  c.fillStyle = Math.sin(t * 10) > 0.2 ? '#fff1cb' : '#ff3621'
  c.fillRect(-0.12, -0.14, 0.24, 0.24)
}

function wake(c, r, angle, t, seed, broken) {
  c.save()
  c.rotate(angle)
  const len = r * (broken ? 2.4 : 4.4)
  const plume = c.createLinearGradient(0, 0, -len, 0)
  plume.addColorStop(0, '#ffac42eb')
  plume.addColorStop(0.38, broken ? '#fe521427' : '#ff421b77')
  plume.addColorStop(1, '#f22b0000')
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 12; i++) {
    const offset = Math.sin(i * 19.87) * r * 0.7
    const spread = r * (0.08 + 0.16 * Math.cos(i) ** 2)
    const end = -len * (0.54 + 0.26 * Math.cos(14 * t + i) + 0.14 * Math.sin(27 * t - i))
    c.beginPath()
    c.moveTo(0, offset - spread)
    c.quadraticCurveTo(end * 0.38, offset - spread, end, offset * 0.68)
    c.quadraticCurveTo(end * 0.52, offset + spread, 0, offset + spread)
    c.fillStyle = plume
    c.fill()
  }
  for (let i = 0; i < 26; i++) {
    const f = (t * 1.44 + i * 0.618) % 1
    const x = -r * 0.58 - f * len,
      y = r * Math.sin(i * 14.8 + seed) * (0.45 + 0.63 * f)
    c.fillStyle = i % 3 === 0 ? '#ffca7b' : '#fb5526'
    c.fillRect(x, y, (1 - f) * r * 0.32, 1.3 * (1 - f))
  }
  c.restore()
}

export function drawHazard(c, o, t, ax, ay, player) {
  const d = o.t - t
  if (d > 2.65 || d < -0.53 || o.hit) return
  const p = hazardAt(o, t)
  const x = p.x * ax,
    y = p.y * ay
  const tx = o.x * ax,
    ty = o.y * ay
  const z = 1 / (1 + 0.65 * Math.max(0, d))
  const r = ay * o.radius * z
  const risk = Math.hypot(((player.x - o.x) * ax) / ay, player.y - o.y) < o.radius + 0.1
  c.save()
  c.globalAlpha = Math.min(1, (2.65 - d) * 2, 1 + d / 0.53) * (0.42 + 0.58 * z)
  if (d > 0.12 && d < 1.85) {
    c.save()
    c.globalAlpha *= Math.min(1, (1.85 - d) * 4)
    c.strokeStyle = risk ? '#ff704d' : '#ff885bad'
    c.lineWidth = risk ? 2 : 1.2
    c.setLineDash([6, 7])
    c.lineDashOffset = -t * 45
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(tx, ty)
    c.stroke()
    c.setLineDash([])
    c.translate(tx, ty)
    const radius = ay * o.radius * 1.12
    c.fillStyle = risk ? '#ff4a2238' : '#ff4a2212'
    c.beginPath()
    c.arc(0, 0, radius, 0, tau)
    c.fill()
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.beginPath()
      c.arc(0, 0, radius, -0.36, 0.36)
      c.stroke()
    }
    c.beginPath()
    c.arc(0, 0, radius * 1.08, -Math.PI / 2, -Math.PI / 2 + tau * (1 - d / 1.85))
    c.strokeStyle = risk ? '#ff5637' : '#fe785766'
    c.lineWidth = risk ? 3 : 1
    c.stroke()
    c.font = 'bold ' + Math.max(16, radius * 0.55) + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#ff9568'
    c.fillText('!', 0, 0)
    c.restore()
  }
  c.translate(x, y)
  wake(c, r, Math.atan2(o.vy * ay, o.vx * ax), t, o.seed, o.kind === 'debris')
  c.scale(r, r)
  halo(c, 1.65, '#ff4716')
  if (o.kind === 'meteor') meteor(c, o.seed, t)
  else wreckage(c, o.seed, t)
  c.restore()
}
