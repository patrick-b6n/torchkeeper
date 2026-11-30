import { expect, test, type Locator } from '@playwright/test'

import { expectNoSeriousA11yIssues, openFresh, startTwoHeroGame, stepsToSkull } from './helpers.ts'

/** Dismisses an event alert; a Goblin Encounter is resolved by adding the goblin. */
async function clearAlert(alert: Locator) {
  const add = alert.getByRole('button', { name: /^Add goblin/ })
  if (await add.isVisible()) await add.click()
  else await alert.getByRole('button', { name: 'Got it' }).click()
}

test('plays a short game: damage, goblin, minion kill, undo and reload', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await openFresh(page)
  await startTwoHeroGame(page)
  const atStart = await stepsToSkull(page)

  // 1. Damage a hero.
  const lanon = page.getByRole('region', { name: 'Sir Lanon' })
  const lanonHealth = lanon.getByRole('group', { name: 'Health' }).locator('output')
  const fullHealth = await lanonHealth.textContent()
  await lanon.getByRole('button', { name: '−1 Health' }).click()
  await expect(lanonHealth).not.toHaveText(fullHealth ?? '')
  const damagedHealth = await lanonHealth.textContent()

  // 2. End turn until a Goblin Encounter comes up, dismissing the other alerts.
  const endTurn = page.getByRole('button', { name: 'End turn' })
  const goblinAlert = page.getByRole('alertdialog', { name: 'Goblin Encounter' })
  for (let i = 0; i < 20 && !(await goblinAlert.isVisible()); i++) {
    const other = page.getByRole('alertdialog')
    if (await other.isVisible()) await clearAlert(other)
    else await endTurn.click()
  }
  await expect(goblinAlert).toBeVisible()
  await goblinAlert.getByRole('button', { name: 'Add goblin 1' }).click()
  await expect(goblinAlert).toBeHidden()
  const goblins = page.getByRole('region', { name: 'Goblins' })
  await expect(goblins.getByRole('button', { name: /^1\. Boomy\s*,\s*In play/ })).toBeVisible()
  // Keep playing until a kill's +6 fits below the start space, dismissing alerts.
  const alert = page.getByRole('alertdialog')
  while ((await alert.isVisible()) || (await stepsToSkull(page)) > atStart - 6) {
    if (await alert.isVisible()) await clearAlert(alert)
    else await endTurn.click()
  }

  // 3. A minion appears and is killed: torch +6 and one Lair heart slot.
  await page.getByRole('button', { name: 'Minion appears' }).click()
  await page
    .getByRole('dialog', { name: 'Which minion appears?' })
    .getByRole('button', { name: /^Ogre/ })
    .click()
  const minions = page.getByRole('region', { name: 'Minions' })
  const ogre = minions.getByRole('region', { name: 'Ogre' })
  await expect(ogre).toBeVisible()
  const before = await stepsToSkull(page)
  const hit = ogre.getByRole('button', { name: '−1 Health' })
  for (let i = 0; i < 6; i++) await hit.click()
  await expect(ogre).toHaveAccessibleDescription(/^Defeated/)
  expect(await stepsToSkull(page)).toBe(before + 6)
  const lair = page.getByRole('region', { name: 'Lair' })
  await expect(lair).toContainText('1 of 2 heart slots filled')

  await expectNoSeriousA11yIssues(page)

  // 4. Undo takes the kill back.
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(ogre.getByRole('group', { name: 'Health' }).locator('output')).toHaveText(
    /^1\s*\/\s*of\s*6$/,
  )
  await expect(lair).toContainText('0 of 2 heart slots filled')
  expect(await stepsToSkull(page)).toBe(before)

  // 5. Reload: everything is still there, Undo included.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Heroes' })).toBeVisible()
  await expect(lanonHealth).toHaveText(damagedHealth ?? '')
  await expect(goblins.getByRole('button', { name: /^1\. Boomy\s*,\s*In play/ })).toBeVisible()
  await expect(ogre.getByRole('group', { name: 'Health' }).locator('output')).toHaveText(
    /^1\s*\/\s*of\s*6$/,
  )
  expect(await stepsToSkull(page)).toBe(before)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled()

  expect(errors).toEqual([])
})
