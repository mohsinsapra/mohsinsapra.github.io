import { fmt } from '../../calc.js'
import { SEK } from '../../lib/format.js'

export default function SummaryCards({ totals, ob1amt, ob2amt, total }) {
  return (
    <div className="summary">
      <div className="scard"><div className="k">OB1 hours</div><div className="v mono">{fmt(totals.OB1)}</div><div className="s">{SEK.format(ob1amt)}</div></div>
      <div className="scard"><div className="k">OB2 hours</div><div className="v mono">{fmt(totals.OB2)}</div><div className="s">{SEK.format(ob2amt)}</div></div>
      <div className="scard"><div className="k">Normal (no OB)</div><div className="v mono">{fmt(totals.NORMAL)}</div><div className="s">unpaid premium</div></div>
      <div className="scard total"><div className="k">Total OB pay</div><div className="v mono">{SEK.format(total)}</div><div className="s">OB1 + OB2</div></div>
    </div>
  )
}
