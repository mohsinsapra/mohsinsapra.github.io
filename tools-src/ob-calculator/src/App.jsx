import { useEffect, useReducer, useRef, useState } from 'react'
import { compute, classifyIntervals, mergeSameBand, splitInterval, fmt } from './calc.js'
import { swedishHolidays, loadHolStore, saveHolStore, holsFor, nextDay } from './lib/holidays.js'
import { PROVIDERS, PROMPT, lsKey, lsBase, lsModel, apiUrl, fetchModels } from './lib/providers.js'
import { workToEntries } from './lib/convert.js'
import { openViewer, closeViewer } from './lib/viewer.js'
import { ensureRows, syncCfgFromRows, sortRows, slipMinDate, makeRow } from './lib/rows.js'
import { buildUnc } from './lib/uncertainty.js'
import { hmToMin, sleep, cmp, pad, isoLocal } from './lib/format.js'
import { DEF_SETTINGS, SAMPLE_ENTRIES, SAMPLE_IMG } from './lib/constants.js'

import Flow from './components/Flow.jsx'
import RulesPanel from './components/RulesPanel.jsx'
import SampleCard from './components/SampleCard.jsx'
import ConnectCard from './components/ConnectCard.jsx'
import UploadCard from './components/UploadCard.jsx'
import VerifyCard from './components/VerifyCard.jsx'
import Results from './components/Results.jsx'
import SlipAside from './components/SlipAside.jsx'

