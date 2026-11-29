// Fails when the message files don't have exactly the same keys, so a translation that is
// missing in one language breaks `pnpm build` instead of silently falling back to English.
import { readFileSync } from 'node:fs'

const settings: { locales: string[] } = JSON.parse(
  readFileSync('project.inlang/settings.json', 'utf8'),
)

const keysByLocale = new Map(
  settings.locales.map((locale) => {
    const file = `messages/${locale}.json`
    const messages: Record<string, unknown> = JSON.parse(readFileSync(file, 'utf8'))
    return [locale, new Set(Object.keys(messages).filter((key) => key !== '$schema'))]
  }),
)

const allKeys = new Set([...keysByLocale.values()].flatMap((keys) => [...keys]))
const problems: string[] = []
for (const [locale, keys] of keysByLocale) {
  const missing = [...allKeys].filter((key) => !keys.has(key))
  if (missing.length > 0) problems.push(`messages/${locale}.json is missing: ${missing.join(', ')}`)
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
