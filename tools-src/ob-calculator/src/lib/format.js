// Formatting + tiny shared utilities. Pure, reusable across apps.
export const SEK = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK' })
export const pad = n => String(n).padStart(2, '0')
export const toLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const isoLocal = d => toLocal(d).replace('T', ' ')
export const dl = d => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' ' + d.toTimeString().slice(0, 5)
export const bandCls = b => (b === 'OB1' ? 'o1' : b === 'OB2' ? 'o2' : 'o0')
export const cmp = (a, b) => (a || '~').localeCompare(b || '~')
export const hmToMin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? (+m[1]) * 60 + (+m[2]) : 0 }
export const sleep = ms => new Promise(r => setTimeout(r, ms))
// escape untrusted text before it goes anywhere near innerHTML
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

// parse a date + HH:MM into a Date (same rule as calc.js: "24:00" = next-day midnight)
export function parseDT(dateStr, hhmm) {
  const [y, m, d] = dateStr.split('-').map(Number); const base = new Date(y, m - 1, d)
  if (String(hhmm).trim() === '24:00') { const x = new Date(base); x.setDate(x.getDate() + 1); return x }
  const [h, mi] = String(hhmm).trim().split(':').map(Number); const x = new Date(base); x.setHours(h, mi, 0, 0); return x
}
