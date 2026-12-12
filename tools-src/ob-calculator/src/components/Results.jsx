import { classifyIntervals, splitInterval, mergeSameBand } from '../calc.js'
import ObCard from './results/ObCard.jsx'
import SummaryCards from './results/SummaryCards.jsx'
import Timeline from './results/Timeline.jsx'

export default function Results({ TL, UNC, tlSetBand, tlSetTime, tlDel, tlAdd, tlIns, fixOverlaps, exportCSV }) {
  const rates = TL.rates
  const per = TL.list.map(r => splitInterval(r[0], r[1], TL.holidays, r[2]))        // per-row breakdown for badges
  const { rows, totals } = classifyIntervals(TL.list, TL.holidays)                  // merged totals — overlapping minutes counted once
  const merged = mergeSameBand(rows)
  const gm = Math.max(totals.OB1, totals.OB2, 1)

  const bandData = band => { const rs = merged.filter(r => r[2] === band); const mins = rs.reduce((a, r) => a + r[3], 0); return { rows: rs, mins } }
  const b1 = bandData('OB1'), b2 = bandData('OB2')
  const ob1amt = b1.mins / 60 * rates.ob1, ob2amt = b2.mins / 60 * rates.ob2, total = ob1amt + ob2amt

  return (
    <div id="out">
      <div className="step" style={{ margin: '6px 2px 14px' }}><span className="num">4</span> Result</div>
      <div className="obwrap">
        <ObCard band="OB1" rate={rates.ob1} rows={b1.rows} mins={b1.mins} amt={ob1amt} gm={gm} />
        <ObCard band="OB2" rate={rates.ob2} rows={b2.rows} mins={b2.mins} amt={ob2amt} gm={gm} />
      </div>
      <SummaryCards totals={totals} ob1amt={ob1amt} ob2amt={ob2amt} total={total} />
      <Timeline TL={TL} UNC={UNC} per={per} totals={totals} total={total}
        tlSetBand={tlSetBand} tlSetTime={tlSetTime} tlDel={tlDel} tlAdd={tlAdd} tlIns={tlIns} fixOverlaps={fixOverlaps} exportCSV={exportCSV} />
    </div>
  )
}
