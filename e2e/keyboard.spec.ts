import { expect, test, type Locator, type Page } from '@playwright/test'

import { openFresh, startTwoHeroGame } from './helpers.ts'

/**
 * A full game with the keyboard only: Tab to a control, then Enter. No clicks anywhere.
 * Fails if a control can't be reached with Tab.
 */
async function tabTo(page: Page, target: Locator, max = 250) {
  await expect(target).toBeVisible()
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached ${target.toString()}`)
}

async function press(page: Page, target: Locator) {
  await tabTo(page, target)
  await page.keyboard.press('Enter')
}

/** Resolves whatever event alert is open: picks Boomy as the drawn goblin or acknowledges it. */
async function handleAlert(page: Page, alert: Locator) {
  // The alert takes focus, so its buttons are a few Tabs away at most.
  await expect(alert)
    .toBeFocused({ timeout: 1000 })
    .catch(() => undefined)
  const boomy = alert.getByRole('button', { name: 'Boomy' })
  await press(
    page,
    (await boomy.isVisible()) ? boomy : alert.getByRole('button', { name: 'Got it' }),
  )
}

async function steps(page: Page) {
  const text = await page.getByText(/^\d+ steps? to the skull$/).textContent()
  return Number(text?.match(/\d+/)?.[0])
}

test('a full game can be played with the keyboard only', async ({ page }) => {
  test.setTimeout(180_000)
  await openFresh(page)

  // Setup: two heroes, chosen in the picker dialog.
  for (const [seat, hero] of [
    [1, 'Sir Lanon'],
    [2, 'Wyn'],
  ] as const) {
    await press(
      page,
      page
        .getByRole('region', { name: `Seat ${seat}` })
        .getByRole('button', { name: /^(Choose|Change) hero/ }),
    )
    const dialog = page.getByRole('dialog', { name: `Hero for seat ${seat}` })
    await press(page, dialog.getByRole('button', { name: new RegExp(`^${hero}`) }))
    await expect(dialog).toBeHidden()
    // Focus returns to the seat, not to the top of the page.
    await expect(
      page
        .getByRole('region', { name: `Seat ${seat}` })
        .getByRole('button', { name: /^Change hero/ }),
    ).toBeFocused()
  }
  await press(page, page.getByRole('button', { name: 'Start game' }))
  const atStart = await steps(page)

  // A hero takes a hit and spends Focus.
  const lanon = page.getByRole('region', { name: 'Sir Lanon' })
  await press(page, lanon.getByRole('button', { name: '−1 Health' }))
  await press(page, lanon.getByRole('button', { name: '−1 Focus' }))

  // Turns pass until the torch is low enough for two +6 kills; alerts are resolved.
  const alert = page.getByRole('alertdialog')
  const endTurn = page.getByRole('button', { name: 'End turn' })
  while ((await alert.isVisible()) || (await steps(page)) > atStart - 6) {
    if (await alert.isVisible()) await handleAlert(page, alert)
    else await press(page, endTurn)
  }
  await expect(page.getByRole('region', { name: 'Goblins' })).toContainText(/goblins? in play/)

  // Two minions appear and die: the Lair fills. Undo and redo one kill on the way.
  const minions = page.getByRole('region', { name: 'Minions' })
  for (let n = 0; n < 2; n++) {
    await press(page, page.getByRole('button', { name: 'Minion appears' }))
    const picker = page.getByRole('dialog', { name: 'Which minion appears?' })
    await press(page, picker.getByRole('button', { name: /^Ogre/ }))
    await expect(picker).toBeHidden()
    const ogre = minions.getByRole('region', { name: 'Ogre' }).last()
    for (let i = 0; i < 6; i++) await press(page, ogre.getByRole('button', { name: '−1 Health' }))
    while (await alert.isVisible()) await handleAlert(page, alert)
  }
  const lair = page.getByRole('region', { name: 'Lair' })
  await expect(lair).toContainText('2 of 2 heart slots filled')
  await press(page, page.getByRole('button', { name: 'Undo' }))
  await expect(lair).toContainText('1 of 2 heart slots filled')
  await press(page, minions.getByRole('button', { name: '−1 Health' }))
  await expect(lair).toContainText('2 of 2 heart slots filled')
  await press(page, minions.getByRole('button', { name: /^Remove card/ }).first())

  // Reload mid-game: everything is still there.
  await page.reload()
  await expect(lair).toContainText('2 of 2 heart slots filled')

  // Act 2: enter the Lair and fight the Dragon to victory.
  await press(page, lair.getByRole('button', { name: 'Enter the Lair' }))
  const bossPicker = page.getByRole('dialog', { name: /Enter the Lair/ })
  await press(page, bossPicker.getByRole('button', { name: /^Dragon/ }))
  const boss = page.getByRole('region', { name: /Dragon/ })
  await expect(boss).toBeVisible()
  const damage = page.getByRole('button', { name: 'Boss −1 Health' })
  const victory = page.getByRole('alertdialog', { name: 'Victory' })
  for (let i = 0; i < 60 && !(await victory.isVisible()); i++) {
    if (await damage.isEnabled()) await press(page, damage)
    else {
      await press(page, boss.getByRole('button', { name: /^Place altar marker/ }))
    }
  }
  await expect(victory).toBeVisible()
  await press(page, victory.getByRole('button', { name: 'See the result' }))
  // The end screen puts the focus on its title.
  await expect(
    page.getByRole('heading', { level: 2, name: 'Victory' }).locator(':focus'),
  ).toHaveCount(1)
  await expect(page.getByText(/Dragon is defeated/)).toBeVisible()

  // Undo on the end screen takes the winning blow back.
  await press(page, page.getByRole('button', { name: 'Undo' }))
  await expect(damage).toBeEnabled()

  // Now lose instead: the torch runs down to the skull.
  for (
    let i = 0;
    i < 40 && !(await page.getByRole('alertdialog', { name: 'Defeat' }).isVisible());
    i++
  ) {
    if (await alert.isVisible()) await handleAlert(page, alert)
    else await press(page, endTurn)
  }
  const defeat = page.getByRole('alertdialog', { name: 'Defeat' })
  await expect(defeat).toBeVisible()
  await press(page, defeat.getByRole('button', { name: 'See the result' }))
  await expect(page.getByRole('heading', { level: 2, name: 'Defeat' })).toBeVisible()

  // The result survives a reload, and the history has the game.
  await page.reload()
  await expect(page.getByRole('heading', { level: 2, name: 'Defeat' })).toBeVisible()
  // Menus move with the arrow keys, not Tab.
  await press(page, page.getByRole('button', { name: 'Menu' }))
  await expect(page.getByRole('menu')).toBeVisible()
  // Radix moves the focus on a timer, so wait for each step.
  for (const item of ['Setup', 'Game', 'End', 'Settings', 'History']) {
    if (item !== 'Setup') await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitemradio', { name: item })).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: 'History' })).toBeVisible()
})

test('dialogs give the focus back to where the user was', async ({ page }) => {
  await openFresh(page)
  await startTwoHeroGame(page)

  // A picker returns to its button.
  const appears = page.getByRole('button', { name: 'Minion appears' })
  await press(page, appears)
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(appears).toBeFocused()

  // A confirm dialog opened from the menu returns to the menu button.
  const menu = page.getByRole('button', { name: 'Menu' })
  await press(page, menu)
  const newGame = page.getByRole('menuitem', { name: 'New game' })
  // End jumps to the last item.
  await page.keyboard.press('End')
  await expect(newGame).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(menu).toBeFocused()
})

test('a button that takes itself away hands the focus on', async ({ page }) => {
  await openFresh(page)
  await startTwoHeroGame(page)

  // The killing −1 disappears: focus moves to "Remove card", then to "Minion appears".
  const appears = page.getByRole('button', { name: 'Minion appears' })
  await press(page, appears)
  await press(page, page.getByRole('dialog').getByRole('button', { name: /^Ogre/ }))
  const ogre = page.getByRole('region', { name: 'Minions' }).getByRole('region', { name: 'Ogre' })
  for (let i = 0; i < 6; i++) await press(page, ogre.getByRole('button', { name: '−1 Health' }))
  const remove = ogre.getByRole('button', { name: 'Remove card: Ogre' })
  await expect(remove).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(appears).toBeFocused()

  // Killing a goblin takes its card away: the focus goes to "Goblin appears".
  const goblins = page.getByRole('region', { name: 'Goblins' })
  const goblinAppears = goblins.getByRole('button', { name: /Goblin appears/ })
  await press(page, goblinAppears)
  await press(page, page.getByRole('dialog').getByRole('button', { name: 'Boomy' }))
  await press(page, goblins.getByRole('button', { name: /^Kill goblin 1/ }))
  await expect(goblinAppears).toBeFocused()
})

test('dismissing an event alert returns the focus to End turn', async ({ page }) => {
  await openFresh(page)
  await startTwoHeroGame(page)
  const endTurn = page.getByRole('button', { name: 'End turn' })
  const alert = page.getByRole('alertdialog')
  while (!(await alert.isVisible())) await press(page, endTurn)
  // The card takes the focus, so a second Enter can't end another turn behind it.
  await expect(alert.getByRole('button').first()).toBeFocused()
  const boomy = alert.getByRole('button', { name: 'Boomy' })
  await press(
    page,
    (await boomy.isVisible()) ? boomy : alert.getByRole('button', { name: 'Got it' }),
  )
  await expect(alert).toBeHidden()
  await expect(endTurn).toBeFocused()
})

test('a screen change puts the focus on the new screen heading', async ({ page }) => {
  await openFresh(page)
  await startTwoHeroGame(page)
  await expect(page.getByRole('heading', { level: 2, name: 'Game' })).toBeFocused()
})
