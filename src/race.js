export const length = 60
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
  // first gate, then put dust along the route to the next one.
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
      objects.push({ type: 'rock', x: mid.x + sign * 0.46, y: mid.y + 0.09 * Math.cos(i), t: t - 1.04 })
      if (i >= 9)
        objects.push({
          type: 'rock',
          x: gate.x * 0.8,
          y: gate.y + (gate.y > 0 ? -0.64 : 0.64),
          t: t - 0.22,
        })
      if (i >= 18)
        objects.push({
          type: 'rock',
          x: mid.x * 0.55,
          y: mid.y + 0.5 * (mid.y > 0 ? -1 : 1),
          t: t - 1.42,
        })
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
    if (o.done || o.t > s.t) continue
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
    if (o.type === 'rock' && dist < 0.26 && !s.shield) {
      s.combo = 0
      s.hp--
      s.shield = 1.45
      notify('hit', '护盾 −1')
    }
    if (o.type === 'dust' && dist < 0.34) {
      s.energy = Math.min(1, s.energy + 0.29)
      s.score += 50
      notify('dust', '+50  能量补充')
    }
  }
  return s.hp <= 0 || s.t >= length
}
