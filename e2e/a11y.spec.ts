import { expect, test, type Page } from '@playwright/test'

import { expectNoSeriousA11yIssues, openFresh } from './helpers.ts'

/**
 * Drives the dev server's live stores (the same modules the app uses) to reach a screen
 * quickly. Every screen is then checked as a user would see it.
 */
async function drive(page: Page, step: 'game' | 'act2' | 'end' | 'history' | 'settings') {
  await page.evaluate(async (s) => {
    // Runs in the browser, so it can't move to the outer scope.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const load = (path: string) => import(/* @vite-ignore */ path)
    const { useGameStore } = await load('/src/store/game.ts')
    const { useUiStore } = await load('/src/store/ui.ts')
    const g = await load('/src/game/index.ts')
    const store = useGameStore.getState()
    const now = Date.now()
    if (s === 'game') {
      store.startGame({ seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] })
      store.apply((x: unknown) => g.addMinion(x, { minionId: 'ogre' }))
      store.apply((x: unknown) => g.addGoblin(x, { now }))
      store.applyQuietly((x: { alerts: unknown[] }) => ({ ...x, alerts: [] }))
      useUiStore.getState().setView('game')
    } else if (s === 'act2') {
      store.applyQuietly((x: object) => ({ ...x, lairFilled: 2 }))
      store.apply((x: unknown) => g.enterLair(x, 'dragon'))
    } else if (s === 'end') {
      store.apply((x: unknown) => g.damageBoss(x, { now }))
      store.applyQuietly((x: { alerts: unknown[] }) => ({ ...x, alerts: [] }))
      store.apply((x: object) => ({ ...x, status: 'victory', endedAt: now }))
      useUiStore.getState().setView('end')
    } else {
      useUiStore.getState().setView(s)
    }
  }, step)
}

for (const locale of ['en', 'de'] as const) {
  test(`every screen passes axe (${locale})`, async ({ page }) => {
    await openFresh(page, locale)
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expectNoSeriousA11yIssues(page)

    await drive(page, 'game')
    await expect(page.locator('#boss-panel-heading')).toHaveCount(0)
    await expectNoSeriousA11yIssues(page)

    await drive(page, 'act2')
    await expect(page.locator('#boss-panel-heading')).toBeVisible()
    await expectNoSeriousA11yIssues(page)

    for (const step of ['end', 'history', 'settings'] as const) {
      await drive(page, step)
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
      await expectNoSeriousA11yIssues(page)
    }
  })
}

test('dialogs and alerts pass axe and use live regions', async ({ page }) => {
  await openFresh(page)
  await drive(page, 'game')

  await page.getByRole('button', { name: 'Minion appears' }).click()
  await expect(page.getByRole('dialog', { name: 'Which minion appears?' })).toBeVisible()
  await expectNoSeriousA11yIssues(page)
  await page.keyboard.press('Escape')

  // End turns until an event alert shows.
  const alert = page.getByRole('alertdialog')
  while (!(await alert.isVisible())) await page.getByRole('button', { name: 'End turn' }).click()
  await expectNoSeriousA11yIssues(page)
  // The alert is announced through a live region.
  await expect(page.locator('[aria-live]').filter({ hasText: /New event/ })).toHaveCount(1)
})

/**
 * Visible controls smaller than the 56 px tap target (#1). The spell buttons on the panel
 * edges are 44 px on purpose (`data-tap-exempt`, the WCAG minimum), so they don't cover
 * the panel content.
 */
function smallControls(page: Page) {
  return page.evaluate(() => {
    const controls = document.querySelectorAll<HTMLElement>(
      'main button, main input, main select, main textarea, main [role="switch"], header button',
    )
    return [...controls]
      .filter(
        (el) =>
          el.getClientRects().length > 0 &&
          !el.closest('.sr-only') &&
          !el.hasAttribute('data-tap-exempt'),
      )
      .map((el) => {
        const r = el.getBoundingClientRect()
        return {
          name: el.getAttribute('aria-label') ?? el.textContent?.trim(),
          w: r.width,
          h: r.height,
        }
      })
      .filter((c) => c.w < 55.5 || c.h < 55.5)
  })
}

test('every control on every screen is at least 56 px', async ({ page }) => {
  await openFresh(page)
  expect(await smallControls(page), 'setup').toEqual([])
  for (const step of ['game', 'act2', 'end', 'history', 'settings'] as const) {
    await drive(page, step)
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
    expect(await smallControls(page), step).toEqual([])
  }
})

test('prefers-reduced-motion turns animations and transitions off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFresh(page)
  await drive(page, 'game')
  await page.getByRole('button', { name: 'Minion appears' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()

  const moving = await page.evaluate(() => {
    // Runs in the browser, so it can't move to the outer scope.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const seconds = (value: string) =>
      Math.max(
        ...value.split(',').map((v) => (v.trim().endsWith('ms') ? 0.001 : 1) * parseFloat(v)),
      )
    return [...document.querySelectorAll('*')]
      .map((el) => getComputedStyle(el))
      .filter(
        (s) =>
          (s.animationName !== 'none' && seconds(s.animationDuration) > 0.001) ||
          seconds(s.transitionDuration) > 0.001,
      ).length
  })
  expect(moving).toBe(0)
})
