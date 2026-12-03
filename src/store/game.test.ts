import {
  changeHeroHealth,
  changeMinionHealth,
  addMinion,
  GAME_SCHEMA_VERSION,
  nudgeTorch,
} from '@/game'

import type * as GameStoreModule from './game'

const SETUP = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

/** Loads the store module fresh, like a page load reading localStorage. */
async function load(): Promise<typeof GameStoreModule> {
  vi.resetModules()
  return import('./game')
}

function saved(key: string): unknown {
  const raw = localStorage.getItem(key)
  return raw === null ? null : JSON.parse(raw)
}

afterEach(() => {
  localStorage.clear()
})

describe('game store', () => {
  it('starts without a game or undo history', async () => {
    const { useGameStore } = await load()
    expect(useGameStore.getState().game).toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
  })

  it('starting a game saves it with an empty undo history', async () => {
    const { useGameStore, GAME_STORAGE_KEY } = await load()
    useGameStore.getState().startGame(SETUP)
    const { game } = useGameStore.getState()
    expect(game?.heroCount).toBe(2)
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
    expect(saved(GAME_STORAGE_KEY)).toEqual({ state: { game }, version: GAME_SCHEMA_VERSION })
  })

  it('records one undo step per action and undoes it', async () => {
    const { useGameStore, undo } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    const start = useGameStore.getState().game
    store.apply((g) => changeHeroHealth(g, 0, -1))
    store.apply((g) => changeHeroHealth(g, 0, -1))
    expect(useGameStore.getState().game?.heroes[0]?.health).toBe(6)
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(2)
    undo()
    undo()
    expect(useGameStore.getState().game).toEqual(start)
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(0)
    // Nothing left: undo is a no-op.
    undo()
    expect(useGameStore.getState().game).toEqual(start)
  })

  it('does not record a step when an action changes nothing (clamped)', async () => {
    const { useGameStore } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    store.apply((g) => changeHeroHealth(g, 0, 1))
    store.apply((g) => nudgeTorch(g, 1))
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(0)
  })

  it('undoes a compound action (minion kill) in one step', async () => {
    const { useGameStore, undo } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    store.apply((g) => ({ ...g, torch: 15 }))
    store.apply((g) => {
      const next = addMinion(g, { minionId: 'ogre' })
      return { ...next, minions: next.minions.map((x) => ({ ...x, health: 1 })) }
    })
    const before = useGameStore.getState().game
    store.apply((g) => changeMinionHealth(g, 0, -1))
    expect(useGameStore.getState().game).toMatchObject({ torch: 9, lairFilled: 1 })
    expect(useGameStore.getState().game?.minions[0]?.killed).toBe(true)
    undo()
    expect(useGameStore.getState().game).toEqual(before)
  })

  it('keeps at most 50 undo steps', async () => {
    const { useGameStore, UNDO_LIMIT, undo } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    for (let i = 0; i < 60; i++) store.apply((g) => ({ ...g, torch: g.torch === 7 ? 8 : 7 }))
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(UNDO_LIMIT)
    for (let i = 0; i < UNDO_LIMIT; i++) undo()
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(0)
  })

  it('quiet changes are not undo steps but survive undoing a later action', async () => {
    const { useGameStore, undo } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    store.apply((g) => ({ ...g, alerts: [{ id: 0, kind: 'goblin', space: 8 }], seq: 1 }))
    store.applyQuietly((g) => ({ ...g, alerts: [] }))
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(1)
    store.apply((g) => changeHeroHealth(g, 0, -1))
    undo()
    expect(useGameStore.getState().game?.alerts).toEqual([])
    undo()
    expect(useGameStore.getState().game?.alerts).toEqual([])
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(0)
  })

  it('ignores actions while there is no game', async () => {
    const { useGameStore } = await load()
    useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    expect(useGameStore.getState().game).toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
  })

  it('New game clears the game, its undo history and both saves', async () => {
    const { useGameStore, GAME_STORAGE_KEY, HISTORY_STORAGE_KEY } = await load()
    const store = useGameStore.getState()
    store.startGame(SETUP)
    store.apply((g) => changeHeroHealth(g, 0, -1))
    store.clearGame()
    expect(useGameStore.getState().game).toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
    expect(saved(GAME_STORAGE_KEY)).toMatchObject({ state: { game: null } })
    expect(saved(HISTORY_STORAGE_KEY)).toMatchObject({ state: { pastStates: [] } })
  })
})

