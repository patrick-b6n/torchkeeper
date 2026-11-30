import {
  changeHeroHealth,
  dismissAlert,
  exhaustDungeon,
  FINISHED_GAME_SCHEMA_VERSION,
} from '@/game'

const SETUP = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }
const NOW = { now: 5000 }

/** Loads the stores fresh, like a page load reading localStorage. */
async function load() {
  vi.resetModules()
  const game = await import('./game')
  const history = await import('./history')
  const ui = await import('./ui')
  return { ...game, ...history, ...ui }
}

function saved(key: string): unknown {
  const raw = localStorage.getItem(key)
  return raw === null ? null : JSON.parse(raw)
}

afterEach(() => {
  localStorage.clear()
})

describe('history store', () => {
  it('records a finished game once, under its own key, outside the undo history', async () => {
    const { useGameStore, useHistoryStore, PAST_GAMES_STORAGE_KEY } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    expect(useHistoryStore.getState().games).toEqual([])

    useGameStore.getState().apply((g) => exhaustDungeon(g, NOW))
    const { games } = useHistoryStore.getState()
    expect(games).toHaveLength(1)
    expect(games[0]).toMatchObject({ result: 'defeat', cause: 'exhausted' })
    expect(games[0]?.heroes[0]?.damageTaken).toBe(2)
    expect(saved(PAST_GAMES_STORAGE_KEY)).toEqual({
      state: { games },
      version: FINISHED_GAME_SCHEMA_VERSION,
    })
    // The undo snapshots only hold the game.
    for (const s of useGameStore.temporal.getState().pastStates) {
      expect(Object.keys(s)).toEqual(['game'])
    }
  })

  it('Undo from the end screen resumes the game and leaves no duplicate entry', async () => {
    const { useGameStore, useHistoryStore, useUiStore, undo } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => exhaustDungeon(g, NOW))
    useUiStore.getState().setView('end')
    expect(useHistoryStore.getState().games).toHaveLength(1)

    undo()
    expect(useGameStore.getState().game?.status).toBe('playing')
    expect(useUiStore.getState().view).toBe('game')
    expect(useHistoryStore.getState().games).toEqual([])

    // Ending it again writes one entry, with the new result.
    useGameStore.getState().apply((g) => exhaustDungeon(g, { now: 9000 }))
    expect(useHistoryStore.getState().games).toHaveLength(1)
    expect(useHistoryStore.getState().games[0]?.endedAt).toBe(9000)
  })

  it('a quiet alert dismissal on a finished game does not add an entry', async () => {
    const { useGameStore, useHistoryStore } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => ({
      ...g,
      status: 'defeat',
      defeatCause: 'torch',
      endedAt: 5000,
      alerts: [{ id: 99, kind: 'defeat', space: 20 }],
    }))
    useGameStore.getState().applyQuietly((g) => dismissAlert(g, 99))
    expect(useHistoryStore.getState().games).toHaveLength(1)
  })

  it('keeps finished games through New game and a reload, newest first', async () => {
    let stores = await load()
    stores.useGameStore.getState().startGame(SETUP)
    stores.useGameStore.getState().apply((g) => exhaustDungeon(g, { now: 2000 }))
    stores.useGameStore.getState().clearGame()
    stores.useGameStore.getState().startGame(SETUP)
    stores.useGameStore.getState().apply((g) => exhaustDungeon(g, { now: 3000 }))

    stores = await load()
    expect(stores.useHistoryStore.getState().games.map((g) => g.endedAt)).toEqual([3000, 2000])
    // Reloading on the end screen does not record the shown game again.
    expect(stores.useUiStore.getState().view).toBe('end')
  })

  it('does not record a game abandoned with New game', async () => {
    const { useGameStore, useHistoryStore } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    useGameStore.getState().clearGame()
    expect(useHistoryStore.getState().games).toEqual([])
  })

  it('Clear history empties it and its saved key', async () => {
    const { useGameStore, useHistoryStore, PAST_GAMES_STORAGE_KEY } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => exhaustDungeon(g, NOW))
    useHistoryStore.getState().clear()
    expect(useHistoryStore.getState().games).toEqual([])
    expect(saved(PAST_GAMES_STORAGE_KEY)).toMatchObject({ state: { games: [] } })
  })

  it('Clear history on the end screen stays cleared through changes and a reload', async () => {
    let stores = await load()
    stores.useGameStore.getState().startGame(SETUP)
    stores.useGameStore.getState().apply((g) => exhaustDungeon(g, NOW))
    stores.useHistoryStore.getState().clear()
    stores.useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    expect(stores.useHistoryStore.getState().games).toEqual([])

    stores = await load()
    expect(stores.useHistoryStore.getState().games).toEqual([])
  })

  it("a finished game's entry follows changes made after the end", async () => {
    const { useGameStore, useHistoryStore } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => exhaustDungeon(g, NOW))
    useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    expect(useHistoryStore.getState().games).toHaveLength(1)
    expect(useHistoryStore.getState().games[0]?.heroes[0]?.damageTaken).toBe(1)
  })

  it('drops broken entries and saves from a newer version', async () => {
    const { PAST_GAMES_STORAGE_KEY } = await load()
    localStorage.setItem(
      PAST_GAMES_STORAGE_KEY,
      JSON.stringify({ state: { games: [{ id: 'broken' }] }, version: 1 }),
    )
    let { useHistoryStore } = await load()
    expect(useHistoryStore.getState().games).toEqual([])

    localStorage.setItem(
      PAST_GAMES_STORAGE_KEY,
      JSON.stringify({ state: { games: [] }, version: FINISHED_GAME_SCHEMA_VERSION + 1 }),
    )
    ;({ useHistoryStore } = await load())
    expect(useHistoryStore.getState().games).toEqual([])
  })
})
