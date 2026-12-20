import {
  createElement,
  VolumeX,
  Volume2,
  Settings2,
  Maximize,
  Minimize,
  Keyboard,
  ChevronLeft,
  ChevronRight,
  Mouse,
  Move,
  ArrowUp,
  X,
  Check,
} from 'lucide'
import { views } from './engine/views'
import { district, pad, count } from './config'
import { Sound } from './engine/Sound'
const icons = {
  VolumeX,
  Volume2,
  Settings2,
  Maximize,
  Minimize,
  Keyboard,
  ChevronLeft,
  ChevronRight,
  Mouse,
  Move,
  ArrowUp,
  X,
  Check,
}
const icon = (name: keyof typeof icons) =>
  createElement(icons[name], { width: '20', height: '20', 'stroke-width': 1.65 }).outerHTML
const $ = (id: string) => document.getElementById(id)!
const button = (id: string, name: keyof typeof icons, label: string) =>
  `<button id="${id}" class="icon" title="${label}" aria-label="${label}">${icon(name)}</button>`
const wordmark = `<div class="brand"><svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.55" stroke-linejoin="round" stroke-linecap="round"><path d="M3 12 20 4l17 8-17 8zM3 19.5l17 8 17-8M3 27l17 8 17-8"/></svg>DEEPWELL</div>`
const touch = matchMedia('(pointer:coarse)').matches
export class UI {
  panel = ''
  index = 0
  active = false
  sound = new Sound()
  constructor(
    public options: {
      quality: number
      choose: (n: number) => void
      visit: (i: number) => void
      start: () => void
      stop: () => void
      bob: (v: boolean) => void
      exposure: (v: number) => void
      interact: () => void
      go: (n: number) => void
    },
  ) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
  <div id="shade"></div>
  <header>${wordmark}<nav>
   ${button('sound', 'VolumeX', 'Ambient sound')}${button('keys', 'Keyboard', 'Controls')}${button('settings', 'Settings2', 'Settings')}${button('screen', 'Maximize', 'Fullscreen')}
  </nav></header>
  <section id="about"><div id="loc" class="mono"></div><h1></h1></section>
  <button id="start">${icon(touch ? 'Move' : 'Mouse')}${touch ? 'Tap' : 'Click'} to explore</button>
  <section id="pager"><button id="index" class="mono" title="Viewpoints" aria-label="Viewpoints"></button>${button('prev', 'ChevronLeft', 'Previous view')}${button('next', 'ChevronRight', 'Next view')}</section>
  <div id="overlay" hidden><aside><div id="heading"></div><div id="content"></div></aside></div>
  <div id="play"><span id="dot"></span><div id="level" class="mono"></div><button id="use"></button><div id="hint"></div></div>
  <div id="mobile"><div id="stick"><i></i></div>${button('exit', 'X', 'Stop exploring')}${button('jump', 'ArrowUp', 'Jump')}</div>
  <div id="loading">${wordmark}<span><i></i></span></div>`,
    )
    if (!document.fullscreenEnabled) $('screen').style.display = 'none'
    if (touch) document.body.classList.add('touch')
    $('prev').onclick = () => this.next(-1)
    $('next').onclick = () => this.next(1)
    $('start').onclick = options.start
    $('exit').onclick = options.stop
    $('use').onclick = options.interact
    $('screen').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen()
      else
        document.documentElement
          .requestFullscreen?.()
          .catch(() => this.hint('Fullscreen unavailable in this window'))
    }
    document.onfullscreenchange = () => {
      $('screen').innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize')
    }
    $('sound').onclick = () => {
      this.sound.toggle()
      $('sound').innerHTML = icon(this.sound.on ? 'Volume2' : 'VolumeX')
      $('sound').setAttribute('aria-pressed', String(this.sound.on))
    }
    $('overlay').onclick = (e) => {
      if (e.target === $('overlay')) this.close()
    }
    $('settings').onclick = () => this.settings()
    $('index').onclick = () => this.views()
    $('keys').onclick = () => this.keys()
  }
  ready() {
    document.body.classList.add('ready')
    $('loading').remove()
  }
  next(direction: number) {
    this.options.visit((this.index + direction + views.length) % views.length)
  }
  hint(t: string) {
    $('hint').textContent = t
    $('hint').animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], {
      duration: 3600,
      fill: 'forwards',
    })
  }
  playing(on: boolean) {
    this.close()
    this.active = on
    document.body.classList.toggle('active', on)
    if (on)
      this.hint(
        touch
          ? 'Drag to look around'
          : 'W A S D   Move      ·      E   Interact      ·      Esc   Release',
      )
  }
  setName(i: number, level?: number) {
    this.index = i
    const v = views[i],
      f = level ?? v.f
    $('loc').innerHTML = `<span>Level ${pad(f)}</span><b></b>${district(f)}`
    document.querySelector('h1')!.textContent = level ? 'Landing ' + pad(f) : v.name
    $('index').innerHTML = `<strong>${pad(i + 1)}</strong><span>/</span>${views.length}`
  }
  status(f: number, fly: boolean, action: string) {
    const value = (fly ? 'Fly   /   ' : '') + 'Level ' + pad(f) + '   ·   ' + district(f)
    if ($('level').textContent !== value) $('level').textContent = value
    if ($('use').textContent !== action) $('use').textContent = action
  }
  close() {
    this.panel = ''
    $('overlay').hidden = true
  }
  open(title: string, html: string) {
    this.panel = title
    $('overlay').hidden = false
    $('heading').innerHTML = `<h2>${title}</h2>${button('close', 'X', 'Close')}`
    $('close').onclick = () => this.close()
    $('content').innerHTML = html
  }
  views() {
    this.open(
      'Viewpoints',
      views
        .map(
          (v, i) =>
            `<button class="row view ${i === this.index ? 'selected' : ''}" data-n="${i}"><small>${pad(i + 1)}</small>${v.name}${icon(i === this.index ? 'Check' : 'ChevronRight')}</button>`,
        )
        .join(''),
    )
    document.querySelectorAll<HTMLButtonElement>('.view').forEach(
      (b) =>
        (b.onclick = () => {
          this.close()
          this.options.visit(+b.dataset.n!)
        }),
    )
  }
  keys() {
    const items = [
      ['Move', 'W A S D'],
      ['Look', 'Mouse / drag'],
      ['Run', 'Shift'],
      ['Jump', 'Space'],
      ['Open or close door', 'E'],
      ['Fly mode', 'F'],
      ['Fly up / down', 'Space / Q'],
      ['Next viewpoint', '→'],
      ['Release cursor', 'Esc'],
    ]
    this.open(
      'Controls',
      items.map(([a, b]) => `<div class="row">${a}<kbd>${b}</kbd></div>`).join('') +
        '<p>Cross the bridge to the marked door or take the spiral stair to a new level. In fly mode, press F again to return to your starting point.</p>',
    )
  }
  head = true
  exp = 1.13
  settings() {
    this.open(
      'Settings',
      `<label>Rendering quality</label><div class="split">${['Low', 'Balanced', 'High', 'Max'].map((v, i) => `<button class="preset ${this.options.quality === i ? 'selected' : ''}">${v}</button>`).join('')}</div>
   <label for="exp">Exposure</label><input id="exp" type="range" min="0.55" max="2.05" step="0.02" value="${this.exp}">
   <label class="row" for="bob">Head movement<input type="checkbox" id="bob" ${this.head ? 'checked' : ''}></label>
   <label class="row" for="stats">Performance monitor<input type="checkbox" id="stats" ${!$('meter').hidden ? 'checked' : ''}></label>
   <label>Travel to level</label><form><input id="number" type="number" step="1" min="1" max="${count}" required value="${views[this.index].f}"><button>Go to landing ${icon('ArrowUp')}</button></form>`,
    )
    document.querySelectorAll<HTMLButtonElement>('.preset').forEach(
      (el, i) =>
        (el.onclick = () => {
          this.options.quality = i
          this.options.choose(i)
          this.settings()
        }),
    )
    $('bob').onchange = () => this.options.bob((this.head = !this.head))
    $('stats').onchange = () => {
      $('meter').hidden = !$('meter').hidden
    }
    $('exp').oninput = () => {
      this.exp = +($('exp') as HTMLInputElement).value
      this.options.exposure(this.exp)
    }
    document.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault()
      this.close()
      this.options.go(+($('number') as HTMLInputElement).value)
    }
  }
}
