import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Fresh app in a fixed language, with nothing saved. */
export async function openFresh(page: Page, locale: 'en' | 'de' = 'en') {
  await page.addInitScript((lang) => {
    // Only on the very first load: a reload must keep the saved game.
    if (!sessionStorage.getItem('tk-e2e-init')) {
      localStorage.clear()
      localStorage.setItem('torchkeeper.locale', lang)
      sessionStorage.setItem('tk-e2e-init', '1')
    }
  }, locale)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Torchkeeper' })).toBeVisible()
}

/** Sets up and starts a 2-hero game through the Setup screen. */
export async function startTwoHeroGame(page: Page) {
  for (const [seat, hero] of [
    [1, 'Sir Lanon'],
    [2, 'Wyn'],
  ] as const) {
    await page
      .getByRole('region', { name: `Seat ${seat}` })
      .getByRole('button', { name: /^(Choose|Change) hero/ })
      .click()
    const dialog = page.getByRole('dialog', { name: `Hero for seat ${seat}` })
    await dialog.getByRole('button', { name: new RegExp(`^${hero}`) }).click()
    await expect(dialog).toBeHidden()
  }
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByRole('region', { name: 'Heroes' })).toBeVisible()
}

/** Steps left to the skull, read from the torch panel's screen reader text. */
export async function stepsToSkull(page: Page): Promise<number> {
  const text = await page.getByText(/^\d+ steps? to the skull$/).textContent()
  return Number(text?.match(/\d+/)?.[0])
}

/** axe-core on the current page: no serious or critical violations. */
export async function expectNoSeriousA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
  expect(serious, serious.join('\n')).toEqual([])
}
