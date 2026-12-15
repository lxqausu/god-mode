import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { pathToFileURL } from 'node:url'

const local = !process.env.DEMO_URL
const server = local && (await preview({ preview: { host: '127.0.0.1', port: 5189, strictPort: true } }))
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    // MediaPipe's native runtime sends this informational line through stderr.
    if (msg.text() === 'INFO: Created TensorFlow Lite XNNPACK delegate for CPU.') return
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const url = process.env.DEMO_URL || 'http://127.0.0.1:5189/'
  // Simulate a blocked asset request. The first HTML response must be enough.
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'document' ? route.continue() : route.abort(),
  )
  await page.goto(url)
  await page.waitForSelector('nav button', { timeout: 8000 })
  await page.unroute('**/*')
  await page.waitForFunction(() => Number(document.querySelector('#fps').textContent) > 0)
  assert.equal(await page.locator('h1').innerText(), '光环行星')
  assert.equal(await page.locator('nav button').count(), 8)
  await page.keyboard.press('7')
  assert.equal(await page.locator('h1').innerText(), '星心律动')
  await page.keyboard.press('8')
  assert.equal(await page.locator('h1').innerText(), '时空跃迁')
  await page.click('#tools')
  const saved = page.waitForEvent('download')
  await page.click('#snap')
  assert.equal((await saved).suggestedFilename(), 'God-Mode-warp.png')
  await page.keyboard.press('h')
  assert.equal(await page.locator('nav').isVisible(), false)
  await page.keyboard.press('h')
  assert.equal(await page.locator('video').evaluate((v) => !!v.srcObject), false)
  for (const [i, title] of ['恒星诞生', '宇宙大爆炸', '黑洞坍缩', '螺旋星系', '星轨绘制'].entries()) {
    await page.locator('nav button').nth(i).click()
    assert.equal(await page.locator('h1').innerText(), title)
  }
  await page.mouse.move(300, 360)
  await page.mouse.down()
  await page.mouse.move(550, 460, { steps: 8 })
  await page.mouse.up()
  await page.mouse.wheel(0, 180)
  await page.keyboard.press('Space')
  assert.equal(await page.locator('h1').innerText(), '万籁归寂')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('h1').innerText(), '螺旋星系')
  await page.click('#audio')
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'true')
  await page.click('#audio')
  await page.click('#help')
  await page.waitForSelector('dialog[open]')
  await page.keyboard.press('Escape')
  await page.click('#play')
  await page.waitForSelector('#gameCard')
  for (const [key, dir] of [
    ['Numpad8', 'up'],
    ['Numpad2', 'down'],
    ['Numpad4', 'left'],
    ['Numpad6', 'right'],
    ['ArrowUp', 'up'],
    ['ArrowLeft', 'left'],
  ]) {
    await page.keyboard.down(key)
    await page.waitForSelector('#' + dir + '.lit', { timeout: 2000 })
    await page.keyboard.up(key)
  }
  await page.keyboard.press('Enter')
  await page.keyboard.down('Space')
  await page.waitForFunction(
    () => Number(document.querySelector('#score').innerText) >= 200,
    undefined,
    { timeout: 8000 },
  )
  await page.keyboard.up('Space')
  await page.keyboard.down('d')
  await page.waitForTimeout(250)
  await page.keyboard.up('d')
  await page.keyboard.press('p')
  assert.equal(await page.locator('#gameTitle').innerText(), '飞行暂停')
  await page.keyboard.press('p')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#flight').isVisible(), false)
  await page.click('#camera')
  await page.waitForSelector('#tracker:not([hidden])', { timeout: 90000 })
  await page.waitForFunction(() => document.querySelector('#tracking').textContent.length > 0)
  await page.keyboard.press('g')
  assert.equal(await page.locator('video').evaluate((v) => !!v.srcObject), false)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 375, height: 812 })
  await page.click('#next')
  assert.equal(await page.locator('h1').innerText(), '星轨绘制')
  assert.deepEqual(errors, [])
  await page.close()
  const compat = await browser.newPage()
  await compat.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...options)
    }
  })
  await compat.goto(url)
  await compat.waitForFunction(() => Number(document.querySelector('#fps').textContent) > 0)
  assert.equal(await compat.locator('#count').innerText(), '9,000')
  await compat.keyboard.press('1')
  assert.equal(await compat.locator('h1').innerText(), '恒星诞生')
  await compat.click('#next')
  assert.equal(await compat.locator('h1').innerText(), '宇宙大爆炸')
  if (local) {
    for (const path of ['index.html', 'dist/index.html']) {
      const file = await browser.newPage()
      await file.goto(pathToFileURL(path).href)
      await file.waitForSelector('nav button', { timeout: 5000 })
      await file.keyboard.press('4')
      assert.equal(await file.locator('h1').innerText(), '螺旋星系')
      await file.click('#next')
      assert.equal(await file.locator('h1').innerText(), '星轨绘制')
      await file.close()
    }
  }
  console.log('Passed: HTML-only startup, Canvas fallback' + (local ? ', local files' : ''))
  console.log(
    'Passed: scenes, input, silence, audio, help, tracking with fake video, camera shutdown, mobile controls.',
  )
} finally {
  await browser.close()
  if (local) server.httpServer.close()
}
