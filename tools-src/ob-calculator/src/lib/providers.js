// OCR provider config + the vision prompt + model listing.
export const PROVIDERS = {
  google: {
    label: 'Google Gemini', base: 'https://generativelanguage.googleapis.com', prefix: '/v1beta/openai',
    ph: 'AIza…', keyUrl: 'aistudio.google.com/apikey', prefer: 'gemini-2.5-flash',
  },
  openrouter: {
    label: 'OpenRouter', base: 'https://openrouter.ai/api', prefix: '/v1',
    ph: 'sk-or-…', keyUrl: 'openrouter.ai/keys', prefer: 'gemma-4-31b-it:free',
  },
  groq: {
    label: 'Groq', base: 'https://api.groq.com', prefix: '/openai/v1',
    ph: 'gsk_…', keyUrl: 'console.groq.com/keys', prefer: 'scout',
  },
}

export const PROMPT = `You read a Swedish taxi "Vilotidsrapport" (rest-time slip) from a photo and output JSON only.
Each "Vilotid" block has a Datum (date) and up to two ranges "Från och med klockan – Till och med klockan". These are REST periods.
Rules:
- A block with a BLANK Datum continues the date of the block above (a day can have several rest periods).
- "24:00" = midnight (end of day); keep it as "24:00".
- A rest may cross midnight (written "23:37 –" on one block, "– 00:30" on the next); combine into one range on the earlier date when clear.
- Read handwriting carefully; common confusions: 00 vs 02, 1 vs 7, 3 vs 5, 8 vs 6, 9 vs 4.
- ALWAYS put your single best guess in "entries" (never leave a value blank). For any digit you are not fully confident about, ALSO add a structured flag in "uncertain" pointing at exactly which value is shaky and why.
Output EXACTLY this shape:
{
  "entries":[ {"date":"YYYY-MM-DD","rests":[["HH:MM","HH:MM"]]} ],
  "uncertain":[ {"date":"YYYY-MM-DD","field":"from|to|date","rest":0,"value":"HH:MM","reason":"short note on the unclear digit"} ]
}
- "field" is which part is shaky: "from" (rest start), "to" (rest end), or "date".
- "rest" is the 0-based index of the rest range within that date (0 for the first/only range).
- "value" is the exact value you put in entries for that field (so it can be matched).
Two-digit year 26 = 2026. JSON only, no prose.`

export const VIS = id => /(llama-4|maverick|scout|vision|llava|pixtral|gemini|gemma-4|omni|[-_]vl(?:[-_:/]|$))/i.test(id)

export const lsKey = p => 'ob_key_' + p
export const lsBase = p => 'ob_base_' + p
export const lsModel = p => 'ob_model_' + p

export const apiUrl = (provider, base, path) =>
  ((base || PROVIDERS[provider].base).replace(/\/$/, '')) + PROVIDERS[provider].prefix + path

// returns { ids, pick } or throws
export async function fetchModels({ provider, key, base }) {
  const r = await fetch(apiUrl(provider, base, '/models'), { headers: { Authorization: 'Bearer ' + key } })
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 120))
  let ids = (await r.json()).data.map(m => m.id.replace(/^models\//, ''))
  ids.sort((a, b) => (VIS(b) - VIS(a)) || a.localeCompare(b))
  const saved = localStorage.getItem(lsModel(provider))
  const pick = (saved && ids.includes(saved)) ? saved
    : (ids.find(id => id.includes(PROVIDERS[provider].prefer)) || ids.find(id => /^gemini-[\d.]+-flash$/.test(id)) || ids.find(VIS) || ids[0])
  return { ids, pick }
}
