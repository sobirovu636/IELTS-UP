// Builds public/mocks/index.json and public/mocks/<id>.json from scripts/mocks/*.mjs
import fs from 'node:fs'
const dir = new URL('./mocks/', import.meta.url)
const out = new URL('../public/mocks/', import.meta.url)
fs.mkdirSync(out, { recursive: true })
const index = []
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()) {
  const m = (await import(new URL(f, dir))).default
  const { id, skill, title, minutes, ...rest } = m
  fs.writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, skill, title, minutes, ...rest }) + '\n')
  index.push({ id, skill, title, passages: m.passages?.length ?? m.parts?.length ?? 0, questions: m.questions.length, tasks: m.tasks?.length, minutes, status: 'ready' })
}
fs.writeFileSync(new URL('index.json', out), JSON.stringify(index, null, 1) + '\n')
console.log(`Wrote ${index.length} mock(s)`)
