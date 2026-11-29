import { useState, type ReactNode } from 'react'

import {
  DefenseIcon,
  EnemyActionIcon,
  FocusIcon,
  GoblinIcon,
  HandSlotIcon,
  HeartIcon,
  SpeedIcon,
  SpellSlotIcon,
  TorchIcon,
} from '@/components/icons/icons'
import { ICON_NAMES, ICONS } from '@/components/icons/registry'
import { AlertCard } from '@/components/theme/AlertCard'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Banner, type BannerTone } from '@/components/theme/Banner'
import { ConfirmDialog } from '@/components/theme/ConfirmDialog'
import { Counter } from '@/components/theme/Counter'
import { IconBadge } from '@/components/theme/IconBadge'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { m } from '@/paraglide/messages'

import { GameDataPreview } from './GameDataPreview'

/** Dev-only: every theme component and icon (#4). Not included in production builds. */
export default function Styleguide() {
  const [health, setHealth] = useState(6)
  const [focus, setFocus] = useState(2)
  const [rounds, setRounds] = useState(0)
  const [alertOpen, setAlertOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <section aria-labelledby="screen-title" className="flex flex-col gap-10 p-4 pb-16">
      <header className="flex flex-col gap-2">
        <h2 id="screen-title" className="text-3xl font-black text-torch-300">
          {m.screen_styleguide()}
        </h2>
        <p className="text-muted-foreground">{m.styleguide_intro()}</p>
      </header>

      <Section title={m.styleguide_colors()}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
          {SWATCHES.map((name) => (
            <figure key={name} className="flex items-center gap-2">
              <span
                className="size-10 shrink-0 rounded-md border-2 border-stone-950"
                style={{ background: `var(--${name})` }}
              />
              <figcaption className="font-mono text-xs break-all">--{name}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title={m.styleguide_type()}>
        <p className="font-display text-4xl font-black text-torch-300">
          {m.styleguide_type_display()}
        </p>
        <Banner tone="red" className="self-start text-2xl">
          {m.styleguide_type_display()}
        </Banner>
        <p className="max-w-prose">{m.styleguide_type_body()}</p>
      </Section>

      <Section title={m.styleguide_icons()}>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
          {ICON_NAMES.map((name) => {
            const { Icon, label } = ICONS[name]
            return (
              <li key={name} className="flex flex-col items-center gap-2 rounded-lg tk-stone p-3">
                <Icon className="size-12" />
                <span className="text-center text-sm font-semibold [overflow-wrap:anywhere] hyphens-auto">
                  {label()}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          {(['goblin1', 'goblin2', 'goblin3', 'goblin4'] as const).map((g, i) => (
            <span key={g} className="flex items-center gap-1 rounded-lg tk-stone p-2">
              <GoblinIcon className="size-10" color={`var(--goblin-${i + 1})`} />
              <span className="font-banner text-2xl font-bold">{i + 1}</span>
            </span>
          ))}
        </div>
      </Section>

      <Section title={m.styleguide_badges()}>
        <div className="flex flex-wrap items-center gap-5">
          <IconBadge
            shape="shield"
            color="var(--hero-blue)"
            value={3}
            label={`${m.icon_defense()} 3`}
          >
            <DefenseIcon />
          </IconBadge>
          <IconBadge
            shape="hexagon"
            color="var(--hero-green)"
            value={2}
            label={`${m.icon_speed()} 2`}
          >
            <SpeedIcon />
          </IconBadge>
          <IconBadge
            shape="diamond"
            color="var(--banner-ochre)"
            value={5}
            label={`${m.icon_focus()} 5`}
          >
            <FocusIcon />
          </IconBadge>
          <IconBadge shape="circle" color="var(--hero-purple)" label={m.icon_slot_spell()}>
            <SpellSlotIcon />
          </IconBadge>
          <IconBadge shape="hexagon" color="var(--stone-700)" label={m.icon_slot_hand()}>
            <HandSlotIcon />
          </IconBadge>
          <IconBadge
            shape="diamond"
            color="var(--health-dark)"
            value={8}
            label={`${m.icon_health()} 8`}
          >
            <HeartIcon />
          </IconBadge>
        </div>
      </Section>

      <Section title={m.styleguide_banners()}>
        <div className="flex flex-wrap gap-3">
          {BANNER_TONES.map((tone) => (
            <Banner key={tone} tone={tone}>
              {tone}
            </Banner>
          ))}
        </div>
      </Section>

      <Section title={m.styleguide_buttons()}>
        <div className="flex flex-wrap items-center gap-3">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
          <Button size="lg">
            <TorchIcon /> lg
          </Button>
          <Button size="icon" aria-label={m.icon_torch()}>
            <TorchIcon />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled>{m.styleguide_disabled()}</Button>
          <Button variant="secondary" disabled>
            {m.styleguide_disabled()}
          </Button>
        </div>
      </Section>

      <Section title={m.styleguide_panels()}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Panel title="parchment">
            <p>{m.styleguide_panel_body()}</p>
            <Button variant="wood">wood</Button>
          </Panel>
          <Panel variant="stone" title="stone" titleTone="ochre">
            <p>{m.styleguide_panel_body()}</p>
          </Panel>
          <Panel variant="wood" title="wood" titleTone="blue">
            <p>{m.styleguide_panel_body()}</p>
          </Panel>
          <Panel framed title={m.styleguide_panel_framed()} titleTone="green">
            <p>{m.styleguide_panel_body()}</p>
          </Panel>
        </div>
      </Section>

      <Section title={m.styleguide_counters()}>
        <Panel className="grid gap-6 md:grid-cols-3">
          <Counter
            label={m.icon_health()}
            icon={<HeartIcon />}
            tone="health"
            value={health}
            max={8}
            showTrack
            onChange={setHealth}
          />
          <Counter
            label={m.icon_focus()}
            icon={<FocusIcon />}
            tone="focus"
            value={focus}
            max={5}
            showTrack
            onChange={setFocus}
          />
          <Counter
            label={m.counter_rounds()}
            icon={<TorchIcon />}
            tone="torch"
            value={rounds}
            onChange={setRounds}
          />
        </Panel>
      </Section>

      <Section title={m.styleguide_alerts()}>
        <Button variant="destructive" className="self-start" onClick={() => setAlertOpen(true)}>
          <EnemyActionIcon /> {m.styleguide_open_alert()}
        </Button>
        <AlertCard
          open={alertOpen}
          title={m.styleguide_alert_title()}
          icon={<GoblinIcon color="var(--goblin-1)" />}
          onDismiss={() => setAlertOpen(false)}
        >
          {m.styleguide_alert_body()}
        </AlertCard>
        <Button variant="outline" className="self-start" onClick={() => setConfirmOpen(true)}>
          {m.styleguide_open_confirm()}
        </Button>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={m.game_new_confirm_title()}
          confirmLabel={m.game_new_confirm_action()}
          tone="destructive"
          onConfirm={() => setConfirmOpen(false)}
        >
          {m.game_new_confirm_body()}
        </ConfirmDialog>
      </Section>

      <Section title={m.styleguide_data()}>
        <GameDataPreview />
      </Section>

      <Section title={m.styleguide_art_slots()}>
        <p className="text-muted-foreground">{m.styleguide_art_hint()}</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4">
          {ART_SLOTS.map((name) => (
            <figure key={name} className="flex flex-col gap-1">
              <ArtSlot name={name} className="aspect-square rounded-xl border-2 border-stone-950" />
              <figcaption className="font-mono text-xs">{name}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </section>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h3 className="border-b border-torch-700/60 pb-1 text-2xl font-bold text-parchment-50">
        {title}
      </h3>
      {children}
    </section>
  )
}

const SWATCHES = [
  'stone-950',
  'stone-900',
  'stone-700',
  'parchment-100',
  'ink',
  'torch-300',
  'torch-500',
  'wood-700',
  'iron-700',
  'shadow-teal',
  'shadow-blue',
  'health',
  'focus',
  'str',
  'agi',
  'int',
  'banner-red',
  'banner-ochre',
  'hero-purple',
  'hero-green',
  'hero-ochre',
  'hero-blue',
  'goblin-1',
  'goblin-2',
  'goblin-3',
  'goblin-4',
] as const

const BANNER_TONES: BannerTone[] = ['red', 'ochre', 'purple', 'green', 'blue', 'stone']

const BUTTON_VARIANTS = [
  'default',
  'secondary',
  'outline',
  'destructive',
  'wood',
  'ghost',
  'link',
] as const

const ART_SLOTS = [
  'background',
  'panel-frame',
  'hero-sir-lanon',
  'hero-wyn',
  'minion-skeleton',
  'boss-dragon',
  'goblin-1',
  'goblin-2',
  'goblin-3',
  'goblin-4',
] as const
