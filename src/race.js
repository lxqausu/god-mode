export const length = 60
// The same trajectory drives rendering, the warning marker and collision.
// One vertical unit is the distance from the ship's centre to the flight limit.
export function hazardAt(o, t) {
  const u = t - o.t
  // Perspective compresses distant motion. The contact window stays linear.
  const travel = u / (1 + 0.42 * Math.max(0, -u - 0.15))
  return { x: o.x + o.vx * travel, y: o.y + o.vy * travel, depth: u * 1.85 }
}

function hazard(kind, x, y, t, angle, speed, seed) {
  return {
    type: 'hazard',
    kind,
    x,
    y,
    t,
    seed,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: kind === 'debris' ? 0.212 : 0.245,
  }
}

// Sweep the relative segment across the ship plane so a fast crossing can't
// slip between frames. The surrounding flame and projected path are harmless.
function intersects(o, previous, s, aspect) {
  const a = hazardAt(o, previous.t),
    b = hazardAt(o, s.t)
  const x = (a.x - previous.x) * aspect,
    y = a.y - previous.y
  const dx = (b.x - s.x) * aspect - x,
    dy = b.y - s.y - y,
    dz = b.depth - a.depth
  const f = Math.max(
    0,
    Math.min(1, -(x * dx + y * dy + a.depth * dz) / (dx * dx + dy * dy + dz * dz || 1)),
  )
  return Math.hypot(x + dx * f, y + dy * f, a.depth + dz * f) < o.radius
}
// Use physical codes so Num Lock does not change steering.
export function direction(keys) {
  const held = (...codes) => Number(codes.some((code) => keys.has(code)))
  return {
    x: held('ArrowRight', 'Numpad6', 'KeyD') - held('ArrowLeft', 'Numpad4', 'KeyA'),
    y: held('ArrowDown', 'Numpad2', 'KeyS') - held('ArrowUp', 'Numpad8', 'KeyW'),
  }
}
export function newRace() {
  const objects = []
  // A fixed course makes personal bests comparable. Give the player a safe
  // first gate, then put energy pickups along the route to the next one.
  let last = { x: 0, y: 0.42, t: 0 }
  for (let i = 0; i < 27; i++) {
    const t = 3 + i * 2.15
    const gate = {
      type: 'gate',
      x: i ? 0.65 * Math.sin(i * 1.32) : 0,
      y: i ? 0.61 * Math.sin(i * 0.97 + 0.8) : 0.42,
      t,
    }
    const mid = { x: (gate.x + last.x) * 0.5, y: (gate.y + last.y) * 0.5 }
    if (i > 0) {
      objects.push({ type: 'dust', ...mid, t: t - 1.08 })
      const sign = mid.x > 0 ? -1 : 1
      const side = sign === 1 ? 0 : Math.PI
      // Approach diagonally so the incoming object doesn't hide the pickup.
      const slope = (mid.y > 0 ? 1 : -1) * sign * (0.83 + 0.17 * Math.cos(i * 1.76))
      objects.push(
        hazard(
          i % 3 === 2 ? 'debris' : 'meteor',
          mid.x + sign * 0.52,
          mid.y + 0.09 * Math.cos(i),
          t - 1.04,
          side + slope,
          0.84 + i * 0.016,
          i,
        ),
      )
      if (i >= 9)
        objects.push(
          hazard(
            'debris',
            gate.x * 0.8,
            gate.y + (gate.y > 0 ? -0.64 : 0.64),
            t - 0.22,
            (gate.y > 0 ? -1 : 1) * 1.22 + 0.32 * Math.sin(i),
            0.96,
            40 + i,
          ),
        )
      if (i >= 18)
        objects.push(
          hazard(
            'meteor',
            mid.x * 0.55,
            mid.y + 0.56 * (mid.y > 0 ? -1 : 1),
            t - 1.42,
            side + Math.PI + 0.62,
            1.27,
            80 + i,
          ),
        )
    }
    objects.push(gate)
    last = gate
  }
  return {
    x: 0,
    y: 0.42,
    vx: 0,
    vy: 0,
    t: 0,
    energy: 1,
    boost: false,
    hp: 3,
    combo: 0,
    gates: 0,
    score: 0,
    shield: 0,
    objects: objects.sort((a, b) => b.t - a.t),
  }
}
export function advance(s, dt, input, notify) {
  const previous = { t: s.t, x: s.x, y: s.y }
  const boost = input.boost && s.energy > 0
  if (boost && !s.boost) notify('boost')
  s.boost = boost
  s.energy = Math.max(0, s.energy - (boost ? 0.23 : 0) * dt)
  s.t += dt * (1 + (0.28 * s.t) / length) * (boost ? 1.58 : 1)
  s.shield = Math.max(0, s.shield - dt)
  for (const axis of ['x', 'y']) {
    const v = 'v' + axis
    const speed = input[axis] * 1.67
    s[v] += (speed - s[v]) * (1 - Math.exp(-dt * 15))
    s[axis] = Math.max(-1, Math.min(1, s[axis] + s[v] * dt))
  }
  for (const o of s.objects) {
    if (o.done) continue
    if (o.type === 'hazard') {
      if (o.t - s.t > 0.15) continue
      if (intersects(o, previous, s, input.aspect)) {
        o.done = true
        o.hit = true
        if (!s.shield) {
          s.combo = 0
          s.hp--
          s.shield = 1.45
          notify('hit', (o.kind === 'meteor' ? '陨石撞击' : '残骸碰撞') + '  护盾 −1')
        }
      } else if (s.t - o.t > 0.15) o.done = true
      continue
    }
    if (o.t > s.t) continue
    o.done = true
    const dist = Math.hypot((s.x - o.x) * input.aspect, s.y - o.y)
    if (o.type === 'gate') {
      if (dist <= 0.41) {
        s.combo++
        s.gates++
        const points = (100 + 25 * Math.min(8, s.combo - 1)) * (boost ? 2 : 1)
        s.score += points
        notify('gate', '+' + points + (s.combo > 1 ? '  ' + s.combo + ' 连击' : '  穿环'))
      } else {
        s.combo = 0
        notify('miss', '错过光环')
      }
    }
    if (o.type === 'dust' && dist < 0.34) {
      o.collected = true
      s.energy = Math.min(1, s.energy + 0.29)
      s.score += 50
      notify('dust', '+50  能量补充')
    }
  }
  return s.hp <= 0 || s.t >= length
}
