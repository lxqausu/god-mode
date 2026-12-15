import test from 'node:test'
import assert from 'node:assert/strict'
import { recognizer, classify } from '../src/gestures.js'

function hand(x, y, extended = []) {
  const p = Array.from({ length: 21 }, () => ({ x, y }))
  p[0].y += 0.1
  for (const tip of [8, 12, 16, 20]) {
    p[tip - 2].y -= 0.04
    p[tip].y += extended.includes(tip) ? -0.11 : 0.02
  }
  return p
}

test('open hand, fist, pointing finger and unknown pose', () => {
  assert.equal(classify(hand(0.5, 0.5, [8, 12, 16, 20])), 0)
  assert.equal(classify(hand(0.5, 0.5)), 2)
  assert.equal(classify(hand(0.5, 0.5, [8])), 4)
  assert.equal(classify(hand(0.5, 0.5, [8, 12])), 6)
  assert.equal(classify(hand(0.5, 0.5, [8, 20])), 8)
  assert.equal(classify(hand(0.5, 0.5, [12, 16])), null)
})

test('brief gestures are ignored and the index finger follows the mirrored preview', () => {
  const read = recognizer(),
    sample = [hand(0.7, 0.5, [8])]
  assert.equal(read(sample, 0).mode, null)
  assert.equal(read(sample, 90).mode, null)
  const result = read(sample, 140)
  assert.equal(result.mode, 4)
  assert.ok(Math.abs(result.point[0] - 0.3) < 1e-6)
  assert.equal(read([], 160).mode, null)
})

test('joining, spreading and rotating hands, including reversed detector order', () => {
  const read = recognizer()
  const together = [hand(0.46, 0.5), hand(0.54, 0.5)]
  const apart = [hand(0.2, 0.5), hand(0.8, 0.5)]
  const rotated = [hand(0.3, 0.27), hand(0.7, 0.73)]
  read(together, 0)
  assert.equal(read(together, 150).mode, 5)
  read(apart, 220)
  assert.equal(read(apart.toReversed(), 350).mode, 1)
  read(rotated, 500)
  assert.equal(read(rotated, 660).mode, 3)
  read(together, 800)
  assert.equal(read(together, 950).mode, 5)
})
