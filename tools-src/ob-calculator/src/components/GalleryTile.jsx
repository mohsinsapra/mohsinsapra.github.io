const BADGE = { pending: 'pending', reading: '⏳ reading', done: '✓ read', error: '⚠ failed' }

export default function GalleryTile({ slip: s, openGallery, removeSlip, readOne, stopOne }) {
  return (
    <div className={'gtile ' + s.status} title={s.status === 'error' ? s.err : undefined}>
      <img src={s.dataUrl} alt={s.name} onClick={() => openGallery(s.id)} />
      <span className={'gbadge ' + s.status}>{BADGE[s.status]}</span>
      <button className="gx" title="Remove" onClick={() => removeSlip(s.id)}>✕</button>
      {s.status === 'error' && <button className="gretry" onClick={() => readOne(s.id)}>↻ retry</button>}
      {s.status === 'pending' && <button className="gread" title="Read just this photo" onClick={() => readOne(s.id)}>▶ read</button>}
      {s.status === 'reading' && <button className="gstop" title="Stop reading" onClick={() => stopOne(s.id)}>■ stop</button>}
      {s.status === 'done' && <button className="greread" title="Re-read this photo" onClick={() => readOne(s.id)}>↻</button>}
    </div>
  )
}
