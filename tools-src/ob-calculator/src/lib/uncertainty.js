// Model-flagged shaky OCR values: map them to cells (verify) and to timeline boundaries (results).
import { toLocal, esc, parseDT } from './format.js'

// map model-flagged uncertain values -> cell keys for highlighting in the verify table
export function uncMap(cfg) {
  const m = {}
  ;(cfg && cfg.uncertain || []).forEach(u => {
    if (typeof u === 'string') return
    if (u.field === 'date') m[(u.date || '') + '|date'] = u.reason || 'uncertain'
    else m[(u.date || '') + '|' + (u.rest || 0) + '|' + u.field] = u.reason || 'uncertain'
  })
  return m
}

export function buildUnc(arr) {
  const U = { times: {}, dates: {} }
  for (const u of (arr || [])) {
    if (typeof u === 'string') continue                 // legacy prose -> banner only
    if (u.field === 'date') { if (u.date) U.dates[u.date] = u.reason || 'uncertain date'; continue }
    if (!u.date || !u.value) continue
    try {
      const d = parseDT(u.date, u.value)                // rest endpoint = a work-interval boundary
      U.times[toLocal(d)] = u.reason || 'uncertain value'
      if (u.field === 'to') U.times[toLocal(new Date(d.getTime() + 86400000))] = u.reason || 'uncertain value' // crosses midnight
    } catch (e) { /* ignore */ }
  }
  return U
}
export const uncReason = (UNC, d) => { const iso = toLocal(d); return UNC.times[iso] || UNC.dates[iso.slice(0, 10)] || null }

const uncLabel = u => {
  if (typeof u === 'string') return esc(u)
  const f = u.field === 'date' ? 'date' : (u.field === 'to' ? 'end time' : 'start time')
  return `${esc(u.date)} · ${f} “${esc(u.value)}” — ${esc(u.reason || 'unclear digit')}`
}
// returns HTML (model-supplied parts are escaped) for the amber "values look uncertain" banner
export function uncSummaryHtml(arr) {
  if (!arr || !arr.length) return ''
  const n = arr.length
  return `⚠ ${n} value${n > 1 ? 's' : ''} look uncertain — kept as the model's best guess but <b>highlighted amber</b> in the timeline below. Hover a highlighted cell for the reason, then confirm or fix it:<br>• ` + arr.map(uncLabel).join('<br>• ')
}
