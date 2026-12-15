import { newRace, advance, length, direction } from './race.js'
import { icon } from './icons.js'

const $ = (id) => document.getElementById(id)
const tau = 2 * Math.PI
const golden = '#ffce76',
  ice = '#68e7ff',
  red = '#ff7459'
export function createGame(sound, onExit) {
  const canvas = $('race'),
    c = canvas.getContext('2d')
  let state = 'off',
    s,
    clock = 0,
    best = 0,
    touch,
    flash,
    boostTouch = false
  const keys = new Set()
  const stars = Array.from({ length: 350 }, () => [Math.random() * tau, Math.random(), Math.random()])
  try {
    best = Number(localStorage.getItem('orbit-best')) || 0
  } catch {}
  function clear() {
    keys.clear()
    touch = null
    boostTouch = false
  }
  function menu(next) {
    state = next
    clear()
    const running = state === 'run'
    $('flight').dataset.state = next
    $('gameCard').hidden = running
    $('pause').hidden = !running && state !== 'pause'
    $('pause').innerHTML = icon(running ? 'pause' : 'tour')
    $('pause').ariaLabel = running ? '暂停飞行' : '继续飞行'
    if (running) {
      document.activeElement.blur()
      return
    }
    $('gameTitle').textContent = {
      ready: '星环穿越',
      pause: '飞行暂停',
      lost: '护盾耗尽',
      won: '航程完成',
    }[next]
    const end = next === 'lost' || next === 'won'
    if (end) {
      best = Math.max(best, s.score)
      try {
        localStorage.setItem('orbit-best', best)
      } catch {}
    }
    $('gameInfo').innerHTML = end
      ? '<strong>' + s.score + ' 分</strong><p>穿越 ' + s.gates + ' / 27 个星环</p>'
      : '<p>穿过金环 · 收集蓝色星尘 · 躲开红色陨石</p><p class="touch">拖动飞船，按住加速按钮冲刺</p><p>飞船自动前进，对准下一枚光环，环变蓝就保持位置。</p>'
    $('steer').hidden = end
    $('record').textContent = '最佳成绩　' + best.toLocaleString() + ' 分'
    $('launch').textContent = next === 'pause' ? '继续飞行' : end ? '再次挑战' : '开始飞行'
  }
  function start() {
    if (state !== 'pause') {
      flash = null
      s = newRace()
      sound.scene(8)
    }
    menu('run')
  }
  function pause() {
    if (state === 'run') menu('pause')
    else if (state === 'pause') start()
  }
  function exit() {
    state = 'off'
    clear()
    $('flight').hidden = true
    document.body.classList.remove('playing')
    onExit()
  }
  $('launch').onclick = start
  $('pause').onclick = pause
  $('quit').onclick = exit
  addEventListener('blur', () => {
    if (state === 'run') pause()
  })
  addEventListener(
    'keydown',
    (e) => {
      if (state === 'off' || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Tab') return
      if (e.code === 'Enter' && e.target.closest('button')) return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Escape') return exit()
      if (e.code === 'KeyP') return pause()
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && state !== 'run') return start()
      keys.add(e.code)
    },
    true,
  )
  addEventListener('keyup', (e) => keys.delete(e.code))
  canvas.onpointerdown = (e) => {
    if (state !== 'run' || e.pointerType === 'mouse') return
    canvas.setPointerCapture(e.pointerId)
    touch = e
  }
  canvas.onpointermove = (e) => {
    if (touch?.pointerId === e.pointerId) touch = e
  }
  canvas.onlostpointercapture = () => (touch = null)
  $('boost').onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId)
    boostTouch = true
  }
  $('boost').onlostpointercapture = () => (boostTouch = false)
  const clamp = (v) => Math.max(-1, Math.min(1, v))
  function notify(type, label) {
    sound.cue(type)
    if (label) flash = { type, label, start: clock, x: s.x, y: s.y }
  }
  function line(x, y, u, v) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function arc(r, a = 0, b = tau) {
    c.beginPath()
    c.arc(0, 0, r, a, b)
    c.stroke()
  }
  function gate(r, ready) {
    c.save()
    c.strokeStyle = ready ? '#dcfff7' : golden
    c.shadowBlur = 16
    c.shadowColor = ready ? ice : '#ff990d'
    c.lineWidth = 3
    arc(r)
    c.lineWidth = 1
    arc(r * 0.93)
    c.rotate(clock * 0.48)
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12)
      c.lineWidth = i % 3 === 0 ? 4 : 1.5
      arc(r * 1.07, 0, 0.38)
      if (i % 3 === 0) {
        c.beginPath()
        c.moveTo(r * 0.86, -6)
        c.lineTo(r * 0.77, 0)
        c.lineTo(r * 0.86, 6)
        c.stroke()
      }
    }
    c.restore()
  }
  function rock(r) {
    c.rotate(clock * 0.55)
    c.shadowColor = red
    c.shadowBlur = 14
    c.strokeStyle = red
    c.lineWidth = 1.8
    const g = c.createLinearGradient(-r, -r, r, r)
    g.addColorStop(0, '#ff9968')
    g.addColorStop(0.41, '#542833')
    g.addColorStop(0.75, '#160f1b')
    c.fillStyle = g
    const pts = Array.from({ length: 11 }, (_, i) => {
      const a = (i * tau) / 11,
        k = r * (0.8 + 0.2 * Math.cos(i * 37.1))
      return [k * Math.cos(a), k * Math.sin(a)]
    })
    c.beginPath()
    pts.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
    c.fill()
    c.stroke()
    c.shadowBlur = 0
    c.strokeStyle = '#ff90777a'
    c.lineWidth = 1
    for (let i = 0; i < 11; i += 2) line(...pts[i], -0.24 * r, 0.18 * r)
  }
  function ship(size) {
    c.save()
    c.scale(size, size)
    c.rotate(s.vx * 0.11)
    c.globalAlpha = s.shield > 0 ? 0.6 + 0.37 * Math.cos(clock * 23) : 1
    function hull(fill, points) {
      c.fillStyle = fill
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.closePath()
      c.fill()
    }
    for (let i = 0; i < 2; i++) {
      c.scale(-1, 1)
      const tail = (s.boost ? 112 : 45) * (1 + 0.1 * Math.sin(clock * 46))
      const g = c.createLinearGradient(0, 12, 0, tail)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.2, ice)
      g.addColorStop(1, '#3889ff00')
      c.shadowBlur = 13
      c.shadowColor = ice
      hull(g, [
        [6, 12],
        [14, 12],
        [10, tail],
      ])
      c.shadowBlur = 0
      hull('#525f7b', [
        [0, -34],
        [16, -2],
        [48, 20],
        [13, 13],
        [0, 20],
      ])
      hull('#e6eefc', [
        [0, -34],
        [13, -2],
        [44, 16],
        [9, 6],
      ])
      hull('#9d663b', [
        [7, 3],
        [46, 19],
        [12, 12],
      ])
      hull('#fdcf74', [
        [0, -35],
        [7, -3],
        [4, 10],
        [0, 17],
      ])
      hull('#1d2d4a', [
        [0, -27],
        [5, -5],
        [0, 2],
      ])
      hull('#65dfff', [
        [0, -24],
        [2, -9],
        [0, -6],
      ])
      c.fillStyle = '#fff'
      c.shadowColor = ice
      c.shadowBlur = 7
      c.fillRect(6, 11, 8, 3)
      c.shadowBlur = 0
    }
    c.restore()
  }
  function update(dt) {
    const w = innerWidth,
      h = innerHeight,
      unit = Math.min(w, h),
      scale = Math.min(1.6, devicePixelRatio)
    if (canvas.width !== Math.floor(w * scale) || canvas.height !== Math.floor(h * scale)) {
      canvas.width = w * scale
      canvas.height = h * scale
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, w, h)
    const ax = Math.min(0.37 * w, 0.48 * h),
      ay = Math.min(0.33 * h, 0.52 * w),
      aspect = ax / ay
    const steering = direction(keys)
    if (state === 'ready' || state === 'pause') {
      $('up').classList.toggle('lit', steering.y < 0)
      $('down').classList.toggle('lit', steering.y > 0)
      $('left').classList.toggle('lit', steering.x < 0)
      $('right').classList.toggle('lit', steering.x > 0)
    }
    if (state !== 'pause') clock += dt
    if (state === 'run') {
      const input = {
        x: touch ? clamp(((touch.clientX - w / 2) / ax - s.x) * 6) : steering.x,
        y: touch ? clamp(((touch.clientY - h / 2) / ay - s.y) * 6) : steering.y,
        boost: keys.has('Space') || boostTouch,
        aspect,
      }
      if (advance(s, dt, input, notify)) menu(s.hp <= 0 ? 'lost' : 'won')
    }
    const stage = Math.min(2, Math.floor(s.t / 20))
    $('score').textContent = String(s.score).padStart(6, '0')
    $('stage').textContent =
      ['01　星环边境', '02　银河航道', '03　奇点引力'][stage] +
      '　' +
      Math.floor(100 * Math.min(s.t / length, 1)) +
      '%'
    $('hp').textContent = '◆'.repeat(s.hp) + '◇'.repeat(3 - s.hp)
    $('energy').querySelector('meter').value = s.energy
    c.save()
    c.translate(w / 2, h / 2)
    for (const [a, f, speed] of stars) {
      const d = ((s.t * 0.29 + clock * 0.03) * (0.4 + speed) + f) % 1
      const r = unit * d * d
      c.strokeStyle = 'rgba(181,225,255,' + d * 0.78 + ')'
      const x = r * Math.cos(a),
        y = r * Math.sin(a),
        k = s.boost ? 1.2 : 1.035
      line(x, y, x * k, y * k)
    }
    if (state === 'run' || state === 'pause') {
      // At contact, projection reaches 1, exactly matching the control plane.
      for (const o of s.objects) {
        const depth = o.t - s.t
        if (depth > 4.2 || depth < -0.26) continue
        const z = 1 / (1 + depth * 0.73)
        c.save()
        c.translate(o.x * ax * z, o.y * ay * z)
        c.globalAlpha =
          Math.min(1, (4.2 - depth) * 2, Math.max(0, 1 + depth * 4)) *
          Math.min(1, z * (o.type === 'gate' ? 1.7 : 1.1))
        if (o.type === 'gate') {
          const aligned = Math.hypot((o.x - s.x) * aspect, o.y - s.y) < 0.41
          gate(ay * 0.41 * z, aligned && depth < 2.15)
          if (depth > 0 && depth < 2.1) {
            c.strokeStyle = '#fff5'
            c.setLineDash([3, 6])
            line(0, 0, o.x * ax * (1 - z), o.y * ay * (1 - z))
            c.setLineDash([])
            c.translate(o.x * ax * (1 - z), o.y * ay * (1 - z))
            c.strokeStyle = aligned ? ice : '#fff'
            arc(5)
          }
        } else if (o.type === 'rock') rock(ay * 0.26 * z)
        else {
          c.rotate(clock * 2)
          c.fillStyle = ice
          c.shadowColor = ice
          c.shadowBlur = 18
          const r = ay * 0.091 * z
          c.fillRect(-r / 2, -r / 2, r, r)
          c.strokeStyle = ice
          arc(r)
        }
        c.restore()
      }
      c.save()
      c.translate(s.x * ax, s.y * ay)
      ship(Math.max(0.58, unit / 860))
      c.restore()
      if (flash && clock - flash.start < 0.82) {
        const f = clock - flash.start
        if (flash.type !== 'miss') {
          c.save()
          c.translate(flash.x * ax, flash.y * ay)
          c.globalAlpha = Math.max(0, 1 - f * 1.5)
          c.strokeStyle = flash.type === 'hit' ? red : flash.type === 'dust' ? ice : golden
          c.shadowBlur = 6
          c.shadowColor = c.strokeStyle
          const radius = ay * (flash.type === 'gate' ? 0.4 : 0.1)
          for (let i = 0; i < 42; i++) {
            c.rotate(tau / 42)
            const start = radius + ay * f * (0.3 + Math.sin(i * 17) ** 2)
            line(start, 0, start + 4 + f * 16, 0)
          }
          c.restore()
        }
        c.globalAlpha = Math.min(1, (0.82 - f) * 3)
        c.textAlign = 'center'
        c.font = 'bold 18px system-ui'
        c.fillStyle = flash.type === 'hit' ? red : flash.type === 'dust' ? ice : golden
        c.fillText(flash.label, 0, -h * 0.31 - f * 24)
      }
    } else {
      c.translate(0, h * 0.33)
      ship(Math.min(1.35, unit / 650))
    }
    c.restore()
    return { x: s.x, y: s.y, paused: state === 'pause', background: [6, 3, 2][stage] }
  }
  return {
    get active() {
      return state !== 'off'
    },
    update,
    enter() {
      s = newRace()
      document.body.classList.add('playing')
      $('flight').hidden = false
      $('play').blur()
      menu('ready')
    },
  }
}
