import { firstVisitStore } from '../install.js'

// Register the selected assets before sending any requests. Each logical
// texture has one weight, even if a driver requires a second format.
export function transfers(urls, sizes, report) {
  let total = 0
  let loaded = 0
  let prepared = 0
  let last = 0
  function notify() {
    // 90 points for transfers, 8 for renderer milestones. The remaining
    // two belong to the first frame, which the caller explicitly confirms.
    const percent = Math.floor((90 * loaded) / total) + prepared
    if (percent > last) {
      last = percent
      report(percent)
    }
  }

  function asset(path, type = 'arraybuffer') {
    const weight = sizes[path]
    if (!weight || !urls[path]) throw Error('Missing asset ' + path)
    total += weight
    let credited = 0
    return (file = path) =>
      new Promise((resolve, reject) => {
        if (!urls[file] || !sizes[file]) throw Error('Missing asset ' + file)
        // Native progress events avoid keeping additional response chunks
        // in JS while iOS is streaming a single texture at a time.
        const store = firstVisitStore()
        const xhr = new XMLHttpRequest()
        const credit = (value) => {
          if (value <= credited) return
          loaded += value - credited
          credited = value
          notify()
        }
        xhr.open('GET', urls[file])
        xhr.responseType = type
        xhr.onprogress = (event) => {
          if (xhr.status !== 200) return
          const size = event.lengthComputable && event.total ? event.total : sizes[file]
          credit(Math.min(weight, Math.floor((weight * event.loaded) / size)))
        }
        const fail = () => reject(Error('Could not load ' + file + ' (' + xhr.status + ')'))
        xhr.onerror = xhr.onabort = xhr.ontimeout = fail
        xhr.onload = () => {
          if (xhr.status !== 200 || !xhr.response) return fail()
          credit(weight)
          store?.(xhr)
          resolve(type === 'blob' ? xhr.response : new Uint8Array(xhr.response))
        }
        xhr.send()
      })
  }
  function ready(points) {
    prepared = points
    notify()
  }
  return { asset, ready }
}

// Start a transfer now, consume it once its upload slot is ready. Attach an
// error handler immediately, even if an earlier layer has not finished yet.
export function ahead(read) {
  let pending = read()
  pending.catch(() => {})
  return () => {
    const result = pending
    pending = null
    return result
  }
}

// Slide a bounded window over the material layers in upload order. Advancing
// on consumption (not on request completion) bounds memory on fast networks.
export function prefetch(readers, depth) {
  let next = 0
  const queue = []
  function fill() {
    while (queue.length < depth && next < readers.length) queue.push(ahead(readers[next++]))
  }
  fill()
  return async () => {
    const value = await queue.shift()()
    fill()
    return value
  }
}
