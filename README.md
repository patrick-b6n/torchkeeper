# Torchkeeper – a Tiny Epic Dungeons companion

Torchkeeper is a client-only companion web app for the board game **Tiny Epic Dungeons**. It runs on one shared device at the table, with tablet landscape as the main layout and phone portrait fully supported.

**Live:** https://patrick-b6n.github.io/torchkeeper/ (installable as an app and works offline)

> **Disclaimer:** Torchkeeper is fan-made and **not affiliated with Gamelyn Games**. Tiny Epic Dungeons is a trademark of Gamelyn Games. This project uses no official artwork, scans or icons.

## Stack

Vite, React, TypeScript 7 (strict), pnpm, Tailwind CSS v4, shadcn/ui (Radix), Zustand with `persist` and `zundo`, Vitest with Testing Library, Playwright, and the oxc tools (oxlint with type-aware rules, oxfmt). There is no router and no backend: `App` switches between screens by state.

## Development

You need Node.js 24 or newer and pnpm.

| Command             | What it does                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| `pnpm install`      | Install dependencies                                                              |
| `pnpm dev`          | Start the dev server at http://localhost:5173                                     |
| `pnpm build`        | Type-check and build into `dist/`                                                 |
| `pnpm preview`      | Serve the production build                                                        |
| `pnpm typecheck`    | Type-check only                                                                   |
| `pnpm lint`         | Lint with oxlint (type-aware, warnings fail)                                      |
| `pnpm lint:fix`     | Lint and apply fixes                                                              |
| `pnpm format`       | Format with oxfmt                                                                 |
| `pnpm format:check` | Check formatting                                                                  |
| `pnpm i18n`         | Check the message files and compile them into `src/paraglide/`                    |
| `pnpm test`         | Run the unit tests once (Vitest)                                                  |
| `pnpm test:watch`   | Run the unit tests in watch mode                                                  |
| `pnpm test:e2e`     | Run the Playwright tests (run `pnpm exec playwright install chromium` once first) |

### Translations

