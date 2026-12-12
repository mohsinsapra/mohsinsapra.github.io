import VerifyBlock from './VerifyBlock.jsx'

export default function VerifyCard({ doneSlips, sortByDate, calculate, copyJson, block, undo, redo, canUndo, canRedo }) {
  return (
    <div className="card" id="editCard">
      <div className="step"><span className="num">3</span> Verify &amp; fix</div>
      <label>One block per photo — correct any misread digit, drop unwanted days, or untick to exclude a slip from the total. Drag <span style={{ opacity: .7 }}>⠿</span> to reorder rows. <span className="hint">Undo / redo with ⌘/Ctrl+Z.</span></label>
      <div className="vtoolbar">
        <button className="ghost vt-sort" title="Undo (⌘/Ctrl+Z)" onClick={undo} disabled={!canUndo}>↶ Undo</button>
        <button className="ghost vt-sort" title="Redo (⌘/Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>↷ Redo</button>
        <button className="ghost vt-sort" title="Sort the blocks and their rows by date" onClick={sortByDate}>↕ Sort by date</button>
      </div>
      <div id="verify">
        {doneSlips.map(s => <VerifyBlock key={s.id} s={s} {...block} />)}
      </div>
      <div className="btnrow"><button onClick={calculate}>Calculate OB</button><button className="ghost" onClick={copyJson}>Copy combined JSON</button></div>
    </div>
  )
}
