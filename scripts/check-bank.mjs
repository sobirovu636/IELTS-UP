// Validates the question bank: answers, explanations, verbatim evidence, word limits, MCQ options, unique ids.
import fs from 'node:fs'
const bank = JSON.parse(fs.readFileSync(new URL('../public/bank/reading.json', import.meta.url), 'utf8'))
// Mock tests: flatten each question with its passage text so the same checks apply.
const mockIndex = JSON.parse(fs.readFileSync(new URL('../public/mocks/index.json', import.meta.url), 'utf8'))
for (const entry of mockIndex) {
  const m = JSON.parse(fs.readFileSync(new URL(`../public/mocks/${entry.id}.json`, import.meta.url), 'utf8'))
  if (m.questions.length !== entry.questions) console.error(`${entry.id}: index says ${entry.questions} questions, file has ${m.questions.length}`), process.exitCode = 1
  for (const q of m.questions) {
    const p = m.passages?.find((x) => x.id === q.passage)
    const part = m.parts?.find((x) => x.id === q.passage)
    const text = p ? p.paragraphs.map((x) => x.text).join('\n') : part ? part.script.map((x) => x.text).join('\n') : ''
    bank.push({ ...q, id: `${entry.id}/${q.id}`, passage: text, spoken: !!part })
  }
}
const TYPES = ['tfng', 'ynng', 'mcq', 'headings', 'completion', 'short']
const errors = []
const ids = new Set()
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length
for (const q of bank) {
  const e = (m) => errors.push(`${q.id}: ${m}`)
  if (ids.has(q.id)) e('duplicate id')
  ids.add(q.id)
  if (!TYPES.includes(q.type)) e(`unknown type ${q.type}`)
  if (!Array.isArray(q.answer) || !q.answer.length) e('no answer')
  if (!q.explanation?.trim()) e('no explanation')
  if (!q.evidence?.trim()) e('no evidence')
  else if (!q.passage.includes(q.evidence)) e('evidence is not copied word for word from the passage')
  if (q.type === 'tfng' && !q.answer.every((a) => ['TRUE', 'FALSE', 'NOT GIVEN'].includes(a))) e('tfng answer must be TRUE/FALSE/NOT GIVEN')
  if (q.type === 'ynng' && !q.answer.every((a) => ['YES', 'NO', 'NOT GIVEN'].includes(a))) e('ynng answer must be YES/NO/NOT GIVEN')
  if (['mcq', 'headings'].includes(q.type)) {
    const letters = (q.options || []).map((o) => o.trim().split(/\s+/)[0])
    if (!q.answer.every((a) => letters.includes(a))) e('answer is not among the options')
  }
  if (['completion', 'short'].includes(q.type)) {
    if (!q.wordLimit) e('gap-fill needs wordLimit')
    for (const a of q.answer) {
      if (words(a) > q.wordLimit) e(`answer "${a}" is over the word limit`)
      const core = a.replace(/kilometers|km/, 'kilometres').replace(/LEDs/, 'LED').replace('%', '')
      // Spoken answers (listening) may be written as numerals, so only check reading text.
      if (!q.spoken && !q.passage.toLowerCase().includes(core.toLowerCase().split(' ')[0])) e(`answer "${a}" not found in passage`)
    }
  }
}
if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.join('\n'))
  process.exit(1)
}
console.log(`✓ ${bank.length} questions OK`)
