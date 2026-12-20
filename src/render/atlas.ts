import * as THREE from 'three'
import { pad } from '../config'
export async function signs() {
  await document.fonts.load('700 80px "Barlow Condensed"')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4096
  const ctx = canvas.getContext('2d')!
  function text(str: string, y: number, size: number, color = '#fff', width = 235) {
    ctx.fillStyle = color
    ctx.font = '700 ' + size + 'px "Barlow Condensed"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(str, 128, y, width)
  }
  for (let i = 1; i < 256; i++) {
    ctx.save()
    ctx.translate((i % 16) * 256, Math.floor(i / 16) * 256)
    ctx.beginPath()
    ctx.rect(1, 1, 254, 254)
    ctx.clip()
    if (i < 200) {
      text('L E V E L', 31, 33)
      text(pad(i), 132, 207)
      ctx.clearRect(0, 126, 255, 3)
      ctx.fillStyle = 'white'
      ctx.fillRect(38, 226, 180, 3)
      for (let j = 0; j < 9; j++) ctx.fillRect(39 + j * 22, 234, 3, j % 4 ? 6 : 13)
    } else if (i === 201) {
      ctx.fillStyle = '#685941'
      ctx.fillRect(0, 0, 256, 256)
      text('D I S P A T C H', 21, 27)
      for (let j = 0; j < 9; j++) {
        ctx.save()
        ctx.translate(13 + (j % 3) * 79, 46 + Math.floor(j / 3) * 69)
        ctx.rotate(0.1 * Math.cos(7 * j))
        ctx.fillStyle = ['#d9bb8c', '#e7dda9', '#a2b8ae', '#ca9059'][j % 4]
        ctx.fillRect(0, 0, 64, 54 + (j % 2) * 22)
        ctx.fillStyle = '#665a49'
        ctx.fillRect(4, 5, 54, 8)
        for (let m = 0; m < 7; m++) ctx.fillRect(5, 17 + 4 * m, 29 + 19 * Math.cos(j + m), 1.2)
        ctx.restore()
      }
    } else if (i === 205) {
      const s = ctx.createLinearGradient(0, 0, 0, 256)
      s.addColorStop(0, '#74979e')
      s.addColorStop(1, '#f5d297')
      ctx.fillStyle = s
      ctx.fillRect(0, 0, 256, 256)
      ctx.fillStyle = '#fde4b3'
      ctx.beginPath()
      ctx.arc(184, 82, 31, 0, 6.29)
      ctx.fill()
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = ['#879384', '#576d66', '#314946', '#233737'][k]
        ctx.beginPath()
        ctx.moveTo(0, 256)
        for (let j = 0; j < 260; j++)
          ctx.lineTo(
            j,
            122 +
              k * 31 +
              Math.sin(j * 0.03 + k * 7) * 26 +
              Math.sin(j * 5) * 4 +
              Math.sin(j * 0.18) * 3,
          )
        ctx.lineTo(256, 256)
        ctx.fill()
      }
    } else if (i === 206) {
      ctx.strokeStyle = '#d0b88b'
      ctx.lineWidth = 12
      for (let j = 0; j < 3; j++) {
        ctx.beginPath()
        ctx.moveTo(27, 72 + j * 47)
        ctx.lineTo(128, 118 + j * 47)
        ctx.lineTo(229, 72 + j * 47)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.moveTo(27, 72)
      ctx.lineTo(128, 26)
      ctx.lineTo(229, 72)
      ctx.stroke()
    } else if (i >= 215 && i <= 217) {
      ctx.translate(128, 128)
      ctx.fillStyle = '#dbd5bb'
      ctx.beginPath()
      ctx.arc(0, 0, 124, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#39291e'
      for (let k = 0; k <= 40; k++) {
        ctx.save()
        ctx.rotate(-2.27 + (4.54 * k) / 40)
        ctx.fillStyle = k > 32 ? '#a13619' : '#231f1c'
        ctx.fillRect(-1.6, -112, 3.2, k % 5 ? 10 : 22)
        ctx.restore()
      }
      ctx.font = '700 23px "Barlow Condensed"'
      ctx.textAlign = 'center'
      ctx.fillText('P  /  ' + (i - 205), 0, 56)
      ctx.rotate((i - 216) * 0.92 + 0.26)
      ctx.fillRect(-3, -99, 6, 130)
      ctx.beginPath()
      ctx.arc(0, 0, 10, 0, Math.PI * 2)
      ctx.fill()
    } else if (i >= 230) text(pad(i - 230), 119, 190)
    else {
      const labels: Record<number, string> = {
        202: '↑    HABITATION     /     A',
        203: '↑    PUMP STATION     /     B',
        204: 'CAUTION     •     INTAKE',
        208: '◀   SLIDE',
        209: 'D E E P W E L L',
        210: '◀   WATER   /   03',
        211: '◀   CENTRAL   CROSSING',
        212: 'DISTRICT   /   WEST',
        213: 'SERVICE   /   04   ▶',
        214: '↑     COMMONS    /    CANTEEN',
        218: 'RETURN  ▶',
        219: 'CENTRAL  STAIR',
        220: 'FREIGHT  STAIR',
      }
      text(labels[i] || 'SERVICE', 123, 180)
    }
    ctx.restore()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
