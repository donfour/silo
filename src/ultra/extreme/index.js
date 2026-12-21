import material from './material.glsl?raw'
import rays from './rays.frag?raw'
import combine from './combine.glsl?raw'
import volumeURL from './field.bin?url'
import reliefURL from './relief.webp?url'

async function download(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Extreme asset unavailable (' + response.status + ')')
  return response.blob()
}

async function decodeField() {
  const blob = await download(volumeURL)
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'))
  const data = new Uint8Array(await new Response(stream).arrayBuffer())
  if (data.length !== 216 * 216 * 72 * 4) throw Error('Incomplete radiance volume')
  return data
}

async function decodeRelief() {
  const blob = await download(reliefURL)
  return Promise.all(
    [0, 1, 2, 3].map((i) =>
      createImageBitmap(blob, 0, i * 1024, 1024, 1024, { colorSpaceConversion: 'none' }),
    ),
  )
}

export async function prepare(gl, program, pass, header, stock) {
  const [data, heights] = await Promise.all([decodeField(), decodeRelief()])
  const surface = program(false, false, false, 3, material)
  gl.useProgram(surface.pg)
  for (const [name, unit] of [
    ['largeMaps', 9],
    ['surfaceMaps', 10],
    ['probes', 11],
    ['bounce', 12],
    ['drum', 13],
    ['relief', 15],
  ])
    gl.uniform1i(gl.getUniformLocation(surface.pg, name), unit)
  const trace = pass(header + rays)
  const resolve = pass(
    stock.replace('300 es', '300 es\n#define EXTREME').replace('// EXTREME_COMBINE', combine),
  )
  const vol = gl.TEXTURE_3D,
    arr = gl.TEXTURE_2D_ARRAY
  gl.activeTexture(gl.TEXTURE14)
  gl.bindTexture(vol, gl.createTexture())
  gl.texImage3D(vol, 0, gl.RGBA8, 216, 216, 72, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.texParameteri(vol, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(vol, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(vol, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(vol, gl.TEXTURE_WRAP_R, gl.REPEAT)
  gl.activeTexture(gl.TEXTURE15)
  gl.bindTexture(arr, gl.createTexture())
  gl.texStorage3D(arr, 11, gl.RGBA8, 1024, 1024, 4)
  heights.forEach((image, i) => {
    gl.texSubImage3D(arr, 0, 0, 0, i, 1024, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, image)
    image.close()
  })
  gl.generateMipmap(arr)
  gl.activeTexture(gl.TEXTURE0)
  if (gl.getError() !== gl.NO_ERROR) throw Error('Could not allocate Extreme textures')
  return { surface, trace, resolve, bytes: data.length + (16 * (4 ** 11 - 1)) / 3 }
}
