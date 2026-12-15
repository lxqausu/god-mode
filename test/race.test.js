import test from 'node:test'
import assert from 'node:assert/strict'
import { newRace, advance, length, direction, hazardAt } from '../src/race.js'
test('arrow keys, physical keypad and WASD give identical movement', () => {
  for (const [key, arrow, letter, x, y] of [
    [8, 'Up', 'W', 0, -1],
    [2, 'Down', 'S', 0, 1],
    [4, 'Left', 'A', -1, 0],
    [6, 'Right', 'D', 1, 0],
  ]) {
    for (const code of ['Numpad' + key, 'Arrow' + arrow, 'Key' + letter])
      assert.deepEqual(direction(new Set([code])), { x, y })
  }
  assert.deepEqual(direction(new Set(['Numpad8', 'Numpad4'])), { x: -1, y: -1 })
})
const idle = { x: 0, y: 0, aspect: 1.45, boost: false }
test('both hazard types move through their marked point and can be dodged', () => {
  for (const kind of ['meteor', 'debris']) {
    const s = newRace()
    const o = s.objects.find((obj) => obj.kind === kind)
    const before = hazardAt(o, o.t - 1)
    const contact = hazardAt(o, o.t)
    const after = hazardAt(o, o.t + 0.3)
    assert.deepEqual(contact, { x: o.x, y: o.y, depth: 0 })
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 0.5)
    s.objects = [o]
    s.t = o.t - 0.16
    s.x = o.x + 0.55
    s.y = o.y
    for (let i = 0; i < 6; i++) advance(s, 0.1, idle, () => {})
    assert.equal(s.hp, 3)
    assert.equal(o.done, true)
  }
})
test('moving hazard hits off-centre before arrival, not at a distant screen overlap', () => {
  const s = newRace()
  const o = { type: 'hazard', kind: 'meteor', x: 0, y: 0, t: 1, vx: 1.5, vy: 0, radius: 0.245 }
  s.objects = [o]
  s.t = 0.6
  s.x = hazardAt(o, s.t).x
  s.y = 0
  advance(s, 0.02, idle, () => {})
  assert.equal(s.hp, 3)
  s.x = -0.19
  s.t = 0.9
  assert.ok(Math.abs(s.x - o.x) * idle.aspect > o.radius)
  advance(s, 0.02, idle, () => {})
  assert.equal(s.hp, 2)
  assert.ok(o.hit)
})
test('boosted crossings between frames hit once and a second impact respects immunity', () => {
  const s = newRace()
  const o = { type: 'hazard', kind: 'debris', x: 0, y: 0, t: 51, vx: 1.2, vy: 0.8, radius: 0.212 }
  s.objects = [o, { ...o, t: 51.34 }]
  s.t = 50.9
  s.y = 0
  s.combo = 4
  let hits = 0
  for (let i = 0; i < 6; i++)
    advance(s, 0.1, { ...idle, boost: true }, (type) => {
      if (type === 'hit') hits++
    })
  assert.equal(hits, 1)
  assert.equal(s.combo, 0)
  assert.equal(s.hp, 2)
  assert.ok(s.objects.every((obj) => obj.hit))
})
test('lightning replenishes boost energy and only scores once', () => {
  const s = newRace()
  const pickup = s.objects.find((o) => o.type === 'dust')
  Object.assign(s, { objects: [pickup], x: pickup.x, y: pickup.y, t: pickup.t - 0.01, energy: 0.5 })
  for (let i = 0; i < 4; i++) advance(s, 0.05, idle, () => {})
  assert.equal(s.energy, 0.79)
  assert.equal(s.score, 50)
  assert.ok(pickup.collected)
})
test('first ring awards once, boosting doubles its score', () => {
  for (const boost of [true, false]) {
    const s = newRace()
    s.t = 2.99
    for (let i = 0; i < 5; i++) advance(s, 0.016, { ...idle, boost }, () => {})
    assert.equal(s.gates, 1)
    assert.equal(s.score, boost ? 200 : 100)
    assert.equal(s.energy < 1, boost)
  }
})
test('missing the course exhausts shields, restart clears state', () => {
  const s = newRace()
  for (let i = 0; i < 4000; i++) if (advance(s, 1 / 60, idle, () => {})) break
  assert.equal(s.hp, 0)
  assert.ok(s.t < length)
  assert.equal(newRace().score, 0)
  assert.equal(newRace().hp, 3)
})
test('all 27 gates can be reached safely by following the dust line', () => {
  for (const aspect of [0.71, 1.45]) {
    const s = newRace()
    for (let i = 0; i < 4000; i++) {
      const a = s.objects.findLast((o) => !o.done && o.type !== 'hazard') || s
      const steer = (d) => Math.max(-1, Math.min(1, d * 6))
      if (
        advance(s, 1 / 60, { x: steer(a.x - s.x), y: steer(a.y - s.y), boost: false, aspect }, () => {})
      )
        break
    }
    assert.equal(s.hp, 3)
    assert.equal(s.gates, 27)
    assert.ok(s.t >= length)
    assert.equal(s.score, 8500)
  }
})
