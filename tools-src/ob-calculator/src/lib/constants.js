export const DEF_SETTINGS = { ob1: 31.58, ob2: 52.79, dayStart: '06:00', eveStart: '19:00' }

export const SAMPLE_IMG = import.meta.env.BASE_URL + 'sample-vilotidsrapport-v2.jpg'

// built-in sample slip: prefilled rest periods read off sample-vilotidsrapport-v2.jpg
export const SAMPLE_ENTRIES = [
  { date: '2026-04-30', rests: [['00:00', '15:21']] },
  { date: '2026-05-01', rests: [['04:15', '16:15']] },
  { date: '2026-05-02', rests: [['02:40', '15:13'], ['17:43', '19:43']] },
  { date: '2026-05-03', rests: [['03:11', '24:00']] },
]