The UI is in English and German, with [Paraglide JS](https://paraglidejs.com). Every UI string lives in `messages/en.json` and `messages/de.json` and is used as a typed function, e.g. `m.screen_setup()` from `@/paraglide/messages`. The compiled `src/paraglide/` folder is generated and not committed: `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm test` create it. Unknown keys fail the type check. A key that is missing from one language fails `pnpm i18n`, and therefore the build.

The language comes from a saved choice first, then the browser (German browsers get German), then English. Use `changeLocale()` from `@/i18n/locale` to switch: it updates the UI without a reload, saves the choice under `torchkeeper.locale` and keeps `<html lang>` in sync. Game data names use `{ en, de }` objects. Show them with `localized()` from `@/i18n/localized`.

### Theme and art slots

There is one dark, torchlit theme (no light mode). Its colour tokens are CSS variables in `src/index.css` and are available as Tailwind colours (`bg-parchment-100`, `text-torch-300`, `bg-goblin-2`, …). The display font is Cinzel Decorative, banners use Barlow Condensed and body text uses Geist. All fonts are bundled, so the app works offline. `src/theme/contrast.test.ts` checks the main text and background pairs against WCAG AA.

- Icons: `src/components/icons/` is the app's own flat SVG set. `ICONS` in `registry.ts` gives each icon a localized name. An icon is decorative unless you pass `title`.
- Components: `src/components/theme/` holds `Panel` (parchment, stone or wood, with an optional banner title and frame), `Banner`, `IconBadge`, `Counter` (±1 only), `AlertCard` (a modal that must be dismissed) and `ArtSlot`. `Button` has torchlit variants, and every size is at least 56px tall.
- **Art slots:** `<ArtSlot name="…" />` shows `public/art/<name>.webp` when that file exists and the CSS/SVG fallback otherwise. Slot names are `background`, `panel-frame`, `hero-<id>`, `minion-<id>`, `boss-<id>` and `goblin-1` … `goblin-4`. The list of existing files is built at build time (and is live in dev), so missing art never causes a 404.
- **Art prompts:** [`docs/art-prompts.md`](docs/art-prompts.md) has an image-generator prompt, size and file name for every slot, and the steps to convert and drop a picture in. A test fails if a slot is missing from it.
- In dev (`pnpm dev`) the nav has a **Styleguide** button that shows every component and icon. It is left out of production builds.

### Game data

`src/data/` holds the typed base-game data: heroes, loot, spells, minions, goblins, bosses,
both torch track layouts and rule constants (import from `@/data`). Every entry has a stable
`id`; names are `{ en, de, deVerified }` and effects are short summaries in our own words.
German names are guesses (`guess(...)`) unless confirmed from the German cards
(`verified(...)`). After changing names, run `pnpm data:checklist` to regenerate
`docs/german-names-checklist.md`; `pnpm test` fails while it is out of date. The dev-only
Styleguide shows the data under "Game data".

### Game state and undo

The rules are pure functions in `src/game/` (`(game, …) => game`, imported from `@/game`).
The Zustand store in `src/store/game.ts` holds the `Game` and saves it to localStorage
(`torchkeeper.game`) after every change; its undo history (last 50 actions, zundo) is saved
next to it (`torchkeeper.game.history`). Change the game only through
`useGameStore.getState().apply(fn)`: **one call is one undo step**, so put every side effect
of an action into the same rule function. `applyQuietly` changes without an undo step (for
acknowledgements such as dismissing an alert). Bump `GAME_SCHEMA_VERSION` and extend
`migrateGame` when the saved shape changes. In `pnpm dev`, the Game screen shows a store
sandbox with an "Act 2" stand-in for Enter the Lair and a JSON dump, until #13 replaces it.

### New game setup

`src/screens/SetupScreen.tsx` is the start screen. With a saved game it offers **Continue**
and **New game**; otherwise it shows the setup form: hero count (2–4, solo = 2), and per seat
a base hero (no duplicates) or a custom hero plus an optional player name. The draft lives in
`src/store/setup.ts` and is saved to `torchkeeper.setup`, so a reload mid-setup keeps it; it
is not part of the game or its undo history. **Start game** calls `startGame` and clears the
draft.

### Hero panels

`src/components/hero/` draws one panel per hero on the Game screen (`HeroArea`): the banner
("Sir Lanon by Anna" when a player name is set), art with the read-only stats and the class next
to it, Health and Focus counters (±1 only, with a numbered track) and **Rest** (+3 Health,
+5 Focus, one undo step, disabled when both are full). The ability is behind the round spell
button on the panel's top edge (`SpellButton`), which opens it in a modal. At 0 Health the panel shows **Unconscious** (red outline, skull and label)
without changing its height. The counters' own live regions are off; `HeroArea` announces each
change with the hero's name in one polite live region, Undo included. Layout: one column on a
phone, two from 640 px, all heroes side by side from 1024 px; inside a wide panel the counters
sit side by side (container query).

### Equipment

Each hero panel has a satchel button next to Rest (count of filled slots, ★ while a set bonus
applies), so the panel doesn't grow. It opens a dialog (`src/components/equipment/`) with
2 Hand, 1 Garb, 2 Trinket and 2 Spell slots. Hand slot `i` sits on mat entry `i`: tapping the
empty slot under an entry equips loot over it, and the covered entry stays visible, greyed out
and struck through with a "Covered" label. Tapping an empty slot opens the picker: only cards of
that slot type, each card once per game (cards any hero already has equipped are left out). Discard, Replace and Switch hands are one undo step each. Legendary set
badges ("Bear 2/4 · Melee attacks +1.") are reminders only; no stat changes. Rules live in
`src/game/equipment.ts` (`equipItem`, `discardItem`, `swapHands`, `findCard`, `legendarySets`).

### Minions and the Lair

`src/components/enemies/` holds the enemy areas below the heroes: the boss, the goblins and the
minions, with the locked Lair in a narrow column next to them from `lg`. **Minion appears** opens a picker with the 8 base minions (sorted by name in
the current language; types already in play are marked "In play" but can still be picked).
Minions are listed left to right in order
of appearance, numbered as the Enemy Action alert activates them. Each card shows its number, art,
Defense and Speed, with the Health bar (±1 only, `HealthBar`) on its own line below; the enemy action is behind
the spell button. **Minion appears** sits at the bottom right of the panel. **At 0 Health the minion is killed in
one undo step**: torch +6 (clamped to the start space, no events), one Lair heart slot filled,
the kill counted. The card stays in place as "Defeated" until **Remove card**, which is its own undo step and keeps the kill.
The Lair panel shows one heart slot per hero. It stays next to the enemies; once all are filled,
**Enter the Lair** is highlighted (#13 gives it its action). Rules: `addMinion`, `changeMinionHealth`,
`removeMinion`, `isValidCustomMinion`, `isLairOpen`, `canEnterLair` in `src/game/minions.ts`.

### Goblins

The Goblins panel (`GoblinPanel.tsx`) sits above the minions and is built like them: one card
per goblin in play. The stack has 6 goblin cards of 4 types, so **Goblin appears** (and the
Goblin Encounter alert) asks which type was drawn; every type can always be picked. The goblin
takes the lowest free spot on the mat, and its number and colour come from that spot, its name,
Defense and behaviour from the type (the game stores `{ spot, goblinId }`, schema version 3).
Each card has the spot number, art, Health 1, Defense, **Kill** (frees the spot and counts the
kill, `stats.goblinsKilled`) and the behaviour behind the spell button. The number in play is
written out next to the button (Pokey's and Stabby's damage depends on it). With all 4
in play the button turns red ("Add a 5th goblin: defeat") and adding ends the game (cause:
goblins); Undo takes it back. The Enemy Action alert lists the goblins in play with their
behaviour. Rules: `addGoblin`, `nextGoblin`, `killGoblin`, `resolveGoblinEncounter` in
`src/game/events.ts`.

### Act 2: the Lair and the boss

**Enter the Lair** (enabled once every Lair heart slot is filled) opens the boss picker with
the 6 bosses. Picking one is a single undo step (`enterLair` in `src/game/boss.ts`): the torch
track switches to Act 2, the torch goes to the start space for the hero count (no events),
and one boss marker per hero is placed on 8. The boss panel (`BossPanel.tsx`) then heads the
enemy area: art slot, Speed, Defense and the melee/missile/spell counter-attacks in one row, then
the Health bar: −1, the total and one 8-cell segment per marker with each altar drawn as a gate
(solid once its altar marker is placed, dashed while it blocks), and +1. The Enemy Action and
torch-die abilities are behind the spell button. **−1** damages the first marker with Health
left that isn't stopped by an uncovered altar (`v − 1` is an altar without an altar marker);
when every marker is stopped it is disabled and **Place altar marker on N** lights up. That
button covers the altar stopping a marker now, or the next one ahead (`nextAltarToCover`);
Undo takes an altar marker back. **+1** heals the
marker damaged most recently (then the last marker below 8). When every marker is at 0 the
game is won (`status: 'victory'`) and a Victory alert appears; Undo takes it back.

### End of game and history

A game ends in **victory** (every boss marker at 0), or in **defeat** when the torch reaches the
skull, a 5th goblin is needed, or the table picks **Dungeon exhausted** in the menu (Act 1
only, with a confirmation; `exhaustDungeon` in `src/game/end.ts`). The Victory/Defeat alert's
**See the result** opens the end screen (`src/screens/EndScreen.tsx`): the result, **Undo**
(back into the game) and **New game**, then this game's stats from `summarizeGame`
(`src/game/history.ts`). The finished game stays saved, so a reload lands on the end screen
again and Undo still works.

Finished games are kept under their own localStorage key, `torchkeeper.pastGames`
(`src/store/history.ts`), apart from the game and its undo history. An entry is written when a
game ends and removed again when Undo takes it back into play, so there is never more than one
entry per game; a game abandoned with New game is not recorded. The History screen
(`src/screens/HistoryScreen.tsx`) lists past games with their stats and the totals from
`historyTotals`: games played, win rate, win rate per boss and the most played hero.
**Clear history** asks first.

### Base path

The app is served from `/` by default. GitHub Pages serves it from `/torchkeeper/`, so set `VITE_BASE` when you build:

```sh
VITE_BASE=/torchkeeper/ pnpm build
```

In PowerShell: `$env:VITE_BASE='/torchkeeper/'; pnpm build`. You can also put `VITE_BASE` in a `.env.local` file (see `.env.example`).

### Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: install, lint, format check, unit tests, build with `VITE_BASE=/torchkeeper/`, then deploy to GitHub Pages (source: GitHub Actions). `.github/workflows/e2e.yml` runs the Playwright tests on the same pushes, as a separate workflow, so a failing e2e run never holds back the deploy; a failed run uploads the Playwright report as an artifact.
