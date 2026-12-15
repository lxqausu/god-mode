import { icon } from './icons.js'
import { universe } from './space.js'
import { canvasUniverse } from './canvas.js'
import { sound } from './sound.js'
import { track } from './track.js'

const $ = (s) => document.querySelector(s)
const scenes = [
  ['sun', '恒星', '恒星诞生', 'STELLAR BIRTH', '张开手掌'],
  ['burst', '大爆炸', '宇宙大爆炸', 'BIG BANG', '双手拉开'],
  ['hole', '黑洞', '黑洞坍缩', 'BLACK HOLE', '握紧拳头'],
  ['galaxy', '银河系', '螺旋星系', 'SPIRAL GALAXY', '双手旋转'],
  ['trail', '星轨', '星轨绘制', 'STAR TRAILS', '伸出食指'],
  ['rest', '静默', '万籁归寂', 'SILENCE', '双手合十'],
]
let canvas = $('canvas')
let noticeId
function message(text, duration = 3400) {
  clearTimeout(noticeId)
  $('#notice').textContent = text
  $('#notice').hidden = false
  noticeId = setTimeout(() => ($('#notice').hidden = true), duration)
}
for (const name of ['audio', 'fullscreen', 'camera', 'help', 'close', 'prev', 'next']) {
  const btn = $('#' + name)
  btn.insertAdjacentHTML('afterbegin', icon(name === 'audio' ? 'muted' : name))
  btn.title = btn.ariaLabel || btn.textContent
}
const dialog = $('dialog')
$('#help').onclick = () => dialog.showModal()
$('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  const box = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
  )
    dialog.close()
}
$('#guide').innerHTML =
  scenes
    .map(
      ([id, name, , , gesture], i) =>
        `<div>${icon(id, i < 5)}${name}<span>${gesture}</span><kbd>${i < 5 ? i + 1 : '空格'}</kbd></div>`,
    )
    .join('') + '<div>移动头部<span>改变观察视角</span></div>'
const nav = $('nav')
nav.innerHTML = scenes
  .slice(0, 5)
  .map(([id, name]) => `<button>${icon(id, true)}${name}</button>`)
  .join('')
let space
try {
  space = universe(canvas)
} catch (error) {
  console.warn('WebGL 2 unavailable, using Canvas 2D', error)
  const replacement = canvas.cloneNode(false)
  canvas.replaceWith(replacement)
  canvas = replacement
  space = canvasUniverse(canvas)
  message('已启用兼容模式。开启浏览器硬件加速可体验完整的三维效果。', 5000)
}
const { pose } = space
$('#count').textContent = space.count.toLocaleString('en-US')
let mode = 2,
  previous = 2,
  age = 0,
  active = false,
  leaving
