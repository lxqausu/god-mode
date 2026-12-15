const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export function classify(points) {
  // Use wrist-relative distances so a tilted hand still works.
  const open = [8, 12, 16, 20].map(
    (i) => distance(points[i], points[0]) > distance(points[i - 2], points[0]) * 1.18,
  )
  if (open.every(Boolean)) return 0
  if (!open.some(Boolean)) return 2
  if (open[0] && !open.slice(1).some(Boolean)) return 4
  if (open[0] && open[1] && !open[2] && !open[3]) return 6
  if (open[0] && !open[1] && !open[2] && open[3]) return 8
  return null
}

export function recognizer() {
  let pair, pending, since, stable
  return function read(hands, now, aspect = 4 / 3) {
    let candidate = null,
      point,
      pose = { panX: 0, panY: 0 }
    const palms = hands.map((hand) => hand[9])
    if (hands.length !== 2) pair = null
    if (hands.length === 2) {
      const [a, b] = palms
      const dx = (a.x - b.x) * aspect,
        dy = b.y - a.y
      const gap = Math.hypot(dx, dy)
      const angle = Math.atan2(dy, dx)
      const touch = Math.max(0.16, ...hands.map((hand) => distance(hand[0], hand[9]) * 1.22))
      if (!pair || gap < touch) {
        pair = { angle, rotation: 0, min: gap, mode: gap < touch ? 5 : gap > 0.54 ? 1 : null }
      } else {
        // The detector may reorder the hands in successive frames.
        pair.rotation += Math.atan(Math.tan(angle - pair.angle))
        pair.angle = angle
        pair.min = Math.min(pair.min, gap)
        if (Math.abs(pair.rotation) > 0.24) pair.mode = 3
        else if (gap - pair.min > 0.16 || gap > 0.54) pair.mode = 1
      }
      candidate = pair.mode
      const [left, right] = hands
      if (
        gap > touch &&
        distance(left[4], right[4]) < 0.095 &&
        distance(left[8], right[8]) < 0.095 &&
        distance(left[4], left[8]) > 0.062 &&
        distance(right[4], right[8]) > 0.062
      )
        candidate = 7
      if (candidate === 3) Object.assign(pose, { roll: pair.rotation, spin: pair.rotation * 1.8 })
    } else if (hands.length === 1) {
      const [hand] = hands
      candidate = classify(hand.map((p) => ({ x: p.x * aspect, y: p.y })))
      if (candidate === 0) {
        pose.panX = (0.5 - palms[0].x) * 0.86
        pose.panY = (0.5 - palms[0].y) * 0.72
      }
      if (candidate === 4) point = [1 - hand[8].x, hand[8].y]
    }
    if (pending !== candidate) {
      pending = candidate
      since = now
    }
    if (now - since > 115) stable = pending
    const mode = stable === candidate ? stable : null
    return {
      mode,
      point,
      pose,
      status:
        [
          '手掌 · 恒星',
          '展开 · 爆发',
          '握拳 · 黑洞',
          '旋转 · 星系',
          '食指 · 星轨',
          '合十 · 静默',
          '双指 · 行星',
          '比心 · 星心',
          '摇滚 · 跃迁',
        ][mode] ?? (hands.length ? '识别中' : '等待手势'),
    }
  }
}
