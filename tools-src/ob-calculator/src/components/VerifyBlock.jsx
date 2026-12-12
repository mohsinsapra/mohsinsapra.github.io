import { ensureRows, restOverlaps, restOvlMsg } from '../lib/rows.js'
import { uncMap, uncSummaryHtml } from '../lib/uncertainty.js'
import { esc } from '../lib/format.js'

export default function VerifyBlock({ s, onDragStart, rowEdit, rowDel, rowAdd, rowIns, toggleInc, removeSlip, openGallery }) {
  ensureRows(s)
  const manual = s.dataUrl === null
  const m = uncMap(s.cfg)
  const nUnc = (s.cfg && s.cfg.uncertain) ? s.cfg.uncertain.filter(u => typeof u !== 'string').length : 0
  const nDays = new Set(s._rows.map(r => r.date).filter(Boolean)).size
  const ovl = restOverlaps(s._rows)
  const nOvl = ovl.filter(Boolean).length
  const cnt = {}
  return (
    <details className={'vblock' + (s.included ? '' : ' vexcluded')} open data-id={s.id}>
      <summary className="vhead">
        {manual
          ? <div className="vthumb" style={{ display: 'grid', placeItems: 'center', background: 'var(--ob1-soft)', color: 'var(--accent)' }}>✎</div>
          : <img className="vthumb" src={s.dataUrl} alt="" onClick={e => { e.preventDefault(); openGallery(s.id) }} />}
        <div><div className="vname">{s.name}</div>
          <div className="vsub">{nDays} day{nDays === 1 ? '' : 's'}{nUnc ? <> · <span style={{ color: 'var(--ob2)' }}>⚠ {nUnc} to check</span></> : null}
            <span className="ovlcount">{nOvl ? <> · <span style={{ color: 'var(--bad)' }}>⧉ {nOvl} overlapping</span></> : null}</span></div></div>
        <span className="vchev">▾</span>
      </summary>
      <div className="vbody">
        <div className="vrow">
          <label className="vinc"><input type="checkbox" checked={s.included} onChange={e => toggleInc(s, e.target.checked)} /> include in total</label>
          {manual && <button className="xbtn" onClick={e => { e.preventDefault(); removeSlip(s.id) }}>✕ remove</button>}
        </div>
        {nUnc ? <div className="warn" style={{ margin: '0 0 8px' }} dangerouslySetInnerHTML={{ __html: uncSummaryHtml(s.cfg.uncertain) }} /> : null}
        {s._note ? <div className="warn" style={{ margin: '0 0 8px', color: 'var(--ok)' }}>{s._note}</div> : null}
        <div className="warn ovlnote" style={{ margin: '0 0 8px', color: 'var(--bad)', display: nOvl ? '' : 'none' }}>{restOvlMsg(nOvl)}</div>
        <div className="vtscroll">
          <table className="vt">
            <thead><tr><th></th><th>Date</th><th>Rest from</th><th>Rest to</th><th></th><th></th></tr></thead>
            <tbody>
              {s._rows.map((r, i) => {
                const ri = cnt[r.date] = (cnt[r.date] == null ? 0 : cnt[r.date] + 1)
                const uD = m[(r.date || '') + '|date'], uF = m[(r.date || '') + '|' + ri + '|from'], uT = m[(r.date || '') + '|' + ri + '|to']
                return (
                  <tr key={r._id ?? i} className={ovl[i] ? 'ovl' : ''} data-id={s.id} data-row={i}>
                    <td className="dh"><span className="drag" title="Drag to reorder" onPointerDown={e => onDragStart(e, s.id, i)}>⠿</span></td>
                    <td className="dd"><input type="date" className={'vt-in dt' + (uD ? ' unc' : '')} title={uD ? '⚠ ' + esc(uD) : undefined} value={r.date} onChange={e => rowEdit(s, i, 'date', e.target.value)} /></td>
                    <td className="tt"><input type="text" inputMode="numeric" maxLength={5} placeholder="HH:MM" className={'vt-in' + (uF ? ' unc' : '')} title={uF ? '⚠ ' + esc(uF) : undefined} value={r.from} onChange={e => rowEdit(s, i, 'from', e.target.value)} /></td>
                    <td className="tt"><input type="text" inputMode="numeric" maxLength={5} placeholder="HH:MM" className={'vt-in' + (uT ? ' unc' : '')} title={uT ? '⚠ ' + esc(uT) : undefined} value={r.to} onChange={e => rowEdit(s, i, 'to', e.target.value)} /></td>
                    <td className="vfl"><span className="oflag" title="Overlaps another rest period in this slip">⧉</span></td>
                    <td className="xx"><button className="xbtn vt-ins" title="Add a rest below" onClick={() => rowIns(s, i)}>＋</button><button className="xbtn vt-del" title="Remove rest" onClick={() => rowDel(s, i)}>✕</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button className="xbtn vt-add" onClick={() => rowAdd(s)}>＋ Add rest</button>
      </div>
    </details>
  )
}
