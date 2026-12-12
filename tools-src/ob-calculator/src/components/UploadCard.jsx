import { useRef, useState } from 'react'
import GalleryTile from './GalleryTile.jsx'

export default function UploadCard({
  gallery, addFiles, openGallery, removeSlip, readOne, stopOne,
  canParse, canReread, readAll, rereadAll, manualEntry, pasteJson, status, err,
}) {
  const fileInput = useRef(null)
  const [over, setOver] = useState(false)
  return (
    <div className="card">
      <div className="step"><span className="num">2</span> Upload slips</div>
      <div className={'drop' + (over ? ' over' : '')} onClick={() => fileInput.current?.click()}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files) }}>
        <span className="ic">📷</span>Click or drop Vilotidsrapport photos <span className="hint">· add as many as you like</span>
      </div>
      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
      <div className="gal">
        {gallery.map(s => <GalleryTile key={s.id} slip={s} openGallery={openGallery} removeSlip={removeSlip} readOne={readOne} stopOne={stopOne} />)}
      </div>
      <div className="btnrow">
        <button disabled={!canParse} onClick={() => readAll(false)}>Read photos</button>
        {canReread && <button className="ghost" onClick={rereadAll}>↻ Re-read all</button>}
        <button className="ghost" onClick={manualEntry}>✎ Enter manually</button>
        <button className="ghost" onClick={pasteJson}>⎘ Paste JSON</button>
        <span className="hint">{status.includes('reading') ? <><span className="spin" /> {status}</> : status}</span>
      </div>
      {err && <div className="err">{err}</div>}
    </div>
  )
}
