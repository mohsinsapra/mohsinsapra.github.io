function FStep({ n, label, sub }) {
  return <div className="fstep"><div className="fcirc">{n}</div><div className="flabel">{label}</div><div className="fsub">{sub}</div></div>
}

export default function Flow() {
  return (
    <div className="flow" aria-label="How it works">
      <FStep n="1" label="Snap" sub="Photograph your Vilotidsrapport" />
      <FStep n="2" label="AI reads" sub="Rest times extracted automatically" />
      <FStep n="3" label="Verify" sub="Check & fix any misread digit" />
      <FStep n="4" label="Priced" sub="OB1 / OB2 totals instantly" />
    </div>
  )
}
