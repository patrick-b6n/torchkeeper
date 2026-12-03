# Torchkeeper

A companion app for the board game **Tiny Epic Dungeons**. Put one tablet or phone on the table and let it keep track of the game, so you don't have to:

- the torch track and its events
- the heroes' Health, Focus and equipment
- minions, goblins and the Lair
- the boss in Act 2

Every tap can be undone. The game is saved as you play, and finished games go into a history with a few stats. The app is available in English and German.

**Play it:** https://patrick-b6n.github.io/torchkeeper/. You can install it as an app, and it works offline.

> Fan-made and **not affiliated with Gamelyn Games**. Tiny Epic Dungeons is a trademark of Gamelyn Games. No official artwork, scans or icons are used.

## Development

You need Node.js 24 or newer and pnpm. The app is built with React, TypeScript and Vite. It runs entirely in the browser, with no backend.

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # unit tests
pnpm test:e2e   # Playwright (once per machine: pnpm exec playwright install chromium)
pnpm lint
pnpm format
pnpm build
```

UI texts live in `messages/en.json` and `messages/de.json`.

Every push to `main` is checked and deployed to GitHub Pages. The e2e tests run as a separate workflow, so a failing e2e run doesn't hold back the deploy.
