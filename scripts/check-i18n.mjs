import fs from 'node:fs'
import path from 'node:path'

const files = []
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(file)
    else if (/\.(ts|vue)$/.test(entry.name)) files.push(file)
  }
}
walk('src')

const source = files.map((file) => fs.readFileSync(file, 'utf8')).join('\n')
const used = [...new Set([...source.matchAll(/\bt\(['"]([^'"]+)['"]/g)].map((match) => match[1]))]
const i18n = fs.readFileSync('src/i18n/index.ts', 'utf8')
const ruBlock = i18n.split('ru: {')[1].split('en: {')[0]
const enBlock = i18n.split('en: {')[1]
const ruKeys = [...ruBlock.matchAll(/'([^']+)':/g)].map((match) => match[1])
const enKeys = [...enBlock.matchAll(/'([^']+)':/g)].map((match) => match[1])

console.log('used keys:', used.length, 'ru:', ruKeys.length, 'en:', enKeys.length)
console.log('missing in ru:', used.filter((key) => !ruKeys.includes(key)))
console.log('missing in en:', used.filter((key) => !enKeys.includes(key)))
console.log('ru only:', ruKeys.filter((key) => !enKeys.includes(key)))
console.log('en only:', enKeys.filter((key) => !ruKeys.includes(key)))
