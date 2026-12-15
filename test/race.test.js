import test from 'node:test'
import assert from 'node:assert/strict'
import { newRace, advance, length, direction } from '../src/race.js'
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
      const a = s.objects.findLast((o) => !o.done && o.type !== 'rock') || s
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
