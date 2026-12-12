import { fmt } from '../../calc.js'
import { SEK, dl, bandCls } from '../../lib/format.js'

export default function ObCard({ band, rate, rows, mins, amt, gm }) {
  const cls = bandCls(band)
  return (
    <div className={'obcard ' + cls}>
      <div className="obhead"><div className="l"><span className={'pill ' + cls}>{band}</span><span className="rate">{rate} SEK/h · {fmt(mins)} h</span></div>
        <span className="obamt mono">{SEK.format(amt)}</span></div>
      <table><thead><tr><th>From → To</th><th style={{ textAlign: 'right' }}>Worked</th></tr></thead>
        <tbody>{rows.map(([a, b, , m], i) => <tr className="rowin" style={{ animationDelay: (0.03 * i) + 's' }} key={i}><td>{dl(a)} → {dl(b)}</td><td className="t mono">{fmt(m)}</td></tr>)}</tbody></table>
      <div style={{ padding: '0 18px 16px' }}><div className="bar"><i style={{ width: (gm ? Math.round(mins / gm * 100) : 0) + '%' }} /></div></div>
    </div>
  )
}
