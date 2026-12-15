import * as T from 'three'
import light from './light.frag?raw'
import dustVertex from './dust.vert?raw'
import dustFragment from './dust.frag?raw'

export function universe(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  const camera = new T.Camera()
  const scene = new T.Scene()
  const mobile = matchMedia('(pointer:coarse)').matches
  const count = mobile ? 65000 : 120000
  const random = new Uint8Array(512 * 512)
  for (let i = 0; i < random.length; i++) random[i] = Math.random() * 256
  const noise = new T.DataTexture(random, 512, 512, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  const resolution = new T.Vector2(),
    center = new T.Vector2(),
    eye = new T.Vector2()
  const uniforms = {}
  for (const [key, value] of Object.entries({
    grain: noise,
    resolution,
    center,
    eye,
    time: 0,
    spin: 0,
    tilt: 0.175,
    roll: 0.25,
    radius: 1,
    fade: 0,
    mode: 2,
    age: 0,
    pixel: 1,
    flight: 0,
  }))
    uniforms[key] = { value }
  const background = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: light,
      depthTest: false,
      depthWrite: false,
    }),
  )
  background.frustumCulled = false
  scene.add(background)
  const seeds = Float32Array.from({ length: count * 4 }, () => Math.random())
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count * 0.1; i++) positions[i * 3] = -1
  function points(geometry, vertexShader, fragmentShader) {
    const cloud = new T.Points(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    cloud.frustumCulled = false
    scene.add(cloud)
  }
  const particles = new T.BufferGeometry()
  particles.setAttribute('position', new T.BufferAttribute(positions, 3))
  particles.setAttribute('seed', new T.BufferAttribute(seeds, 4))
  points(particles, dustVertex, dustFragment)

  const trails = new T.BufferGeometry(),
    path = new T.BufferAttribute(new Float32Array(6000 * 3).fill(-50), 3)
  trails.setAttribute('position', path)
  points(
    trails,
    `
    uniform float time,pixel,mode;
    varying vec3 light;
    varying float glint;
    void main(){
      float age=time-position.z;
      float t=max(0.,1.-age/3.2);
      gl_Position=vec4(position.xy+vec2(sin(position.z*31.),cos(position.z*37.))*age*.016,0.,1.);
      gl_PointSize=(3.+t*7.)*pixel;
      glint=0.;
      light=vec3(1.,.56,.2)*t*t*.8*float(mode==4.);
    }`,
    dustFragment,
  )
  let index = 0,
    last = null
  function draw(x, y) {
    const t = uniforms.time.value
    if (!last || t - last.t > 0.18) last = { x, y, t }
    const n = Math.min(100, Math.ceil(Math.hypot(x - last.x, y - last.y) * 600) + 1)
    for (let i = 1; i <= n; i++) {
      const u = i / n
      path.setXYZ(
        index++ % path.count,
        2 * (last.x + (x - last.x) * u) - 1 + 0.006 * Math.random(),
        1 - 2 * (last.y + (y - last.y) * u) + 0.006 * Math.random(),
        t - 0.025 * Math.random(),
      )
    }
    last = { x, y, t }
    path.needsUpdate = true
  }
  let quality = Math.min(devicePixelRatio, mobile ? 1.6 : 1.5)
  function resize() {
    const ratio = Math.min(quality, Math.sqrt(3200000 / (innerWidth * innerHeight)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    renderer.getDrawingBufferSize(resolution)
    uniforms.pixel.value = ratio
  }
  resize()
  addEventListener('resize', resize)
  const pose = { x: 0, y: 0, zoom: 1, roll: 0, tilt: 0, panX: 0, panY: 0, spin: 0, depth: 1 }
  let zoom = 1,
    panX = 0,
    panY = 0
  function frame(dt, mode, age, collapse = 1) {
    const u = uniforms
    const smooth = 1 - Math.exp(-dt * 7)
    const mix = (a, b) => a + (b - a) * smooth
    eye.x = mix(eye.x, pose.x)
    eye.y = mix(eye.y, pose.y)
    zoom = mix(zoom, pose.zoom * pose.depth)
    panX = mix(panX, pose.panX)
    panY = mix(panY, pose.panY)
    center.set((0.5 + eye.x * 0.037 + panX) * resolution.x, (0.53 + eye.y * 0.053 + panY) * resolution.y)
    u.flight.value = pose.flight ? 1 : 0
    u.roll.value = mix(u.roll.value, (mode === 7 ? 0 : 0.235) + pose.roll + eye.x * 0.08)
    u.tilt.value = mix(u.tilt.value, 0.185 + pose.tilt + eye.y * 0.058)
    u.spin.value = mix(u.spin.value, pose.spin)
    u.time.value += dt
    u.mode.value = mode
    u.age.value = age
    u.fade.value = (1 - Math.exp(-age * 4.5)) * collapse
    u.radius.value =
      Math.min(resolution.y * 0.149, resolution.x * 0.228) * zoom * (0.32 + 0.68 * u.fade.value)
    renderer.render(scene, camera)
  }
  return {
    pose,
    draw,
    count,
    frame,
    reduce() {
      if (quality > 0.8) {
        quality = Math.max(0.8, quality * 0.8)
        resize()
      }
    },
  }
}
