import type { ReactNode } from 'react'

import {
  AltarIcon,
  DefenseIcon,
  DieIcon,
  EnemyActionIcon,
  FocusIcon,
  GoblinIcon,
  HeartIcon,
  SkullIcon,
  SpeedIcon,
  TorchIcon,
} from '@/components/icons/icons'
import { Panel } from '@/components/theme/Panel'
import {
  BOSSES,
  GOBLINS,
  HEROES,
  LOOT,
  MINIONS,
  SPELLS,
  TORCH_LAYOUTS,
  type GameName,
  type TorchLayout,
  type TorchSpace,
} from '@/data'
import { getLocale } from '@/i18n/locale'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

/** Dev-only preview of src/data (#5), shown on the styleguide. */
export function GameDataPreview() {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">{m.styleguide_data_intro()}</p>

      {([1, 2] as const).map((act) => (
        <TorchTrack key={act} layout={TORCH_LAYOUTS[act]} />
      ))}

      <Group title={m.styleguide_data_heroes()} count={HEROES.length}>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {HEROES.map((hero) => (
            <li key={hero.id} className="flex flex-col gap-1 rounded-lg tk-stone p-3">
              <span className="font-banner text-xl font-bold uppercase">
                <Name name={hero.name} />
              </span>
              <span className="text-parchment-200 text-sm">
                <Name name={hero.title} />
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stat icon={<HeartIcon />} label={m.icon_health()} value={hero.stats.health} />
                <Stat icon={<FocusIcon />} label={m.icon_focus()} value={hero.stats.focus} />
                <Stat icon={<SpeedIcon />} label={m.icon_speed()} value={hero.stats.speed} />
                <Stat icon={<DefenseIcon />} label={m.icon_defense()} value={hero.stats.defense} />
              </span>
              <span className="flex flex-wrap items-center gap-x-3">
                <Stat
                  icon={<DieIcon kind="str" />}
                  label={m.icon_die_str()}
                  value={hero.stats.dice.str}
                />
                <Stat
                  icon={<DieIcon kind="agi" />}
                  label={m.icon_die_agi()}
                  value={hero.stats.dice.agi}
                />
                <Stat
                  icon={<DieIcon kind="int" />}
                  label={m.icon_die_int()}
                  value={hero.stats.dice.int}
                />
              </span>
              <span className="text-sm">
                ★ <Name name={hero.ability.name} /> ·{' '}
                {hero.matEntries.map((entry, i) => (
                  <span key={i}>
                    {i > 0 && ' · '}
                    <Name name={entry.name} />
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Group>

      <Group title={m.styleguide_data_bosses()} count={BOSSES.length}>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {BOSSES.map((boss) => (
            <li key={boss.id} className="flex flex-col gap-1 rounded-lg tk-stone p-3">
              <span className="font-banner text-xl font-bold uppercase">
                <Name name={boss.name} />
              </span>
              <span className="flex flex-wrap items-center gap-x-3">
                <Stat icon={<SpeedIcon />} label={m.icon_speed()} value={boss.speed} />
                <Stat icon={<DefenseIcon />} label={m.icon_defense()} value={boss.defense} />
                <Stat
                  icon={<AltarIcon />}
                  label={m.styleguide_data_altars()}
                  value={boss.altars.join(', ')}
                />
              </span>
              <span className="text-sm">
                <EnemyActionIcon className="inline size-5 align-text-bottom" />{' '}
                <Name name={boss.enemyAction.name} />: {localized(boss.enemyAction.effect)}
              </span>
              <span className="text-sm">
                <TorchIcon className="inline size-5 align-text-bottom" />{' '}
                <Name name={boss.torchDie.name} />: {localized(boss.torchDie.effect)}
              </span>
            </li>
          ))}
        </ul>
      </Group>

      <Group title={m.styleguide_data_minions()} count={MINIONS.length}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {MINIONS.map((minion) => (
            <li
              key={minion.id}
              className="flex flex-wrap items-center gap-x-3 rounded-lg tk-stone p-2"
            >
              <span className="mr-auto font-semibold">
                <Name name={minion.name} />
              </span>
              <Stat icon={<HeartIcon />} label={m.icon_health()} value={minion.health} />
              <Stat icon={<DefenseIcon />} label={m.icon_defense()} value={minion.defense} />
              <Stat icon={<SpeedIcon />} label={m.icon_speed()} value={minion.speed} />
            </li>
          ))}
        </ul>
      </Group>

      <Group title={m.styleguide_data_goblins()} count={GOBLINS.length}>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {GOBLINS.map((goblin) => (
            <li key={goblin.id} className="flex items-center gap-2 rounded-lg tk-stone p-2">
              <GoblinIcon className="size-8 shrink-0" color={`var(--goblin-${goblin.slot})`} />
              <span className="font-banner text-xl font-bold">{goblin.slot}</span>
              <span className="mr-auto font-semibold">
                <Name name={goblin.name} />
              </span>
              <Stat icon={<DefenseIcon />} label={m.icon_defense()} value={goblin.defense} />
            </li>
          ))}
        </ul>
      </Group>

      <Group title={m.styleguide_data_loot()} count={LOOT.length}>
        <NameList names={LOOT.map((card) => ({ id: card.id, name: card.name }))} />
      </Group>

      <Group title={m.styleguide_data_spells()} count={SPELLS.length}>
        <NameList names={SPELLS.map((spell) => ({ id: spell.id, name: spell.name }))} />
      </Group>
    </div>
  )
}

function TorchTrack({ layout }: { layout: TorchLayout }) {
  return (
    <Panel variant="stone" title={localized(layout.name)} titleTone="red">
      <ol
        className="grid grid-cols-8 gap-1 sm:gap-2"
        aria-label={`${localized(layout.name)}: ${layout.spaces.length}`}
      >
        {layout.spaces.map((space) => (
          <TorchCell key={space.index} space={space} />
        ))}
      </ol>
    </Panel>
  )
}

const SPACE_LABEL: Record<TorchSpace['type'], () => string> = {
  blank: () => m.styleguide_data_space_blank(),
  goblin: () => m.icon_goblin(),
  enemy: () => m.icon_enemy_action(),
  skull: () => m.icon_skull(),
}

function TorchCell({ space }: { space: TorchSpace }) {
  const starts = space.startFor.map((count) => m.styleguide_data_start({ count }))
  return (
    <li
      className={`relative flex aspect-square flex-col items-center justify-center rounded-md border-2 border-stone-950 ${
        space.type === 'skull' ? 'bg-banner-red' : 'bg-stone-700'
      } ${space.startFor.length > 0 ? 'ring-2 ring-torch-300' : ''}`}
      style={{ gridRow: space.row + 1, gridColumn: space.column + 1 }}
      aria-label={[`${space.index}: ${SPACE_LABEL[space.type]()}`, ...starts].join(', ')}
    >
      <span className="text-parchment-200 absolute top-0.5 left-1 text-xs" aria-hidden>
        {space.index}
      </span>
      {space.type === 'goblin' && <GoblinIcon className="size-1/2" />}
      {space.type === 'enemy' && <EnemyActionIcon className="size-1/2" />}
      {space.type === 'skull' && <SkullIcon className="size-1/2" />}
      {space.startFor.length > 0 && (
        <span
          className="absolute right-1 bottom-0.5 font-banner text-sm font-bold text-torch-300"
          aria-hidden
        >
          ▶{space.startFor.join('/')}
        </span>
      )}
    </li>
  )
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-xl font-bold text-torch-300">
        {title} <span className="text-parchment-200 font-banner">({count})</span>
      </h4>
      {children}
    </section>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: number | string }) {
  return (
    <span className="flex items-center gap-1 [&_svg]:size-5" title={label}>
      {icon}
      <span className="sr-only">{label}</span>
      <span className="font-banner text-lg font-bold">{value}</span>
    </span>
  )
}

function NameList({ names }: { names: { id: string; name: GameName }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {names.map(({ id, name }) => (
        <li key={id} className="rounded-md tk-stone px-2 py-1 text-sm">
          <Name name={name} />
        </li>
      ))}
    </ul>
  )
}

/** A game name; in German, unconfirmed guesses get a dotted underline and a "?". */
function Name({ name }: { name: GameName }) {
  const unverified = getLocale() === 'de' && !name.deVerified
  if (!unverified) return <>{localized(name)}</>
  return (
    <span
      className="underline decoration-dotted underline-offset-4"
      title={m.styleguide_data_unverified()}
    >
      {localized(name)}
      <sup aria-hidden>?</sup>
      <span className="sr-only"> ({m.styleguide_data_unverified()})</span>
    </span>
  )
}
