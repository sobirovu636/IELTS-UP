// Checks the C++ (WebAssembly) scoring engine against the reference rules,
// using every question in the bank and the mocks, plus edge cases.
import fs from 'node:fs'
const wasm = await WebAssembly.instantiate(fs.readFileSync(new URL('../public/wasm/scoring.wasm', import.meta.url)), {})
const imports = WebAssembly.Module.imports(wasm.module)
if (imports.length) throw new Error('wasm should have no imports, found ' + JSON.stringify(imports))
const e = wasm.instance.exports
const enc = new TextEncoder()
const put = (strs) => {
  const base = e.scratch_ptr()
  const mem = new Uint8Array(e.memory.buffer, base, e.scratch_size())
  let off = 0
  return strs.map((s) => { const b = enc.encode(s); mem.set(b, off); const r = [off, b.length]; off += b.length; return r })
}
const TYPES = ['tfng', 'ynng', 'mcq', 'headings', 'completion', 'short']
const cpp = {
  wc: (s) => { const [[o, l]] = put([s]); return e.word_count(o, l) },
  ok: (q, g) => { const [[go, gl], [ao, al]] = put([g, q.answer.join('\n')]); return !!e.is_correct(TYPES.indexOf(q.type), go, gl, ao, al, q.wordLimit || 0) },
}
// Reference (same rules as src/lib/ielts.ts)
const norm = (s) => s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.]$/, '').replace(/^(a|an|the) /, '')
const MAP = { t: 'true', f: 'false', ng: 'not given', y: 'yes', n: 'no' }
const wc = (s) => s.trim().split(/\s+/).filter(Boolean).length
const ref = (q, given) => { let g = norm(given); if (!g) return false; if (q.type === 'tfng' || q.type === 'ynng') g = MAP[g] ?? g; if (q.wordLimit && wc(given) > q.wordLimit) return false; return q.answer.some((a) => norm(a) === g) }

const qs = JSON.parse(fs.readFileSync(new URL('../public/bank/reading.json', import.meta.url)))
for (const m of JSON.parse(fs.readFileSync(new URL('../public/mocks/index.json', import.meta.url)))) qs.push(...JSON.parse(fs.readFileSync(new URL(`../public/mocks/${m.id}.json`, import.meta.url))).questions)
let n = 0, bad = 0
const check = (label, a, b) => { n++; if (a !== b) { bad++; if (bad < 15) console.error('✗', label, 'cpp=', a, 'ref=', b) } }
for (const q of qs) {
  const tries = [...q.answer, ...q.answer.map((a) => '  The ' + a.toUpperCase() + '. '), ...q.answer.map((a) => a + ' extra words here'), '', 'wrong', 'T', 'NG', 'n', q.answer[0] + '.', 'a ' + q.answer[0]]
  for (const t of tries) check(`${q.id} "${t}"`, cpp.ok(q, t), ref(q, t))
}
for (const s of ['', '  ', 'one', ' two  words ', 'line\nbreak\ttab', 'ünïcode wörds ok', 'a  b   c    d']) check(`wc "${s}"`, cpp.wc(s), wc(s))
const LIST = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5]]
const ACA = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]]
const GEN = [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5]]
const rb = (raw, t) => { for (const [m, b] of t) if (raw >= m) return b; return raw > 0 ? 2 : 0 }
for (let r = 0; r <= 40; r++) [LIST, ACA, GEN].forEach((t, i) => check(`band ${r}/${i}`, e.raw_to_band(r, i), rb(r, t)))
const round = (avg) => { const w = Math.floor(avg); const f = +(avg - w).toFixed(3); return f < 0.25 ? w : f < 0.75 ? w + 0.5 : w + 1 }
for (let x = 0; x <= 9; x += 0.125) check(`round ${x}`, e.round_band(x), round(x))
for (const a of [[6, 7, 7.5, 6.5], [5.5, 6, 6, 6], [7, 7, 7, 7.5], [6.5, 6.5, 6, 6]]) { const avg = a.reduce((s, v) => s + v, 0) / 4; check(`overall ${a}`, e.round_band(avg), round(avg)) }
for (const [a, b] of [[6, 7], [5.5, 6.5], [7, 6], [0, 6]]) check(`writing ${a},${b}`, e.writing_band(a, b), round((a + 2 * b) / 3))
console.log(bad ? `✗ ${bad} of ${n} checks differ` : `✓ C++ engine matches on all ${n} checks`)
process.exitCode = bad ? 1 : 0
