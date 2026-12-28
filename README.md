# Hold Point Havoc

> **Zero defects. Full mullet.**

**Play online:** https://gcraig-kaiza.github.io/hold-point-havoc/

A retro 1980s-inspired 2D single-screen arcade platformer built with **Phaser**, **TypeScript (strict mode)**, and **Vite**, themed around **Assure** construction quality management.

Guide **Bazza**, an Australian construction quality inspector with an unmistakable mullet, up four handcrafted construction structures to collect quality records, flag Bodgy Bruce's defects, dodge hazards, and release the final hold point before Deadline Dave starts the concrete pour.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Run TypeScript typecheck (`tsc --noEmit`) and build static production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npm test` — Run Vitest unit tests (`tests/unit/`)
- `npm run test:e2e` — Run Playwright browser tests (`tests/e2e/`) across desktop and mobile Chromium
- `npm run typecheck` — Run strict TypeScript type checking

## Controls

### Desktop
- `A` / `D` or `Left` / `Right`: Run
- `W` / `S` or `Up` / `Down`: Climb ladders
- `Space`: Jump (hold for higher jump)
- `E`: Inspect defect / Release hold point
- `Escape`: Pause

### Mobile / Touch
- On-screen **Bazza-Pad** below the playable area (`Left`, `Right`, `Up`, `Down`, `JUMP`, `ACT`, `PAUSE`) supporting multi-touch directional + jump input.

## Architecture

- `src/core/` — Pure TypeScript game logic with zero Phaser dependency (`config.ts`, `types.ts`, `gameSession.ts`, `scoring.ts`, `difficulty.ts`, `levelValidator.ts`, `persistence.ts`, `dialogue.ts`)
- `src/levels/` — Data-driven level definitions (`level1.ts`–`level4.ts`, `index.ts`) validated at startup
- `src/assets/` — Procedural retro pixel-art texture generator (`pixelArtGenerator.ts`), separated from gameplay logic for easy sprite replacement
- `src/audio/` — Web Audio API chiptune & SFX synthesizer (`soundEngine.ts`)
- `src/game/` — Phaser gameplay controllers (`gameContext.ts`, `inputController.ts`, `playerController.ts`, `hazardManager.ts`, `backgroundRenderer.ts`)
- `src/scenes/` — Phaser scenes (`BootScene`, `PreloadScene`, `TitleScene`, `InstructionsScene`, `LevelIntroScene`, `GameScene`, `HudScene`, `PauseScene`, `LevelCompleteScene`, `GameOverScene`, `HighScoreScene`)

## Adding a New Level

1. Create `src/levels/level5.ts` exporting a `LevelDefinition` object (see `src/core/types.ts`).
2. Add it to `CAMPAIGN_LEVELS` in `src/levels/index.ts`.
3. `assertValidLevelDefinition` automatically validates coordinates, unique IDs, and hold point requirements.
4. Run `npm test` to verify `levelValidator.test.ts` passes.

## Deployment & Mobile Packaging

`npm run build` produces a self-contained static site in `dist/` requiring no backend. The `960×540` 16:9 widescreen layout with safe-area padding and touch controls is ready for static hosting or wrapping with **Capacitor**.
