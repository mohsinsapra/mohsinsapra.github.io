import { SAMPLE_IMG } from '../lib/constants.js'
import { openImage } from '../lib/viewer.js'

export default function SampleCard({ onLoad }) {
  const enlarge = () => openImage(SAMPLE_IMG)
  return (
    <div className="card">
      <div className="step"><span className="num">✦</span> See a sample</div>
      <p className="hint" style={{ margin: '-4px 0 14px' }}>This is a real Vilotidsrapport. The blue handwriting are your <b>rest periods</b>; the <b>work</b> we price is the gaps between them. Load it to watch OB1 / OB2 get calculated.</p>
      <div className="samplegrid">
        <div>
          <div className="sampleimg" role="button" tabIndex={0} aria-label="Enlarge sample slip"
            onClick={enlarge} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enlarge() } }}>
            <img src={SAMPLE_IMG} alt="Sample Swedish taxi Vilotidsrapport rest-time slip" loading="lazy" /></div>
          <div className="samplecap">tap to enlarge</div>
        </div>
        <div className="sampletable">
          <table>
            <thead><tr><th>Date</th><th>Rest periods (from → to)</th></tr></thead>
            <tbody>
              <tr><td className="mono">2026-04-30</td><td className="mono">00:00 → 15:21</td></tr>
              <tr><td className="mono">2026-05-01<span className="holtag">HOLIDAY</span></td><td className="mono">04:15 → 16:15</td></tr>
              <tr><td className="mono">2026-05-02</td><td className="mono">02:40 → 15:13<br />17:43 → 19:43</td></tr>
              <tr><td className="mono">2026-05-03</td><td className="mono">03:11 → 24:00</td></tr>
            </tbody>
          </table>
          <button onClick={onLoad}>▶ Load this sample &amp; calculate</button>
        </div>
      </div>
    </div>
  )
}
