import { changeHeroHealth, exhaustDungeon, playTime } from '@/game'

const SETUP = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }
const MINUTE = 60_000

let visibility: DocumentVisibilityState = 'visible'

function setVisibility(state: DocumentVisibilityState) {
  visibility = state
  document.dispatchEvent(new Event('visibilitychange'))
}

/** Loads the stores fresh, like a page load reading localStorage. */
async function load() {
  vi.resetModules()
  const game = await import('./game')
  const history = await import('./history')
  const clock = await import('./playClock')
  await import('./ui')
  return { ...game, ...history, ...clock }
}

/** Ends the game the way the torch would, at the current (fake) time. */
function endGame(stores: Awaited<ReturnType<typeof load>>) {
  stores.useGameStore.getState().apply((g) => exhaustDungeon(g, { now: Date.now() }))
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 })
  visibility = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
})

let unwatch: (() => void) | null = null

afterEach(() => {
  unwatch?.()
  unwatch = null
  vi.useRealTimers()
  vi.restoreAllMocks()
  localStorage.clear()
})

async function loadWatched() {
  unwatch?.()
  const stores = await load()
  unwatch = stores.unwatchPlayClock
  return stores
}

describe('play clock (#22)', () => {
  it('counts only the time the app is visible', async () => {
    const stores = await loadWatched()
    stores.useGameStore.getState().startGame(SETUP)
    vi.advanceTimersByTime(10 * MINUTE)
    setVisibility('hidden')
    vi.advanceTimersByTime(8 * 60 * MINUTE) // closed overnight
    setVisibility('visible')
    vi.advanceTimersByTime(5 * MINUTE)
    endGame(stores)

    const [entry] = stores.useHistoryStore.getState().games
    expect(entry?.activeMs).toBe(15 * MINUTE)
    expect(entry && playTime(entry)).toBe(15 * MINUTE)
  })

  it('stops when the game ends and goes on after Undo takes it back into play', async () => {
    const stores = await loadWatched()
    stores.useGameStore.getState().startGame(SETUP)
    vi.advanceTimersByTime(10 * MINUTE)
    endGame(stores)
    vi.advanceTimersByTime(30 * MINUTE) // looking at the result
    expect(stores.activePlayTime(stores.useGameStore.getState().game!.id)).toBe(10 * MINUTE)

    stores.undo()
    vi.advanceTimersByTime(2 * MINUTE)
    endGame(stores)
    expect(stores.useHistoryStore.getState().games[0]?.activeMs).toBe(12 * MINUTE)
  })

  it('Undo never takes play time back', async () => {
    const stores = await loadWatched()
    stores.useGameStore.getState().startGame(SETUP)
    vi.advanceTimersByTime(5 * MINUTE)
    stores.useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    vi.advanceTimersByTime(5 * MINUTE)
    stores.undo()
    vi.advanceTimersByTime(5 * MINUTE)
    endGame(stores)
    expect(stores.useHistoryStore.getState().games[0]?.activeMs).toBe(15 * MINUTE)
  })

  it('keeps the time across a reload and starts from zero for a new game', async () => {
    let stores = await loadWatched()
    stores.useGameStore.getState().startGame(SETUP)
    const firstId = stores.useGameStore.getState().game!.id
    vi.advanceTimersByTime(7 * MINUTE)

    // The page is closed for an hour, then opened again.
    stores.unwatchPlayClock()
    vi.advanceTimersByTime(60 * MINUTE)
    stores = await loadWatched()
    vi.advanceTimersByTime(3 * MINUTE)
    expect(stores.activePlayTime(firstId)).toBe(10 * MINUTE)

    stores.useGameStore.getState().clearGame()
    stores.useGameStore.getState().startGame(SETUP)
    vi.advanceTimersByTime(MINUTE)
    expect(stores.activePlayTime(stores.useGameStore.getState().game!.id)).toBe(MINUTE)
  })

  it('a game saved before the clock existed keeps wall-clock play time', async () => {
    let stores = await loadWatched()
    stores.useGameStore.getState().startGame(SETUP)
    stores.unwatchPlayClock()
    localStorage.removeItem(stores.PLAY_CLOCK_STORAGE_KEY)

    stores = await loadWatched()
    vi.advanceTimersByTime(20 * MINUTE)
    endGame(stores)
    const [entry] = stores.useHistoryStore.getState().games
    expect(entry && 'activeMs' in entry).toBe(false)
    expect(entry && playTime(entry)).toBe(20 * MINUTE)
  })
})
