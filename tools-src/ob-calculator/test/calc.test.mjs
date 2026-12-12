// Known slips. Run: npm test
import { compute, fmt } from '../src/calc.js'
let failed = 0
function check(name, cfg, ob1, ob2, normal) {
  const { totals: t } = compute(cfg)
  const got = [fmt(t.OB1), fmt(t.OB2), fmt(t.NORMAL)], ok = got.join() === [ob1, ob2, normal].join()
  if (!ok) failed++
  console.log(ok ? 'PASS' : 'FAIL', name, got.join(' / '))
}
const may = [
  { date: '2026-05-01', rests: [['04:15', '16:15']] },
  { date: '2026-05-02', rests: [['02:40', '15:13'], ['17:43', '19:43']] },
  { date: '2026-05-03', rests: [['03:11', '24:00']] },
]
check('May slip from 1 May', { entries: may, window_start: '2026-05-01 00:00', window_end: '2026-05-03 03:11', holidays: ['2026-05-01'] }, '5:15', '19:23', '0:00')
check('Same slip with 30 April', { entries: [{ date: '2026-04-30', rests: [['00:00', '15:21']] }, ...may], window_start: '2026-04-30 15:21', window_end: '2026-05-03 03:11', holidays: ['2026-05-01'] }, '5:15', '24:23', '3:39')
check('Weekday night is OB1', { entries: [{ date: '2026-05-06', rests: [['00:00', '22:00']] }, { date: '2026-05-07', rests: [['04:00', '23:59']] }], window_start: '2026-05-06 22:00', window_end: '2026-05-07 04:00', holidays: [] }, '6:00', '0:00', '0:00')
check('Page example: ordinary Friday', { entries: [{ date: '2026-05-08', rests: [['04:15', '16:15']] }], window_start: '2026-05-08 00:00', window_end: '2026-05-09 00:00', holidays: [] }, '4:15', '5:00', '2:45')
process.exit(failed ? 1 : 0)
