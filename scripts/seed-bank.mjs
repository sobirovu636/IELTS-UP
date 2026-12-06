// Builds public/bank/reading.json from scripts/bank-source.mjs
import fs from 'node:fs'
import items from './bank-source.mjs'
fs.mkdirSync(new URL('../public/bank/', import.meta.url), { recursive: true })
fs.writeFileSync(new URL('../public/bank/reading.json', import.meta.url), JSON.stringify(items, null, 1) + '\n')
console.log(`Wrote ${items.length} questions to public/bank/reading.json`)