export default function App() {
  const [, bump] = useReducer(x => x + 1, 0)

  // heavily-mutated collections live in refs (mirrors the original imperative model)
  const slips = useRef([])
  const seq = useRef(0)
  const TL = useRef({ list: [], holidays: new Set(), rates: { ob1: 31.58, ob2: 52.79 } })
  const uncRaw = useRef([])
  const UNC = useRef({ times: {}, dates: {} })
  const holStore = useRef(loadHolStore())
  const vdrag = useRef(null)
  const controllers = useRef(new Map())
  const hist = useRef({ undo: [], redo: [], lastTag: null })   // edit history (verify rows + timeline)
  const undoRef = useRef(), redoRef = useRef()
  const savedT = useRef()
  const modelsT = useRef()

  const [settings, setSettings] = useState(() => Object.assign({}, DEF_SETTINGS, JSON.parse(localStorage.getItem('ob_settings') || '{}')))
  const [savedTag, setSavedTag] = useState('')
  const [holYear, setHolYear] = useState(new Date().getFullYear())

  const [provider, setProvider] = useState(() => PROVIDERS[localStorage.getItem('ob_provider')] ? localStorage.getItem('ob_provider') : 'google')
  const [apiKey, setApiKey] = useState('')
  const [base, setBase] = useState('')
  const [model, setModel] = useState('')
  const [models, setModels] = useState([])
  const [mstatus, setMstatus] = useState('')

  const [showEdit, setShowEdit] = useState(false)
  const [showOut, setShowOut] = useState(false)
  const [status, setStatus] = useState('')
  const [err, setErr] = useState('')

  // ---- undo / redo (snapshots of the editable slips + timeline) ----
  function snapshot() {
    return {
      slips: slips.current.map(s => ({
        ...s,                                                  // dataUrl/name string shared by ref (no base64 copy)
        cfg: s.cfg ? JSON.parse(JSON.stringify(s.cfg)) : null,
        _rows: s._rows ? JSON.parse(JSON.stringify(s._rows)) : undefined,
        _work: s._work ? s._work.slice() : undefined,
      })),
      seq: seq.current,
      tl: { list: TL.current.list.map(r => (r[2] ? [+r[0], +r[1], r[2]] : [+r[0], +r[1]])), holidays: [...TL.current.holidays], rates: { ...TL.current.rates } },
      uncRaw: JSON.parse(JSON.stringify(uncRaw.current)),
      showEdit, showOut,
    }
  }
  function restore(snap) {
    slips.current = snap.slips.map(s => ({ ...s, _work: s._work ? s._work.slice() : undefined }))
    seq.current = snap.seq
    TL.current.list = snap.tl.list.map(r => (r[2] ? [new Date(r[0]), new Date(r[1]), r[2]] : [new Date(r[0]), new Date(r[1])]))
    TL.current.holidays = new Set(snap.tl.holidays); TL.current.rates = snap.tl.rates
    uncRaw.current = snap.uncRaw; UNC.current = buildUnc(uncRaw.current)
    setShowEdit(snap.showEdit); setShowOut(snap.showOut); bump()
  }
  // capture the PRE-change state. Consecutive calls with the same tag coalesce (e.g. typing in one cell = one undo step).
  function beginChange(tag) {
    const h = hist.current
    if (!tag || tag !== h.lastTag) { h.undo.push(snapshot()); if (h.undo.length > 200) h.undo.shift(); h.redo = [] }
    h.lastTag = tag || null
  }
  function undo() { const h = hist.current; if (!h.undo.length) return; h.redo.push(snapshot()); restore(h.undo.pop()); h.lastTag = null }
  function redo() { const h = hist.current; if (!h.redo.length) return; h.undo.push(snapshot()); restore(h.redo.pop()); h.lastTag = null }
  undoRef.current = undo; redoRef.current = redo
  useEffect(() => {
    const onKeyDown = e => {
      const z = e.key === 'z' || e.key === 'Z', y = e.key === 'y' || e.key === 'Y'
      if (!(e.metaKey || e.ctrlKey) || (!z && !y)) return
      e.preventDefault()
      if (y || (z && e.shiftKey)) redoRef.current(); else undoRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // ---- settings persistence ----
  function persistSettings(next) {
    setSettings(next)
    localStorage.setItem('ob_settings', JSON.stringify(next))
    setSavedTag('✓ saved'); clearTimeout(savedT.current); savedT.current = setTimeout(() => setSavedTag(''), 1400)
  }
  const gTimes = () => ({ dayStart: hmToMin(settings.dayStart), eveStart: hmToMin(settings.eveStart) })

  // ---- provider wiring ----
  async function loadModels(p = provider, key = apiKey, b = base) {
    if (key.trim().length < 20) return
    setMstatus('…')
    try {
      const { ids, pick } = await fetchModels({ provider: p, key: key.trim(), base: b })
      setModels(ids)
      if (pick) { setModel(pick); localStorage.setItem(lsModel(p), pick) }
      setMstatus(`· ${ids.length} models`)
    } catch (e) { setMstatus('· could not load (' + e.message + ')') }
  }
  function applyProvider(p) {
    const k = localStorage.getItem(lsKey(p)) || ''
    setApiKey(k); setBase(localStorage.getItem(lsBase(p)) || ''); setModels([]); setModel(''); setMstatus('')
    if (k.length > 20) loadModels(p, k, localStorage.getItem(lsBase(p)) || '')
  }
  useEffect(() => { applyProvider(provider) /* eslint-disable-next-line */ }, [])
  function onKey(v) { setApiKey(v); localStorage.setItem(lsKey(provider), v.trim()); clearTimeout(modelsT.current); modelsT.current = setTimeout(() => loadModels(provider, v, base), 500) }
  function onProvider(p) { setProvider(p); localStorage.setItem('ob_provider', p); applyProvider(p) }
  function onBase(v) { setBase(v); localStorage.setItem(lsBase(provider), v.trim()) }
  function onModel(v) { setModel(v); localStorage.setItem(lsModel(provider), v.split(' · ')[0]) }

  // ---- holidays (per year, computed on demand, overrides saved) ----
  const curHols = () => holStore.current[holYear] || swedishHolidays(holYear)
  const editYear = () => { if (!holStore.current[holYear]) holStore.current[holYear] = swedishHolidays(holYear); return holStore.current[holYear] }
  const holidays = {
    holYear, setHolYear, list: curHols(), isCustom: !!holStore.current[holYear],
    onEdit: (i, k, v) => { editYear()[i][k] = v; saveHolStore(holStore.current); bump() },
    onDel: i => { editYear().splice(i, 1); saveHolStore(holStore.current); bump() },
    onAdd: () => { editYear().push({ date: holYear + '-', name: '' }); saveHolStore(holStore.current); bump() },
    onResetYear: () => { if (holStore.current[holYear] && !confirm(`Reset ${holYear} back to the computed Swedish public holidays?`)) return; delete holStore.current[holYear]; saveHolStore(holStore.current); bump() },
  }

  // ---- uploads / gallery ----
  const photoSlips = () => slips.current.filter(s => s.dataUrl)
  const slipById = id => slips.current.find(s => s.id === id)
  function addFiles(list) {
    ;[...(list || [])].filter(f => f.type && f.type.startsWith('image/')).forEach(f => {
      const r = new FileReader()
      r.onload = () => { slips.current.push({ id: ++seq.current, dataUrl: r.result, name: f.name || 'photo', status: 'pending', cfg: null, err: '', included: true }); bump() }
      r.readAsDataURL(f)
    })
  }
  function removeSlip(id) { beginChange(); stopOne(id); slips.current = slips.current.filter(s => s.id !== id); if (!photoSlips().length) closeViewer(); bump() }
  const openGallery = id => { const arr = photoSlips(); if (arr.length) openViewer(arr.map(s => s.dataUrl), Math.max(0, arr.findIndex(s => s.id === id))) }

  // ---- OCR ----
  const stopOne = id => { const c = controllers.current.get(id); if (c) c.abort() }
  async function readSlip(s) {
    s.status = 'reading'; s.err = ''; bump()
    const ctrl = new AbortController(); controllers.current.set(s.id, ctrl)
    try {
      const res = await fetch(apiUrl(provider, base, '/chat/completions'), {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({ model, temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: s.dataUrl } }] }] }),
      })
      if (!res.ok) throw new Error('API ' + res.status + ': ' + (await res.text()).slice(0, 300))
      const p = JSON.parse((await res.json()).choices[0].message.content)
      const es = p.entries || []
      s.cfg = {
        entries: es, holidays: holsFor(holStore.current, es),
        window_start: es.length ? es[0].date + ' 00:00' : '', window_end: es.length ? nextDay(es[es.length - 1].date) + ' 00:00' : '',
        uncertain: p.uncertain || [], rates: { ob1: 31.58, ob2: 52.79 },
      }
      s._rows = null; s.status = 'done'; bump()
    } finally { controllers.current.delete(s.id) }
  }
  function sortAll() { slips.current.forEach(s => { if (s.status === 'done') sortRows(s) }); slips.current.sort((a, b) => cmp(slipMinDate(a), slipMinDate(b))) }
  async function readAll(force) {
    setErr('')
    const queue = slips.current.filter(s => (force ? !!s.dataUrl : (s.status === 'pending' || s.status === 'error')))
    if (!queue.length) return
    let ok = 0, fail = 0, stopped = 0
    for (let i = 0; i < queue.length; i++) {
      setStatus(`reading ${i + 1} / ${queue.length}…`)
      try { await readSlip(queue[i]); ok++ }
      catch (e) {
        if (e.name === 'AbortError') { queue[i].status = 'pending'; stopped++; bump(); continue }
        queue[i].status = 'error'; queue[i].err = e.message; fail++; bump()
      }
      if (i < queue.length - 1) await sleep(700)
    }
    sortAll(); bump()
    const extra = (fail ? ` · ⚠ ${fail} failed` : '') + (stopped ? ` · ⏹ ${stopped} stopped` : '')
    setStatus((fail || stopped) ? `✓ ${ok} read${extra}` : `✓ ${ok} read — verify below`)
    if (ok) setShowEdit(true)
  }
  async function readOne(id) {
    const s = slipById(id); if (!s || !s.dataUrl) return
    setErr(''); setStatus('reading 1 photo…')
    try { await readSlip(s); sortAll(); setStatus('✓ read'); setShowEdit(true); bump() }
    catch (e) {
      if (e.name === 'AbortError') { s.status = 'pending'; bump(); setStatus('⏹ stopped'); return }
      s.status = 'error'; s.err = e.message; bump(); setStatus('⚠ ' + e.message)
    }
  }
  function rereadAll() {
    if (slips.current.some(s => s.dataUrl && s.status === 'done') &&
      !confirm('Re-read every photo from scratch? This re-runs the AI on each and overwrites any edits you made to their data.')) return
    readAll(true)
  }

  // ---- manual / paste / sample / copy ----
  function addBlock(name, entries, rates, uncertain, note) {
    slips.current.push({
      id: ++seq.current, dataUrl: null, name: name || 'Pasted JSON', status: 'done', included: true, err: '', _note: note || '',
      cfg: { entries: entries || [], holidays: holsFor(holStore.current, entries || []), uncertain: uncertain || [], window_start: '', window_end: '', rates: rates || { ob1: settings.ob1, ob2: settings.ob2 } },
    })
  }
  function manualEntry() {
    beginChange()
    slips.current.push({
      id: ++seq.current, dataUrl: null, name: 'Manual entry', status: 'done', included: true, err: '',
      cfg: { entries: [], window_start: '', window_end: '', holidays: [], uncertain: [], rates: { ob1: settings.ob1, ob2: settings.ob2 } },
    })
    setShowEdit(true); bump()
  }
  function loadSample() {
    beginChange()
    const entries = JSON.parse(JSON.stringify(SAMPLE_ENTRIES))
    slips.current.push({
      id: ++seq.current, dataUrl: SAMPLE_IMG, name: 'Sample slip', status: 'done', included: true, err: '',
      cfg: { entries, holidays: holsFor(holStore.current, entries), window_start: entries[0].date + ' 00:00', window_end: nextDay(entries[entries.length - 1].date) + ' 00:00', uncertain: [], rates: { ob1: settings.ob1, ob2: settings.ob2 } },
    })
    setShowEdit(true); calculate()
  }
  async function readClip() { try { const t = await navigator.clipboard.readText(); return (t && t.trim()) ? t : '' } catch (_) { return '' } }
  async function pasteJson() {
    setErr('')
    let parsed
    try {
      const raw = await readClip()
      if (!raw.trim()) { setErr('Paste error: nothing readable on the clipboard — copy your JSON first, then allow clipboard access and try again.'); return }
      parsed = JSON.parse(raw)
    } catch (e) { setErr('Paste error: clipboard is not valid JSON (' + e.message + ')'); return }
    try {
      const rates = parsed && parsed.rates
      beginChange()
      if (parsed && Array.isArray(parsed.slips) && parsed.slips.length) {
        let n = 0; parsed.slips.forEach(b => { if (b && Array.isArray(b.entries) && b.entries.length) { addBlock(b.name, b.entries, rates); n++ } })
        if (!n) { setErr('Paste error: no rest rows found in the pasted slips.'); return }
        sortAll(); setShowEdit(true); bump()
      } else if (parsed && Array.isArray(parsed.entries) && parsed.entries.length) {
        addBlock(parsed.name, parsed.entries, rates)
        sortAll(); setShowEdit(true); bump()
      } else if (parsed && Array.isArray(parsed.work) && parsed.work.length) {
        const entries = workToEntries(parsed.work)
        if (!entries.length) { setErr('Paste error: no usable work intervals.'); return }
        addBlock('Pasted JSON', entries, rates, parsed.uncertain || [])
        const sl = slips.current[slips.current.length - 1]          // keep the raw (possibly overlapping) work so it survives to the result...
        sl._work = parsed.work.slice(); sl._workPristine = true       // ...until the user edits a rest row, then we recompute from their edits
        sortAll(); setShowEdit(true); bump()
      } else { setErr('Paste error: JSON has no "entries", "slips" or "work" data to load.') }
    } catch (e) { setErr('Paste error: ' + e.message) }
  }
  function copyJson() {
    const blocks = slips.current.filter(s => s.status === 'done' && s.included)
      .map(s => { syncCfgFromRows(s); return { name: s.name || 'slip', entries: s.cfg.entries || [] } })
      .filter(b => b.entries.length)
    const data = blocks.length === 1
      ? { entries: blocks[0].entries, rates: { ob1: settings.ob1, ob2: settings.ob2 } }
      : { slips: blocks, rates: { ob1: settings.ob1, ob2: settings.ob2 } }
    navigator.clipboard.writeText(JSON.stringify(data, null, 2)); setStatus('✓ copied')
  }

  // ---- verify-table editing ----
  function rowEdit(s, i, k, v) {
    beginChange('row:' + s.id + ':' + s._rows[i]._id + ':' + k)   // coalesce consecutive keystrokes in the same cell
    if (k === 'from' || k === 'to') { const d = v.replace(/\D/g, '').slice(0, 4); v = d.length >= 3 ? d.slice(0, 2) + ':' + d.slice(2) : d }
    s._rows[i][k] = v; s._workPristine = false; syncCfgFromRows(s); bump()
  }
  function rowDel(s, i) { beginChange(); s._rows.splice(i, 1); if (!s._rows.length) s._rows.push(makeRow()); s._workPristine = false; syncCfgFromRows(s); bump() }
  function rowAdd(s) { beginChange(); const last = s._rows[s._rows.length - 1]; s._rows.push(makeRow(last ? last.date : '', '', '')); s._workPristine = false; syncCfgFromRows(s); bump() }
  function rowIns(s, i) { beginChange(); const cur = s._rows[i]; s._rows.splice(i + 1, 0, makeRow(cur ? cur.date : '', '', '')); s._workPristine = false; syncCfgFromRows(s); bump() }
  function toggleInc(s, v) { beginChange(); s.included = v; bump() }
  function sortByDate() { beginChange(); sortAll(); bump() }

  // ---- drag-to-reorder rows (pointer events: mouse + touch) ----
  function onDragStart(e, slipId, fromIdx) {
    const tr = e.currentTarget.closest('tr[data-row]'); if (!tr) return
    e.preventDefault()
    if (!slipById(slipId)) return
    const rect = tr.getBoundingClientRect()
    const ins = tr.querySelectorAll('.vt-in'); const val = j => (ins[j] && ins[j].value || '').trim()
    const ghost = document.createElement('div'); ghost.className = 'vt-ghost'
    ghost.style.left = rect.left + 'px'; ghost.style.width = rect.width + 'px'
    ghost.innerHTML = `<span class="gh">⠿</span><span class="gd">${escAttr(val(0) || '—')}</span><span class="gt">${escAttr(val(1) || '··')} → ${escAttr(val(2) || '··')}</span>`
    document.body.appendChild(ghost); document.body.classList.add('vt-dragging'); ghost.style.top = e.clientY + 'px'
    vdrag.current = { id: slipId, from: fromIdx, ghost, line: null, over: null }
    tr.classList.add('dragging')
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch (_) { /* noop */ }
    window.addEventListener('pointermove', onDragMove); window.addEventListener('pointerup', onDragEnd); window.addEventListener('pointercancel', onDragCancel)
  }
  function showLine(tr) {
    const v = vdrag.current; if (!v) return
    if (!v.line) { const l = document.createElement('div'); l.className = 'vt-line'; document.body.appendChild(l); v.line = l }
    const r = tr.getBoundingClientRect(), l = v.line
    l.style.left = r.left + 'px'; l.style.width = r.width + 'px'; l.style.top = r.top + 'px'
    l.style.animation = 'none'; void l.offsetWidth; l.style.animation = ''
  }
  function onDragMove(e) {
    const v = vdrag.current; if (!v) return
    if (v.ghost) v.ghost.style.top = e.clientY + 'px'
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const tr = el && el.closest && el.closest('tr[data-row]')
    const target = (tr && +tr.dataset.id === v.id && +tr.dataset.row !== v.from) ? tr : null
    if (target === v.over) return
    v.over = target
    if (target) showLine(target); else if (v.line) { v.line.remove(); v.line = null }
  }
  function cleanupDrag() {
    const v = vdrag.current
    if (v) { if (v.ghost) v.ghost.remove(); if (v.line) v.line.remove() }
    document.body.classList.remove('vt-dragging')
    document.querySelectorAll('#verify tr.dragging').forEach(x => x.classList.remove('dragging'))
    vdrag.current = null
    window.removeEventListener('pointermove', onDragMove); window.removeEventListener('pointerup', onDragEnd); window.removeEventListener('pointercancel', onDragCancel)
  }
  function onDragEnd(e) {
    const v = vdrag.current; if (!v) return
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const tr = el && el.closest && el.closest('tr[data-row]')
    const s = slipById(v.id)
    if (s && tr && +tr.dataset.id === v.id) {
      const from = v.from, to = +tr.dataset.row
      if (to !== from) { beginChange(); const m = s._rows.splice(from, 1)[0]; s._rows.splice(to, 0, m); s._workPristine = false; syncCfgFromRows(s) }
    }
    cleanupDrag(); bump()
  }
  function onDragCancel() { cleanupDrag(); bump() }

  // ---- calculate (each slip in its OWN window, then concat work intervals) ----
  function calculate() {
    setErr('')
    try {
      const included = []
      slips.current.forEach(s => { if (s.status !== 'done' || !s.included) return; syncCfgFromRows(s); included.push(s) })
      if (!included.length) throw new Error('No slips included — tick at least one block.')
      if (!included.some(s => (s.cfg.entries && s.cfg.entries.length) || (s._work && s._workPristine)))
        throw new Error('No complete rest rows — each row needs a date, a from and a to time.')
      const gRates = { ob1: settings.ob1, ob2: settings.ob2 }, T = gTimes()
      TL.current.list = []; const hol = new Set(); uncRaw.current = []
      included.forEach(s => {
        const cfg = s.cfg
        if (s._work && s._workPristine) {                 // pasted work, untouched -> keep overlaps so they surface (Fix overlaps button)
          const D = v => new Date(String(v).replace(' ', 'T')), dates = []
          s._work.forEach(w => {
            const a = D(w[0]), b = D(w[1]); if (isNaN(a) || isNaN(b) || b <= a) return
            TL.current.list.push(w[2] ? [a, b, w[2]] : [a, b])
            dates.push(`${a.getFullYear()}-${pad(a.getMonth() + 1)}-${pad(a.getDate())}`)
          })
          holsFor(holStore.current, [...new Set(dates)].map(d => ({ date: d }))).forEach(h => hol.add(h))
        } else {
          const c = Object.assign({}, cfg, { rates: gRates, times: T, holidays: holsFor(holStore.current, cfg.entries || []) })
          const r = compute(c)
          r.intervals.forEach(iv => TL.current.list.push(iv[2] ? [new Date(iv[0]), new Date(iv[1]), iv[2]] : [new Date(iv[0]), new Date(iv[1])]))
          r.holidays.forEach(h => hol.add(h))
        }
        uncRaw.current = uncRaw.current.concat(cfg.uncertain || [])
      })
      TL.current.holidays = hol; TL.current.rates = gRates
      UNC.current = buildUnc(uncRaw.current)
      autoSplitAll()
      setShowOut(true); bump()
      setTimeout(() => document.getElementById('out')?.scrollIntoView({ behavior: 'smooth' }), 30)
    } catch (e) { setErr('Calc error: ' + e.message) }
  }
  function autoSplitAll() {
    const out = []
    for (const iv of TL.current.list) {
      if (iv[2]) { out.push(iv); continue }
      const merged = mergeSameBand(classifyIntervals([[iv[0], iv[1]]], TL.current.holidays).rows)
      if (merged.length <= 1) out.push(iv)
      else merged.forEach(m => out.push([new Date(m[0]), new Date(m[1])]))
    }
    TL.current.list = out
  }
  function tlSetBand(i, v) { beginChange(); TL.current.list[i][2] = v === 'AUTO' ? null : v; autoSplitAll(); bump() }
  function tlSetTime(i, k, v) { const d = new Date(v); if (isNaN(d) || +d === +TL.current.list[i][k]) return; beginChange(); TL.current.list[i][k] = d; autoSplitAll(); bump() }
  function tlDel(i) { beginChange(); TL.current.list.splice(i, 1); autoSplitAll(); bump() }
  function tlAdd() { beginChange(); const last = TL.current.list[TL.current.list.length - 1]; const b = last ? new Date(last[1]) : new Date(); TL.current.list.push([new Date(b), new Date(b.getTime() + 3600000)]); autoSplitAll(); bump() }
  function tlIns(i) { beginChange(); const ref = TL.current.list[i]; const b = ref ? new Date(ref[1]) : new Date(); TL.current.list.splice(i + 1, 0, [new Date(b), new Date(b.getTime() + 3600000)]); autoSplitAll(); bump() }
  function fixOverlaps() {
    beginChange()
    const plain = [], keep = []
    for (const r of TL.current.list) {
      if (!(+r[1] > +r[0])) continue
      if (r[2]) keep.push([new Date(r[0]), new Date(r[1]), r[2]]); else plain.push([new Date(r[0]), new Date(r[1])])
    }
    plain.sort((a, b) => a[0] - b[0])
    const merged = []
    for (const [a, b] of plain) { const last = merged[merged.length - 1]; if (last && a <= last[1]) { if (b > last[1]) last[1] = b } else merged.push([new Date(a), new Date(b)]) }
    TL.current.list = merged.concat(keep).sort((a, b) => a[0] - b[0]); bump()
  }
  function exportCSV() {
    const rows = [['From', 'To', 'Band', 'OB1', 'OB2', 'Normal', 'Hours']]
    TL.current.list.forEach(r => {
      const a = r[0], b = r[1], t = splitInterval(a, b, TL.current.holidays, r[2]), dur = Math.max(0, Math.round((b - a) / 60000))
      rows.push([isoLocal(a), isoLocal(b), r[2] || 'Auto', fmt(t.OB1), fmt(t.OB2), fmt(t.NORMAL), fmt(dur)])
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = 'ob-timeline.csv'; a.click()
  }

  // ---- derived ----
  const gallery = photoSlips()
  const doneSlips = slips.current.filter(s => s.status === 'done')

  return (
    <>
      <div className="obtool">
        <Flow />
        <RulesPanel settings={settings} persistSettings={persistSettings} savedTag={savedTag} holidays={holidays} />
        <SampleCard onLoad={loadSample} />
        <ConnectCard provider={provider} onProvider={onProvider} apiKey={apiKey} onKey={onKey} base={base} onBase={onBase} model={model} onModel={onModel} models={models} mstatus={mstatus} />
        <UploadCard
          gallery={gallery} addFiles={addFiles} openGallery={openGallery} removeSlip={removeSlip} readOne={readOne} stopOne={stopOne}
          canParse={slips.current.some(s => s.status === 'pending' || s.status === 'error')}
          canReread={slips.current.some(s => s.dataUrl && s.status === 'done')}
          readAll={readAll} rereadAll={rereadAll} manualEntry={manualEntry} pasteJson={pasteJson} status={status} err={err} />
        {showEdit && (
          <VerifyCard doneSlips={doneSlips} sortByDate={sortByDate} calculate={calculate} copyJson={copyJson}
            undo={undo} redo={redo} canUndo={hist.current.undo.length > 0} canRedo={hist.current.redo.length > 0}
            block={{ onDragStart, rowEdit, rowDel, rowAdd, rowIns, toggleInc, removeSlip, openGallery }} />
        )}
        {showOut && (
          <Results TL={TL.current} UNC={UNC.current} tlSetBand={tlSetBand} tlSetTime={tlSetTime} tlDel={tlDel} tlAdd={tlAdd} tlIns={tlIns} fixOverlaps={fixOverlaps} exportCSV={exportCSV} />
        )}
      </div>
      <SlipAside photos={gallery} openGallery={openGallery} />
    </>
  )
}

const escAttr = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
