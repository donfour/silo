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
