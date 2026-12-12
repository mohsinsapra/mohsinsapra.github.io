// Convert a combined WORK timeline back into rest entries so it can fill the Verify table.
// rests = the complement of (merged) work within the full-day window; multi-day gaps are
// chunked at midnight so each row stays <24h. Verified to round-trip exactly through calc.js.
export function workToEntries(work) {
  const D = s => new Date(String(s).replace(' ', 'T'))
  const pad = n => String(n).padStart(2, '0')
  const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes())
  const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const mid = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
  const add1 = d => { const x = new Date(d); x.setDate(x.getDate() + 1); return x }
  const isMid = d => d.getHours() === 0 && d.getMinutes() === 0
  let iv = work.map(w => [D(w[0]), D(w[1])]).filter(p => p[1] > p[0]).sort((a, b) => a[0] - b[0])
  if (!iv.length) return []
  const merged = [iv[0].slice()]                                  // union overlapping/adjacent work
  for (let i = 1; i < iv.length; i++) {
    const last = merged[merged.length - 1]
    if (iv[i][0] <= last[1]) { if (iv[i][1] > last[1]) last[1] = iv[i][1] } else merged.push(iv[i].slice())
  }
  const winStart = mid(merged[0][0]), winEnd = add1(mid(merged[merged.length - 1][1]))
  const rests = []; let cur = new Date(winStart)
  for (const [ws, we] of merged) { if (ws > cur) rests.push([new Date(cur), new Date(ws)]); if (we > cur) cur = new Date(we) }
  if (cur < winEnd) rests.push([new Date(cur), new Date(winEnd)])
  const out = [], idx = {}
  const push = (date, from, to) => { if (!(date in idx)) { idx[date] = out.length; out.push({ date, rests: [] }) } out[idx[date]].rests.push([from, to]) }
  for (const [a, b] of rests) {
    if ((b - a) / 3600000 < 24) { push(ds(a), hhmm(a), isMid(b) ? '24:00' : hhmm(b)) }
    else { let c = new Date(a); while (c < b) { const nm = add1(mid(c)), seg = nm < b ? nm : b; push(ds(c), hhmm(c), isMid(seg) ? '24:00' : hhmm(seg)); c = seg } }
  }
  return out
}
