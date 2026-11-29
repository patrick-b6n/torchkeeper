import { germanNamesChecklist } from './checklist'

// `pnpm data:checklist` rewrites the file; a plain `pnpm test` fails when it is out of date.
it('docs/german-names-checklist.md is up to date with the data', async () => {
  await expect(germanNamesChecklist()).toMatchFileSnapshot('../../docs/german-names-checklist.md')
})
