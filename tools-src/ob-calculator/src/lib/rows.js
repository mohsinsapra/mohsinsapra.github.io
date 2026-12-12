// Editable verify-table rows kept on each slip as s._rows = [{date,from,to}], plus date sorting.
import { cmp, parseDT } from './format.js'
import { nextDay } from './holidays.js'

// stable per-row id so React keeps each row's DOM element across sorts/reorders (focus + caret follow the row)
let _rid = 0
export const makeRow = (date = '', from = '', to = '') => ({ date, from, to, _id: ++_rid })

export function ensureRows(s) {
  if (!s._rows) {
    s._rows = []
    ;(s.cfg && s.cfg.entries || []).forEach(e => {
      const rests = (e.rests && e.rests.length) ? e.rests : [['', '']]
      rests.forEach(r => s._rows.push(makeRow(e.date || '', r[0] || '', r[1] || '')))
    })
    if (!s._rows.length) s._rows.push(makeRow())
  } else {
    s._rows.forEach(r => { if (r._id == null) r._id = ++_rid })   // backfill ids on rows from restored snapshots
  }
  return s._rows
}

// rebuild cfg.entries + window from the rows (skipping incomplete rows so calc stays valid)
export function syncCfgFromRows(s) {
  ensureRows(s)
  const out = [], idx = {}
  s._rows.forEach(r => {
    if (!r.date || !r.from || !r.to) return
    if (!(r.date in idx)) { idx[r.date] = out.length; out.push({ date: r.date, rests: [] }) }
    out[idx[r.date]].rests.push([r.from, r.to])
  })
  s.cfg.entries = out
  const dates = out.map(e => e.date).sort()
  s.cfg.window_start = dates.length ? dates[0] + ' 00:00' : ''
  s.cfg.window_end = dates.length ? nextDay(dates[dates.length - 1]) + ' 00:00' : ''
}

export function sortRows(s) {
  ensureRows(s)
  s._rows.sort((a, b) => cmp(a.date, b.date) || cmp(a.from, b.from) || cmp(a.to, b.to))
  syncCfgFromRows(s)
}
export const slipMinDate = s => { ensureRows(s); const d = s._rows.map(r => r.date).filter(Boolean).sort(); return d.length ? d[0] : '~' }

// Flag rest rows whose time interval overlaps another rest row in the same slip.
// Uses the same datetime rule as loadRests (to<=from rolls to the next day).
export function restOverlaps(rows) {
  const iv = rows.map(r => {
    if (!r.date || !r.from || !r.to) return null
    let a, b; try { a = parseDT(r.date, r.from); b = parseDT(r.date, r.to) } catch (_) { return null }
    if (isNaN(a) || isNaN(b)) return null
    if (b <= a) b = new Date(b.getTime() + 86400000)
    return [+a, +b]
  })
  return iv.map((p, i) => !!p && iv.some((o, j) => j !== i && o && Math.max(p[0], o[0]) < Math.min(p[1], o[1])))
}
export const restOvlMsg = n => (n ? `⧉ ${n} rest period${n === 1 ? '' : 's'} overlap another — they cover the same time twice. Fix or remove the duplicate so the work between rests is correct.` : '')
