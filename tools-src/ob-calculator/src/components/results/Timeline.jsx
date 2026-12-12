import { useRef, useState } from 'react'
import { fmt } from '../../calc.js'
import { SEK, toLocal, bandCls, pad } from '../../lib/format.js'
import { uncReason } from '../../lib/uncertainty.js'

// distinct, theme-friendly hues for separate overlap clusters (cycled if there are more groups)
const OVL_PALETTE = ['#e0577a', '#5a51fe', '#0c9b67', '#c98a00', '#8751fe', '#1f9bcf', '#d4495f', '#5b8f00']
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})` }

export default function Timeline({ TL, UNC, per, totals, total, tlSetBand, tlSetTime, tlDel, tlAdd, tlIns, fixOverlaps, exportCSV }) {
  // a period overlaps if it shares any minute with another (those minutes are de-duplicated before pricing).
  // ovlWith[i] = indices of every other period that period i overlaps.
  const ovlWith = TL.list.map((r, i) => TL.list.reduce((acc, o, j) => {
    if (j !== i && Math.max(+r[0], +o[0]) < Math.min(+r[1], +o[1])) acc.push(j)
    return acc
  }, []))
  const ovl = ovlWith.map(a => a.length > 0)

  // connected components of the overlap graph -> a stable colour per cluster (so separate clusters look distinct)
  const group = new Array(TL.list.length).fill(-1)
  let gN = 0
  for (let i = 0; i < TL.list.length; i++) {
    if (!ovl[i] || group[i] >= 0) continue
    const stack = [i]; group[i] = gN
    while (stack.length) { const k = stack.pop(); for (const j of ovlWith[k]) if (group[j] < 0) { group[j] = gN; stack.push(j) } }
    gN++
  }
  const colOf = i => OVL_PALETTE[group[i] % OVL_PALETTE.length]

  let uncCount = 0, ovlCount = 0
  TL.list.forEach((r, i) => { if (uncReason(UNC, r[0])) uncCount++; if (uncReason(UNC, r[1])) uncCount++; if (ovl[i]) ovlCount++ })

  // hover-driven bracket: measure the vertical centre of the hovered row + its overlap partners, relative to the
  // table wrapper, then draw a colour-matched bracket connecting them and glow those rows.
  const wrapRef = useRef(null)
  const focusRow = useRef(-1)
  const [act, setAct] = useState(null)
  const showWires = i => {
    const wrap = wrapRef.current
    if (!ovl[i] || !wrap) return
    const wy = wrap.getBoundingClientRect().top
    const pts = [i, ...ovlWith[i]].map(idx => {
      const el = document.getElementById('tlrow' + idx)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { idx, y: (r.top + r.bottom) / 2 - wy }
    }).filter(Boolean)
    if (pts.length < 2) return
    // a rounded bracket spans top..bottom of the overlap set, with an arm to EVERY connected row
    // (the ends are the bracket's corners; the middle rows get straight arms branching off the spine)
    const ys = pts.map(p => p.y)
    const top = Math.min(...ys), bot = Math.max(...ys)
    setAct({ members: new Set(pts.map(p => p.idx)), top, bot, mids: ys.filter(y => y !== top && y !== bot), color: colOf(i), hi: hexA(colOf(i), 0.14) })
  }
  const hideWires = () => { focusRow.current = -1; setAct(null) }

  return (
    <div className="tlcard">
      <div className="obhead"><div className="l"><b>Work timeline</b> <span className="rate">· editable · {TL.list.length} periods
        {uncCount ? <> · <span style={{ color: 'var(--ob2)' }}>⚠ {uncCount} to verify</span></> : null}
        {ovlCount ? <> · <span style={{ color: 'var(--bad)' }}>⧉ {ovlCount} overlapping</span></> : null}</span></div>
        <div style={{ display: 'flex', gap: 8 }}>
          {ovlCount ? <button className="xbtn fixovl" style={{ padding: '7px 12px' }} title={`Merge the ${ovlCount} overlapping periods into clean, non-overlapping ones. Manual band overrides are kept as-is.`} onClick={fixOverlaps}>⧉ Fix overlaps</button> : null}
          <button className="xbtn" style={{ padding: '7px 12px' }} onClick={exportCSV}>⤓ CSV</button>
          <button className="xbtn" style={{ padding: '7px 12px' }} onClick={tlAdd}>＋ Add period</button></div></div>
      <div className="tlscroll">
        <div className="tlwrap" ref={wrapRef} style={act ? { '--gchi': act.hi } : undefined}>
          <svg className="tlwires" width="38" aria-hidden="true">
            {act ? (() => { const r = Math.min(7, (act.bot - act.top) / 2) // rounded-corner radius
              return <g stroke={act.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d={`M34,${act.top} H25 Q18,${act.top} 18,${act.top + r} V${act.bot - r} Q18,${act.bot} 25,${act.bot} H34`} />
                {act.mids.map((y, k) => <line key={k} x1="18" y1={y} x2="34" y2={y} />)}
              </g>
            })() : null}
          </svg>
          <table className="tl">
            <thead><tr><th className="owh"></th><th>From</th><th>To</th><th>Band</th><th>Breakdown</th><th className="t">Hours</th><th></th></tr></thead>
            <tbody>
              {TL.list.map((r, i) => {
                const a = r[0], b = r[1], ov = r[2] || 'AUTO'
                const t = per[i], dur = Math.round((b - a) / 60000), bad = !(dur > 0)
                const ua = uncReason(UNC, a), ub = uncReason(UNC, b), isOvl = ovl[i]
                // each endpoint is a Date; edit date and time separately, then recombine into the datetime-local
                // string tlSetTime expects. The unedited half is read back from the committed Date (a / b).
                const setDate = (k, base, v) => tlSetTime(i, k, `${v}T${toLocal(base).slice(11, 16)}`)
                const setTime = (k, base, v) => { const m = /^(\d{1,2}):?(\d{2})$/.exec(v.trim()); if (m) tlSetTime(i, k, `${toLocal(base).slice(0, 10)}T${pad(+m[1])}:${pad(+m[2])}`) }
                const badges = ['OB2', 'OB1', 'NORMAL'].filter(k => t[k] > 0).map(k => <span key={k} className={'pill sm ' + bandCls(k)}>{k === 'NORMAL' ? 'Norm' : k} {fmt(t[k])}</span>)
                const hi = act && act.members.has(i)
                return (
                  <tr key={i} id={'tlrow' + i} className={(bad ? 'bad' : '') + ((ua || ub) ? ' warnrow' : '') + (isOvl ? ' overlap' : '') + (hi ? ' ovlhi' : '')}
                    onMouseEnter={isOvl ? () => showWires(i) : undefined}
                    onMouseLeave={isOvl ? () => { if (focusRow.current !== i) (focusRow.current >= 0 ? showWires(focusRow.current) : hideWires()) } : undefined}
                    onFocus={isOvl ? () => { focusRow.current = i; showWires(i) } : undefined}
                    onBlur={isOvl ? e => { if (!e.currentTarget.contains(e.relatedTarget)) hideWires() } : undefined}>
                    <td className="owire" title={isOvl ? `Overlaps ${ovlWith[i].length} other period${ovlWith[i].length > 1 ? 's' : ''} — hover or focus to see which. Shared minutes are counted once.` : undefined} />
                    {/* commit on blur (not per-keystroke) so editing isn't interrupted by the auto-split re-render;
                        key tracks the committed value so external recomputes still refresh the field */}
                    <td><div className="dt2">
                      <input className={'tin tdt' + (ua ? ' unc' : '')} key={'ad' + toLocal(a)} title={ua ? '⚠ ' + ua : undefined} type="date" defaultValue={toLocal(a).slice(0, 10)} onBlur={e => setDate(0, a, e.target.value)} />
                      <input className={'tin ttm' + (ua ? ' unc' : '')} key={'at' + toLocal(a)} type="text" inputMode="numeric" maxLength={5} placeholder="HH:MM" defaultValue={toLocal(a).slice(11, 16)} onBlur={e => setTime(0, a, e.target.value)} />
                    </div></td>
                    <td><div className="dt2">
                      <input className={'tin tdt' + (ub ? ' unc' : '')} key={'bd' + toLocal(b)} title={ub ? '⚠ ' + ub : undefined} type="date" defaultValue={toLocal(b).slice(0, 10)} onBlur={e => setDate(1, b, e.target.value)} />
                      <input className={'tin ttm' + (ub ? ' unc' : '')} key={'bt' + toLocal(b)} type="text" inputMode="numeric" maxLength={5} placeholder="HH:MM" defaultValue={toLocal(b).slice(11, 16)} onBlur={e => setTime(1, b, e.target.value)} />
                    </div></td>
                    <td><select className={'bandsel ' + (r[2] ? 'ov' : '')} value={ov} onChange={e => tlSetBand(i, e.target.value)} title="Auto = classify by time/day · or force a band">
                      {[['AUTO', 'Auto'], ['OB1', 'OB1'], ['OB2', 'OB2'], ['NORMAL', 'Normal']].map(([v, lab]) => <option key={v} value={v}>{lab}</option>)}
                    </select></td>
                    <td>
                      {(ua || ub) ? <span className="uflag" title={'⚠ ' + (ua || ub)}>⚠</span> : null}
                      {badges.length ? badges : <span className="hint">—</span>}
                    </td>
                    <td className="t mono">{bad ? <span style={{ color: '#ff9fb0' }}>0:00</span> : fmt(dur)}</td>
                    <td className="acts"><button className="xbtn" title="Add a period below" onClick={() => tlIns(i)}>＋</button><button className="xbtn" title="Remove period" onClick={() => tlDel(i)}>✕</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="tlfoot"><div className="tots">
        <span>OB1 <b className="mono">{fmt(totals.OB1)}</b></span>
        <span>OB2 <b className="mono">{fmt(totals.OB2)}</b></span>
        <span>Normal <b className="mono">{fmt(totals.NORMAL)}</b></span>
        <span className="tottot">Total <b className="mono">{fmt(totals.OB1 + totals.OB2 + totals.NORMAL)}</b></span></div>
        <div className="obamt mono">{SEK.format(total)}</div></div>
    </div>
  )
}
