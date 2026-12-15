let ctx,
  volume,
  stereo,
  enabled = false
function tone(frequency, duration, gain, to = frequency) {
  const osc = ctx.createOscillator(),
    amp = ctx.createGain(),
    t = ctx.currentTime
  osc.frequency.setValueAtTime(frequency, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + duration)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(gain, t + 0.08)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(amp).connect(stereo)
  osc.start(t)
  osc.stop(t + duration)
}
export const sound = {
  async toggle(mode) {
    if (!ctx) {
      ctx = new AudioContext()
      volume = ctx.createGain()
      volume.gain.value = 0
      stereo = ctx.createStereoPanner()
      stereo.connect(volume).connect(ctx.destination)
      for (const f of [55, 82.4, 110, 110.32, 164.81]) {
        const drone = ctx.createOscillator()
        drone.frequency.value = f
        drone.connect(stereo)
        drone.start()
      }
    }
    await ctx.resume()
    enabled = !enabled
    this.scene(mode)
    return enabled
  },
  scene(mode) {
    if (!ctx) return
    volume.gain.setTargetAtTime(enabled && mode !== 5 ? 0.045 : 0, ctx.currentTime, 0.14)
    if (!enabled || mode === 5) return
    const f = [329.63, 110, 220, 293.66, 440][mode]
    tone(f, 4, 1.8, mode === 2 ? 36 : f)
    tone(f * 1.5, 3, 0.76)
    tone(92, mode === 1 ? 3 : 1.4, mode === 1 ? 5 : 2, 29)
  },
  pan(x) {
    if (enabled) stereo.pan.setTargetAtTime(x, ctx.currentTime, 0.15)
  },
}
