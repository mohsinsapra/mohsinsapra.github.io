// Editable Swedish public-holiday list, per year (feeds the holiday OB1/OB2 rule).
export default function HolidaysPanel({ settings, holYear, setHolYear, list, isCustom, onEdit, onDel, onAdd, onResetYear }) {
  const nDates = list.filter(h => (h.date || '').trim()).length
  return (
    <details className="hols">
      <summary>Swedish public holidays <span className="hcount">· {holYear} · {nDates} date{nDates === 1 ? '' : 's'} · {isCustom ? 'edited' : 'auto'}</span><span className="chev">▾</span></summary>
      <p className="how">These dates drive the holiday rule: a holiday daytime <span className="t-day">{settings.dayStart}</span>–<span className="t-eve">{settings.eveStart}</span> counts as <b>OB1</b>, and the holiday night plus the evening before a holiday count as <b>OB2</b>. The list is <b>computed automatically for any year</b> (it follows Easter forward each year), so it's never tied to one year — just pick the year. Edit a date, remove one, or add your own; changes are saved per year in this browser and applied when you Calculate.</p>
      <div className="hfoot" style={{ paddingBottom: 6 }}>
        <label style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>Year
          <input className="hin dt" type="number" min="2000" max="2100" step="1" style={{ width: 96 }} value={holYear}
            onChange={e => { const y = parseInt(e.target.value, 10); if (y >= 2000 && y <= 2100) setHolYear(y) }} /></label>
      </div>
      <div className="holstable">
        <table>
          <thead><tr><th className="htd-date">Date</th><th>Holiday</th><th></th></tr></thead>
          <tbody>
            {list.map((h, i) => (
              <tr key={i}>
                <td className="htd-date"><input className="hin dt" type="date" value={h.date || ''} onChange={e => onEdit(i, 'date', e.target.value)} /></td>
                <td><input className="hin" type="text" placeholder="Holiday name" value={h.name || ''} onChange={e => onEdit(i, 'name', e.target.value)} /></td>
                <td className="hx"><button className="xbtn" title="Remove" onClick={() => onDel(i)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="hfoot">
        <button type="button" className="xbtn" onClick={onAdd}>＋ Add holiday</button>
        <button type="button" className="xbtn" onClick={onResetYear}>↺ Reset year to computed</button>
      </div>
    </details>
  )
}
