import { PROVIDERS, VIS } from '../lib/providers.js'

export default function ConnectCard({ provider, onProvider, apiKey, onKey, base, onBase, model, onModel, models, mstatus }) {
  const p = PROVIDERS[provider]
  return (
    <div className="card">
      <div className="step"><span className="num">1</span> Connect an AI <span className="hint" style={{ textTransform: 'none', letterSpacing: 0 }}>· only needed for photos</span></div>
      <p className="hint" style={{ margin: '-4px 0 14px' }}>No key? Skip this step and press <b>Enter manually</b> below. With a key, your photos go straight from this browser to the provider you pick, never to mohsin.se. Cover your name and number before you take the photo.</p>
      <div className="row">
        <div className="field" style={{ flex: '0 0 170px' }}><label>Provider</label>
          <select value={provider} onChange={e => onProvider(e.target.value)}>
            {Object.entries(PROVIDERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select></div>
        <div className="field"><label>{p.label} API key <span className="hint">· stored only in this browser · get one at <a href={`https://${p.keyUrl}`} target="_blank" rel="noopener">{p.keyUrl}</a></span></label>
          <input type="password" placeholder={p.ph} autoComplete="off" value={apiKey} onChange={e => onKey(e.target.value)} /></div>
        <div className="field" style={{ flex: '0 0 260px' }}><label>Model <span className="hint">{mstatus}</span></label>
          <select value={model} onChange={e => onModel(e.target.value)}>
            {models.length === 0 && <option value="">add key to load models…</option>}
            {models.map(id => <option key={id} value={id}>{id}{VIS(id) ? ' · 👁 vision' : ''}</option>)}
          </select></div>
      </div>
      <details style={{ marginTop: 12 }}>
        <summary className="hint" style={{ cursor: 'pointer' }}>Advanced · proxy / base URL override (only if CORS-blocked)</summary>
        <input style={{ marginTop: 8 }} placeholder={'leave blank to use ' + p.base} value={base} onChange={e => onBase(e.target.value)} />
      </details>
    </div>
  )
}
