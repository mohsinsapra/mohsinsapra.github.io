import { DEF_SETTINGS } from '../lib/constants.js'
import HolidaysPanel from './HolidaysPanel.jsx'

// "How OB is calculated" + the global rates/boundary-time settings + the holidays panel.
export default function RulesPanel({ settings, persistSettings, savedTag, holidays }) {
  const s = settings
  return (
    <details className="rules">
      <summary>How OB is calculated — rates &amp; rules <span className="chev">▾</span></summary>
      <p className="how"><b>Work = the gaps between your rest periods</b> on the Vilotidsrapport. Each work slice is split at the <span className="t-day">{s.dayStart}</span> / <span className="t-eve">{s.eveStart}</span> boundaries (and midnight), then priced by the time of day and the weekday:</p>
      <table>
        <thead><tr><th>Band</th><th>When it applies</th><th className="r">Rate</th></tr></thead>
        <tbody>
          <tr>
            <td><span className="pill sm o2">OB2</span></td>
            <td>Fri <span className="t-eve">{s.eveStart}</span> → Sat <span className="t-day">{s.dayStart}</span> · Sat <span className="t-eve">{s.eveStart}</span> → Sun <span className="t-day">{s.dayStart}</span> · Sun <span className="t-eve">{s.eveStart}</span> → Mon <span className="t-day">{s.dayStart}</span> · public holidays &amp; the day before a public holiday, <span className="t-eve">{s.eveStart}</span> → <span className="t-day">{s.dayStart}</span></td>
            <td className="r"><input className="rin" type="number" step="0.01" min="0" value={s.ob2} onChange={e => persistSettings({ ...s, ob2: +e.target.value || 0 })} /> kr/h</td>
          </tr>
          <tr>
            <td><span className="pill sm o1">OB1</span></td>
            <td>Weekday nights (Mon–Thu) <span className="t-eve">{s.eveStart}</span> → <span className="t-day">{s.dayStart}</span> · Saturdays &amp; Sundays <span className="t-day">{s.dayStart}</span> → <span className="t-eve">{s.eveStart}</span> · public holidays <span className="t-day">{s.dayStart}</span> → <span className="t-eve">{s.eveStart}</span></td>
            <td className="r"><input className="rin" type="number" step="0.01" min="0" value={s.ob1} onChange={e => persistSettings({ ...s, ob1: +e.target.value || 0 })} /> kr/h</td>
          </tr>
          <tr>
            <td><span className="pill sm o0">Normal</span></td>
            <td>Mon–Fri daytime <span className="t-day">{s.dayStart}</span> → <span className="t-eve">{s.eveStart}</span> (not a holiday) — no OB premium</td>
            <td className="r">—</td>
          </tr>
        </tbody>
      </table>
      <p className="how">A night belongs to its <b>evening date</b>: a 00:00–<span className="t-day">{s.dayStart}</span> slice is owned by the previous evening, so a Friday-night shift stays OB2 even past midnight.</p>
      <div className="settings">
        <div className="srow">
          <div className="sfield"><label>Daytime starts <span className="hint">· the “06:00” boundary</span></label><input type="time" step="60" value={s.dayStart} onChange={e => e.target.value && persistSettings({ ...s, dayStart: e.target.value })} /></div>
          <div className="sfield"><label>Evening / OB starts <span className="hint">· the “19:00” boundary</span></label><input type="time" step="60" value={s.eveStart} onChange={e => e.target.value && persistSettings({ ...s, eveStart: e.target.value })} /></div>
        </div>
        <div className="srow" style={{ alignItems: 'center' }}>
          <button type="button" className="xbtn" onClick={() => persistSettings({ ...s, dayStart: DEF_SETTINGS.dayStart, eveStart: DEF_SETTINGS.eveStart })}>↺ Reset times</button>
          <button type="button" className="xbtn" onClick={() => persistSettings({ ...s, ob1: DEF_SETTINGS.ob1, ob2: DEF_SETTINGS.ob2 })}>↺ Reset rates</button>
          <button type="button" className="xbtn" onClick={() => persistSettings({ ...DEF_SETTINGS })}>↺ Reset all</button>
          <span className="savedtag">{savedTag}</span>
        </div>
        <p className="how" style={{ margin: 0 }}>These two boundary times and the rates above apply to <b>every</b> photo; the weekday &amp; holiday rules are unchanged. Override any single period's band in the result table.</p>
        <HolidaysPanel settings={s} {...holidays} />
      </div>
    </details>
  )
}
