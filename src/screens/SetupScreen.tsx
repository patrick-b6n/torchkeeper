import { useId, useState } from 'react'

import { NewGameButton } from '@/components/game/GameControls'
import { NAME_MAX_LENGTH } from '@/components/setup/customHero'
import { HeroCard } from '@/components/setup/HeroCard'
import { choiceInfo } from '@/components/setup/heroInfo'
import { HeroPicker } from '@/components/setup/HeroPicker'
import { TextField } from '@/components/setup/TextField'
import type { BannerTone } from '@/components/theme/Banner'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { heroById, HERO_COUNTS, SOLO_HERO_COUNT, type HeroCount } from '@/data'
import type { Game, HeroState } from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGame, useGameStore } from '@/store/game'
import {
  draftOf,
  missingSeats,
  takenHeroes,
  toGameSetup,
  useSetupStore,
  type SeatDraft,
} from '@/store/setup'
import { initialView, useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

/** Each seat gets its own banner colour, like the coloured hero bands on the table. */
const SEAT_TONES: readonly BannerTone[] = ['purple', 'green', 'ochre', 'blue']

/** The start screen: Continue / New game when a game is saved, otherwise the setup form. */
export function SetupScreen() {
  const game = useGame()
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 pt-8">
      <h2 id="screen-title" className="sr-only">
        {SCREEN_LABELS.setup()}
      </h2>
      {game ? <SavedGame game={game} /> : <SetupForm />}
    </div>
  )
}

function heroName(hero: HeroState): string {
  if (hero.custom) return hero.custom.name
  const data = hero.heroId ? heroById(hero.heroId) : undefined
  return data ? localized(data.name) : ''
}

function SavedGame({ game }: { game: Game }) {
  const setView = useUiStore((s) => s.setView)
  const names = game.heroes.map((h) =>
    h.playerName ? `${heroName(h)} (${h.playerName})` : heroName(h),
  )
  const titleId = useId()
  return (
    <Panel
      title={<span id={titleId}>{m.setup_saved_title()}</span>}
      aria-labelledby={titleId}
      className="mx-auto w-full max-w-2xl gap-4 p-6 pt-10"
    >
      <p className="text-lg text-ink">
        {m.setup_saved_body({ count: game.heroCount, act: game.act })}
      </p>
      <ul className="list-inside list-disc text-lg text-ink">
        {names.map((name, i) => (
          <li key={i}>{name}</li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={() => setView(initialView(game))}>
          {m.setup_continue()}
        </Button>
        <NewGameButton variant="wood" className="min-h-16 flex-1 text-xl" />
      </div>
    </Panel>
  )
}

function SetupForm() {
  const state = useSetupStore()
  const draft = draftOf(state)
  const startGame = useGameStore((s) => s.startGame)
  const setView = useUiStore((s) => s.setView)
  const taken = takenHeroes(draft)
  const missing = missingSeats(draft)
  const setup = toGameSetup(draft)
  const hintId = useId()

  return (
    <>
      <HeroCountPicker value={state.heroCount} onChange={state.setHeroCount} />
      <ul aria-label={m.setup_seats()} className="grid gap-x-4 gap-y-8 pt-2 md:grid-cols-2">
        {draft.seats.slice(0, draft.heroCount).map((seat, i) => (
          <li key={i} className="flex">
            <SeatPanel index={i} seat={seat} taken={taken} />
          </li>
        ))}
      </ul>
      <div className="flex flex-col items-stretch gap-2 sm:items-center">
        <Button
          size="lg"
          className="min-w-64 text-2xl"
          disabled={!setup}
          aria-describedby={setup ? undefined : hintId}
          onClick={() => {
            if (!setup) return
            startGame(setup)
            state.reset()
            setView('game')
          }}
        >
          {m.setup_start()}
        </Button>
        {!setup && (
          <p id={hintId} className="text-center text-lg text-parchment-100">
            {m.setup_missing({ seats: missing.map((s) => s + 1).join(', ') })}
          </p>
        )}
      </div>
    </>
  )
}

function HeroCountPicker({
  value,
  onChange,
}: {
  value: HeroCount
  onChange: (count: HeroCount) => void
}) {
  return (
    <Panel variant="stone" className="p-4">
      <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
        <legend className="mb-2 font-banner text-2xl font-bold tracking-wide text-parchment-50 uppercase">
          {m.setup_hero_count()}
        </legend>
        <div className="grid grid-cols-3 gap-3 sm:flex">
          {HERO_COUNTS.map((count) => (
            <Button
              key={count}
              variant={count === value ? 'default' : 'outline'}
              aria-pressed={count === value}
              className="text-2xl sm:min-w-40"
              onClick={() => onChange(count)}
            >
              {m.setup_heroes({ count })}
            </Button>
          ))}
        </div>
        <p className="text-parchment-100">{m.setup_solo_hint({ count: SOLO_HERO_COUNT })}</p>
      </fieldset>
    </Panel>
  )
}

function SeatPanel({
  index,
  seat,
  taken,
}: {
  index: number
  seat: SeatDraft
  taken: ReadonlyMap<string, number>
}) {
  const [open, setOpen] = useState(false)
  const chooseHero = useSetupStore((s) => s.chooseHero)
  const chooseCustom = useSetupStore((s) => s.chooseCustom)
  const setPlayerName = useSetupStore((s) => s.setPlayerName)
  const info = seat.choice ? choiceInfo(seat.choice) : null
  const titleId = useId()

  return (
    <Panel
      title={<span id={titleId}>{m.setup_seat({ seat: index + 1 })}</span>}
      titleTone={SEAT_TONES[index]}
      aria-labelledby={titleId}
      className="w-full gap-4 p-4 pt-10"
    >
      <div
        className={cn(
          'flex min-h-20 items-center rounded-md border-2 border-dashed border-wood-900/40 p-2',
          info && 'border-solid bg-parchment-50/50',
        )}
      >
        {info ? (
          <HeroCard hero={info} />
        ) : (
          <span className="px-2 text-lg text-ink-muted">{m.setup_no_hero()}</span>
        )}
      </div>
      <Button variant={info ? 'wood' : 'default'} onClick={() => setOpen(true)}>
        {info ? m.setup_change_hero() : m.setup_choose_hero()}
      </Button>
      <TextField
        label={m.setup_player_name()}
        note={m.setup_optional()}
        value={seat.playerName}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="off"
        onChange={(name) => setPlayerName(index, name)}
      />
      <HeroPicker
        open={open}
        onOpenChange={setOpen}
        seat={index}
        current={seat.choice}
        taken={taken}
        onChooseHero={(heroId) => chooseHero(index, heroId)}
        onChooseCustom={(custom) => chooseCustom(index, custom)}
      />
    </Panel>
  )
}