describe('game store persistence', () => {
  it('a reload restores the exact game and undo history, and undo still works', async () => {
    const first = await load()
    const store = first.useGameStore.getState()
    store.startGame(SETUP)
    store.apply((g) => changeHeroHealth(g, 0, -1))
    store.apply((g) => nudgeTorch(g, -1))
    store.apply((g) => changeHeroHealth(g, 1, -1))
    first.undo()
    const game = first.useGameStore.getState().game
    const history = first.useGameStore.temporal.getState()
    const past = history.pastStates
    const future = history.futureStates

    const second = await load()
    expect(second.useGameStore).not.toBe(first.useGameStore)
    expect(second.useGameStore.getState().game).toEqual(game)
    expect(second.useGameStore.temporal.getState().pastStates).toEqual(past)
    expect(second.useGameStore.temporal.getState().futureStates).toEqual(future)

    second.undo()
    second.undo()
    expect(second.useGameStore.getState().game?.torch).toBe(7)
    expect(second.useGameStore.getState().game?.heroes[0]?.health).toBe(8)
    expect(second.useGameStore.temporal.getState().pastStates).toHaveLength(0)
  })

  it('every change is saved immediately, undo included', async () => {
    const { useGameStore, undo, GAME_STORAGE_KEY, HISTORY_STORAGE_KEY } = await load()
    useGameStore.getState().startGame(SETUP)
    useGameStore.getState().apply((g) => nudgeTorch(g, -1))
    expect(saved(GAME_STORAGE_KEY)).toMatchObject({ state: { game: { torch: 8 } } })
    expect(saved(HISTORY_STORAGE_KEY)).toMatchObject({
      state: { pastStates: [{ game: { torch: 7 } }] },
    })
    undo()
    expect(saved(GAME_STORAGE_KEY)).toMatchObject({ state: { game: { torch: 7 } } })
    expect(saved(HISTORY_STORAGE_KEY)).toMatchObject({ state: { pastStates: [] } })
  })

  it('drops a broken save instead of crashing', async () => {
    const { GAME_STORAGE_KEY, HISTORY_STORAGE_KEY } = await load()
    localStorage.setItem(GAME_STORAGE_KEY, '{"state":{"game":{"id":42}},"version":1}')
    localStorage.setItem(HISTORY_STORAGE_KEY, '{"state":{"pastStates":"nope"},"version":1}')
    const { useGameStore } = await load()
    expect(useGameStore.getState().game).toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
  })

  it('drops a save from a newer schema version', async () => {
    const first = await load()
    first.useGameStore.getState().startGame(SETUP)
    const raw = localStorage.getItem(first.GAME_STORAGE_KEY)!
    localStorage.setItem(
      first.GAME_STORAGE_KEY,
      raw.replace(`"version":${GAME_SCHEMA_VERSION}`, `"version":${GAME_SCHEMA_VERSION + 1}`),
    )
    const { useGameStore } = await load()
    expect(useGameStore.getState().game).toBeNull()
  })

  it('clears an undo history that belongs to another game', async () => {
    const first = await load()
    first.useGameStore.getState().startGame(SETUP)
    first.useGameStore.getState().apply((g) => nudgeTorch(g, -1))
    const history = localStorage.getItem(first.HISTORY_STORAGE_KEY)!
    first.useGameStore.getState().startGame(SETUP)
    localStorage.setItem(first.HISTORY_STORAGE_KEY, history)

    const { useGameStore } = await load()
    expect(useGameStore.getState().game).not.toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
  })
})
