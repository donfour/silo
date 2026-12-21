// The same section is used at many elevations and at several LODs.
// Run the original deformation once per distinct casting. Keep survey
// vertices for material coordinates, the Cycles charts and the other presets.
export function sectionBaker(gl, deform, fan) {
  const pg = gl.createProgram()
  const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=1) in vec3 n;
uniform vec3 rot;
uniform bool gallery,castPier;
out vec3 position;
out vec2 normalXY;
void main(){
 vec3 rawP;vec2 adjusted;
 ${deform}
 position=rawP;
 normalXY=adjusted;
 gl_Position=vec4(0.,0.,0.,1.);
}`
  const fragment = `#version 300 es
precision highp float;
out vec4 color;
void main(){color=vec4(0.);}`
  for (const [stage, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const sh = gl.createShader(stage)
    gl.shaderSource(sh, source)
    gl.compileShader(sh)
    gl.attachShader(pg, sh)
    gl.deleteShader(sh)
  }
  gl.transformFeedbackVaryings(pg, fan ? ['position', 'normalXY'] : ['position'], gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(pg)
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) {
    console.warn('Section cache unavailable', gl.getProgramInfoLog(pg))
    gl.deleteProgram(pg)
    return null
  }
  const rot = gl.getUniformLocation(pg, 'rot')
  const gallery = gl.getUniformLocation(pg, 'gallery')
  const cast = gl.getUniformLocation(pg, 'castPier')
  return {
    capture(vao, count, isGallery, floor) {
      const data = new Float32Array(count * (fan ? 5 : 3))
      const storage = gl.createBuffer()
      gl.useProgram(pg)
      gl.uniform3f(rot, 1, 0, floor * 4.94)
      gl.uniform1i(gallery, isGallery)
      gl.uniform1i(cast, isGallery)
      gl.bindVertexArray(vao)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, storage)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, data.byteLength, gl.STATIC_COPY)
      gl.enable(gl.RASTERIZER_DISCARD)
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArrays(gl.POINTS, 0, count)
      gl.endTransformFeedback()
      gl.disable(gl.RASTERIZER_DISCARD)
      // One load-time read for tight bounds. No readbacks while navigating.
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, data)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
      gl.bindVertexArray(null)
      if (
        gl.getError() !== gl.NO_ERROR ||
        !data.every(Number.isFinite) ||
        !data.some((x) => Math.abs(x) > 1)
      ) {
        gl.deleteBuffer(storage)
        return null
      }
      return { data, storage }
    },
    dispose() {
      gl.useProgram(null)
      gl.deleteProgram(pg)
    },
  }
}

// Keep triangle order including coplanar decals. A range is always a contiguous
// slice of the original EBO. Never reorder the triangles or rewrite indices.
export function partition(vertices, indices, ranges, stride = 3) {
  const groups = []
  for (const [start, count] of ranges) {
    for (let i = start; i < start + count;) {
      let a = Infinity,
        b = Infinity,
        z = Infinity,
        x = -Infinity,
        y = -Infinity,
        h = -Infinity
      const first = i
      const stop = Math.min(i + 384 * 3, start + count)
      for (; i < stop; i += 3) {
        if (i - first >= 96 * 3 && (x - a > 3 || y - b > 3 || h - z > 2)) break
        for (let j = i; j < i + 3; j++) {
          const k = indices[j] * stride
          const X = vertices[k],
            Y = vertices[k + 1],
            Z = vertices[k + 2]
          a = Math.min(a, X)
          b = Math.min(b, Y)
          z = Math.min(z, Z)
          x = Math.max(x, X)
          y = Math.max(y, Y)
          h = Math.max(h, Z)
        }
      }
      groups.push(first, i - first, a, b, z, x, y, h)
    }
  }
  return new Float32Array(groups)
}

// Pull the five clip planes back into section space. Use positive vertices
// to reject whole bounds. Leave enough guard for every temporal sample.
export function visibility(gl, multi) {
  const fr = new Float64Array(5 * 7)
  let offsets = new Int32Array(64),
    counts = new Int32Array(64)
  let length = 0,
    total = 0
  return {
    filter(groups, planes, c, s, dz) {
      for (let j = 0; j < 5; j++) {
        const p = planes[j],
          i = j * 7
        const u = p[0] * c + p[1] * s,
          v = p[1] * c - p[0] * s
        fr[i] = u
        fr[i + 1] = v
        fr[i + 2] = p[2]
        fr[i + 3] = p[2] * dz + p[3]
        fr[i + 4] = u < 0 ? 2 : 5
        fr[i + 5] = v < 0 ? 3 : 6
        fr[i + 6] = p[2] < 0 ? 4 : 7
      }
      length = total = 0
      // Bridge short invisible gaps to avoid spending a draw on each small span.
      const gap = 3 * (multi ? 160 : 900)
      outer: for (let i = 0; i < groups.length; i += 8) {
        for (let j = 0; j < 35; j += 7) {
          if (
            fr[j] * groups[i + fr[j + 4]] +
              fr[j + 1] * groups[i + fr[j + 5]] +
              fr[j + 2] * groups[i + fr[j + 6]] +
              fr[j + 3] <
            0
          )
            continue outer
        }
        const start = groups[i],
          size = groups[i + 1]
        const skip = length ? start - offsets[length - 1] / 4 - counts[length - 1] : Infinity
        if (skip <= gap) {
          counts[length - 1] += skip + size
          total += skip + size
        } else {
          if (length === offsets.length) {
            const off = new Int32Array(length * 2),
              num = new Int32Array(length * 2)
            off.set(offsets)
            num.set(counts)
            offsets = off
            counts = num
          }
          offsets[length] = start * 4
          counts[length++] = size
          total += size
        }
      }
      return total / 3
    },
    flush() {
      if (length > 1 && multi) {
        multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, offsets, 0, length)
        return 1
      }
      for (let i = 0; i < length; i++)
        gl.drawElements(gl.TRIANGLES, counts[i], gl.UNSIGNED_INT, offsets[i])
      return length
    },
  }
}
