// Swedish public holidays (red days) COMPUTED for any year — never hard-coded to one year.
// Fixed dates + Easter (Anonymous Gregorian / Computus) + the Midsummer & All-Saints Saturday rules.
export function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1)
}
export const isoD = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export function swedishHolidays(y) {
  const e = easterSunday(y)
  const sat = (mo, from) => { const d = new Date(y, mo, from); d.setDate(from + ((6 - d.getDay() + 7) % 7)); return d }
  return [
    { date: `${y}-01-01`, name: 'Nyårsdagen' },
    { date: `${y}-01-06`, name: 'Trettondedag jul' },
    { date: isoD(addDays(e, -2)), name: 'Långfredagen' },
    { date: isoD(e), name: 'Påskdagen' },
    { date: isoD(addDays(e, 1)), name: 'Annandag påsk' },
    { date: `${y}-05-01`, name: 'Första maj' },
    { date: isoD(addDays(e, 39)), name: 'Kristi himmelsfärdsdag' },
    { date: isoD(addDays(e, 49)), name: 'Pingstdagen' },
    { date: `${y}-06-06`, name: 'Sveriges nationaldag' },
    { date: isoD(sat(5, 20)), name: 'Midsommardagen' },   // Saturday between Jun 20–26
    { date: isoD(sat(9, 31)), name: 'Alla helgons dag' },  // Saturday between Oct 31–Nov 6
    { date: `${y}-12-25`, name: 'Juldagen' },
    { date: `${y}-12-26`, name: 'Annandag jul' },
  ].sort((a, b) => a.date.localeCompare(b.date))
}

// Saved overrides are kept PER YEAR; any year without an override is computed on demand.
export function loadHolStore() {
  try {
    const raw = JSON.parse(localStorage.getItem('ob_holidays') || 'null')
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw          // already per-year
    if (Array.isArray(raw) && raw.length) {                                        // migrate old flat array
      const y = (raw[0].date || '').slice(0, 4) || String(new Date().getFullYear())
      return { [y]: raw.map(h => ({ date: (h.date || '').trim(), name: h.name || '' })) }
    }
  } catch (e) { /* ignore */ }
  return {}
}
export const saveHolStore = store => localStorage.setItem('ob_holidays', JSON.stringify(store))
export const holidaysForYear = (store, y) => (store[y] ? store[y] : swedishHolidays(+y))

export function nextDay(s) { const d = new Date(s); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10) }

// holiday date strings that fall within the span of the given entries (across every year they touch)
export function holsFor(store, es) {
  if (!es.length) return []
  const ds = es.map(e => e.date).filter(Boolean).sort(); if (!ds.length) return []
  const y0 = +ds[0].slice(0, 4), y1 = +ds[ds.length - 1].slice(0, 4)
  let all = []
  for (let y = y0; y <= y1; y++) all = all.concat(holidaysForYear(store, y).map(h => (h.date || '').trim()).filter(Boolean))
  return all.filter(h => h >= ds[0] && h <= ds[ds.length - 1])
}