function tips() {
  $('#tip').innerHTML =
    mode === 5
      ? '按空格或选择场景唤醒宇宙'
      : active
        ? '手势控制中 · ' + scenes[mode][4]
        : icon('mouse') + (mode === 4 ? '按住拖动绘制星轨' : '拖动旋转') + ' <i></i> 滚轮缩放'
}
function reset() {
  Object.assign(pose, { zoom: 1, roll: 0, tilt: 0, panX: 0, panY: 0, spin: 0 })
}
function change(i) {
  if (age > 0.3 && mode !== 5) leaving = { mode, age, elapsed: 0 }
  if (i !== 5) previous = i
  mode = i
  age = 0
  reset()
  $('h1').textContent = scenes[i][2]
  $('.subtitle span').textContent = scenes[i][3]
  $('#heading').animate?.(
    [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 650 },
  )
  Array.from(nav.children).forEach((el, k) => el.setAttribute('aria-pressed', k === i))
  tips()
  sound.scene(i)
}
change(2)
Array.from(nav.children).forEach((el, i) => (el.onclick = () => change(i)))
$('#prev').onclick = () => change((previous + 4) % 5)
$('#next').onclick = () => change((previous + 1) % 5)
$('#fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    message('当前浏览器不支持全屏')
  }
}
document.onfullscreenchange = () => {
  const btn = $('#fullscreen')
  btn.innerHTML = icon(document.fullscreenElement ? 'exit' : 'fullscreen')
  btn.title = btn.ariaLabel = document.fullscreenElement ? '退出全屏' : '进入全屏'
}
$('#audio').onclick = async () => {
  const on = await sound.toggle(mode)
  const btn = $('#audio')
  btn.innerHTML = icon(on ? 'audio' : 'muted')
  btn.title = btn.ariaLabel = on ? '关闭音效' : '打开音效'
  btn.setAttribute('aria-pressed', on)
}
addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.code === 'Space') {
    if (e.target.matches('button') && e.target.matches(':focus-visible')) return
    e.preventDefault()
    if (!e.repeat) change(mode === 5 ? previous : 5)
  }
  if (e.key === 'ArrowLeft') $('#prev').click()
  if (e.key === 'ArrowRight') $('#next').click()
  if (/^[1-5]$/.test(e.key)) change(+e.key - 1)
  if (e.key === '?') dialog.showModal()
})
const pointers = new Map()
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
function zoom(ratio) {
  pose.zoom = clamp(pose.zoom * ratio, 0.48, 2.6)
}
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(-e.deltaY * 0.001))
}
canvas.ondblclick = reset
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  if (mode === 4) space.draw(e.clientX / innerWidth, e.clientY / innerHeight)
}
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
canvas.onpointermove = (e) => {
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight
  const last = pointers.get(e.pointerId)
  if (!active) {
    pose.x = x - 0.5
    pose.y = 0.5 - y
  }
  if (!last) return
  if (pointers.size === 2) {
    const other = [...pointers.values()].find((p) => p !== last)
    const distance = (p) => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY))
    zoom(distance(e) / distance(last))
  } else if (mode === 4) space.draw(x, y)
  else {
    const dx = (e.clientX - last.clientX) / innerWidth
    pose.roll -= dx * 3
    pose.spin += dx * 5
    pose.tilt = clamp(pose.tilt + (e.clientY - last.clientY) / innerHeight, -0.094, 0.31)
  }
  pointers.set(e.pointerId, e)
}
let session
const localFile = location.protocol === 'file:'
const cameraLabel = localFile ? '在线手势版' : '开启摄像头'
$('#camera span').textContent = cameraLabel
$('#camera').title = cameraLabel
function stop() {
  session?.abort()
  session = null
  active = false
  $('#camera span').textContent = cameraLabel
  $('#camera').title = cameraLabel
  $('#camera').setAttribute('aria-pressed', false)
  $('#tracker').hidden = true
  Object.assign(pose, { x: 0, y: 0, depth: 1, panX: 0, panY: 0 })
  tips()
}
$('#camera').onclick = async () => {
  if (localFile) {
    window.open('https://lxqausu.github.io/god-mode/', '_blank', 'noopener')
    message('请在打开的在线版中启用摄像头')
    return
  }
  if (session) return stop()
  session = new AbortController()
  const { signal } = session
  $('#camera span').textContent = '取消加载'
  $('#camera').title = '取消加载'
  try {
    await track(
      $('video'),
      signal,
      (result) => {
        $('#tracking').textContent = result.status
        if (result.mode != null && mode !== result.mode) change(result.mode)
        if (result.point && mode === 4) space.draw(...result.point)
        Object.assign(pose, result.pose)
      },
      () => {
        if (!signal.aborted) {
          stop()
          message('摄像头已断开，可继续使用鼠标操作')
        }
      },
    )
    if (signal.aborted) return
    active = true
    $('#camera span').textContent = '关闭摄像头'
    $('#camera').title = '关闭摄像头'
    $('#camera').setAttribute('aria-pressed', true)
    $('#tracker').hidden = false
    tips()
  } catch (e) {
    if (signal.aborted) return
    stop()
    message(
      {
        NotFoundError: '未找到摄像头，可使用鼠标或触屏体验',
        NotAllowedError: '摄像头权限未开启，请在浏览器中允许访问',
        NotReadableError: '无法读取摄像头，请检查是否被其他应用占用',
      }[e.name] || '摄像头或识别模型加载失败，请检查连接后重试',
    )
    console.warn(e.message)
  }
}
addEventListener('pagehide', stop)
let prev = performance.now(),
  start = prev,
  frames = 0
function render(now) {
  const dt = Math.max(0, Math.min(0.1, (now - prev) / 1000))
  prev = now
  if (leaving) {
    leaving.elapsed += dt
    const collapse = Math.max(0, 1 - (leaving.elapsed / 0.29) ** 2)
    space.frame(dt, leaving.mode, leaving.age + leaving.elapsed, collapse)
    if (!collapse) leaving = null
  } else {
    age += dt
    space.frame(dt, mode, age)
  }
  sound.pan(pose.x)
  frames++
  if (now - start >= 1000) {
    const fps = Math.round((frames * 1000) / (now - start))
    $('#fps').textContent = fps
    if (fps < 32 && !document.hidden) space.reduce()
    start = now
    frames = 0
  }
  requestAnimationFrame(render)
}
requestAnimationFrame(render)
$('#startup').remove()
