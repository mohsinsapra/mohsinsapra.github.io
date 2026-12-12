// Floating thumbnail of the first uploaded slip; tapping opens the gallery viewer.
export default function SlipAside({ photos, openGallery }) {
  if (!photos.length) return <aside className="slip empty" />
  return (
    <aside className="slip">
      <button className="slip__fab" aria-label="View slips" title="View slips"
        style={{ backgroundImage: `url('${photos[0].dataUrl}')` }} onClick={() => openGallery(photos[0].id)} />
      {photos.length > 1 && <span className="slip__count">{photos.length}</span>}
    </aside>
  )
}
