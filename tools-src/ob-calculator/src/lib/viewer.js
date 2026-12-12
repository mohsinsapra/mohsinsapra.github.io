// Image viewer powered by PhotoSwipe v5 (native pinch-zoom, double-tap, swipe, wheel).
// Bundled with the page and loaded on demand.
import 'photoswipe/style.css'
let _PhotoSwipe = null, pswp = null

const ensurePswp = async () => _PhotoSwipe || (_PhotoSwipe = (await import('photoswipe')).default)

// PhotoSwipe needs each slide's pixel size — resolve natural dimensions first
const imgSize = src => new Promise(res => {
  const im = new Image()
  im.onload = () => res({ src, width: im.naturalWidth || 1600, height: im.naturalHeight || 1200 })
  im.onerror = () => res({ src, width: 1600, height: 1200 })
  im.src = src
})

export async function openViewer(srcs, index) {
  if (!srcs.length) return
  const [PhotoSwipe, dataSource] = await Promise.all([ensurePswp(), Promise.all(srcs.map(imgSize))])
  if (pswp) { try { pswp.destroy() } catch (_) { /* noop */ } pswp = null }
  pswp = new PhotoSwipe({
    dataSource, index: Math.max(0, index), loop: true, bgOpacity: 0.92,
    wheelToZoom: true, padding: { top: 20, bottom: 20, left: 14, right: 14 },
  })
  pswp.on('destroy', () => { pswp = null })
  pswp.init()
}
export const openImage = url => openViewer([url], 0)
export function closeViewer() { if (pswp) { try { pswp.close() } catch (_) { /* noop */ } } }
