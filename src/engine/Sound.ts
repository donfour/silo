import type { PerspectiveCamera } from 'three'
import { vec } from '../generation/Builder'
import { level, service } from '../config'
/** Locally synthesized air return, transformer harmonics and positional pumps. */
export class Sound {
  ctx?: AudioContext
  master?: GainNode
  spatial?: PannerNode
  on = false
  lastStep = 0
  init() {
    const ctx = (this.ctx = new AudioContext())
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    this.spatial = ctx.createPanner()
    this.spatial.refDistance = 4
    this.spatial.connect(this.master)
    const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() - 0.5
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 220
    source.connect(filter).connect(this.master)
    source.start()
    for (const freq of [42, 58.9, 60, 83.5, 120, 181, 239]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      gain.gain.value = freq === 42 ? 0.16 : 0.044
      osc.frequency.value = freq
      osc.connect(gain).connect(this.spatial)
      osc.start()
    }
  }
  toggle() {
    if (!this.ctx) this.init()
    this.ctx!.resume()
    this.on = !this.on
    this.master!.gain.setTargetAtTime(this.on ? 0.31 : 0, this.ctx!.currentTime, 0.1)
  }
  impact(door = false) {
    if (!this.on) return
    const ctx = this.ctx!,
      osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    osc.type = door ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(door ? 175 : 105, now)
    osc.frequency.exponentialRampToValueAtTime(door ? 38 : 43, now + (door ? 0.5 : 0.14))
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + (door ? 0.64 : 0.17))
    osc.connect(gain).connect(this.master!)
    osc.start()
    osc.stop(now + 0.7)
  }
  update(camera: PerspectiveCamera, step: number) {
    if (!this.on) return
    const p = camera.position,
      d = camera.getWorldDirection(vec())
    const l = this.ctx!.listener
    l.setPosition(p.x, p.y, p.z)
    l.setOrientation(d.x, d.y, d.z, 0, 1, 0)
    this.spatial!.setPosition(0, p.y, 0)
    this.spatial!.refDistance = service(level(p.y - 1.7)) ? 14 : 4
    if (step - this.lastStep > 3) {
      this.impact()
      this.lastStep = step
    }
  }
}
