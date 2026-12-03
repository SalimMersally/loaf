# Loaf

A tiny pixel-art cat that sits on the Windows taskbar or the macOS Dock. It's a gift for my sister (Windows is the main target), and I develop on a Mac.

**The plan is the starting point: [loaf-plan.md](loaf-plan.md).** Read the sections a milestone touches before discussing it. When we change a decision, update the plan in the same commit so it stays true.

## How we work

- **Teach as we go.** I know JavaScript, TypeScript and Angular, but not Electron, and I've never built a desktop app. Explain new concepts (Electron's processes, IPC, window options, how the OS treats windows, packaging) when they come up. Compare them to web / Angular when that helps, and say _why_ we do something, not just what. Explanations go in the chat, not in long code comments.
- **Milestone loop.** The plan isn't a contract. For each milestone:
  1. Explain what it involves and what I'll learn from it.
  2. Propose changes to its scope or approach. We agree on them together before any code.
  3. Update the plan to match.
  4. Implement, explaining along the way.
  5. Check the milestone's **Done when** list.
- **No tests.** Don't write unit tests. The plan's Vitest tasks are dropped; remove them from the plan as we reach each milestone. Code is verified by running the app.
- **Code quality matters more because I won't read every line.** Keep the code clean, readable and maintainable:
  - SOLID, and design patterns where they fit
  - DDD: a clear domain model in domain language (bar, seat, skin, mood…), kept apart from Electron and the OS
  - Ports and adapters for anything OS- or Electron-specific
  - Small focused modules, clear names, no dead code
  - Use a pattern when it makes the code clearer, not for its own sake
- **Git.** Commit and push without asking.

## Stack

Electron + TypeScript (Electron Forge 8, `vite` template), oxlint + oxfmt, a plain `<canvas>` renderer with no UI framework, and a JSON config in `userData`. Both installers (Windows `.exe`, macOS `.dmg`) are built in GitHub Actions.

## Rules that hold across milestones

- **OS differences live only in `src/main/platform/`.** No `process.platform` checks anywhere else.
- **`src/main/bar/` is pure domain**: no Electron imports. Seating (`chooseSeat`) is a plain function of the bar layout.
- **`src/main/main.ts` is the composition root**: it picks the platform adapter and passes it, and other dependencies, into the pieces that need them. Nothing else reaches for globals.
- **Renderer decides, main does.** The renderer sends intents over IPC through `preload.ts` (`contextBridge`). The main process moves windows and touches the OS.
- **Never use `-webkit-app-region: drag`.** It swallows clicks on Windows. Implement dragging by hand (M8).
- **Pixel art stays crisp**: integer scaling only, `imageSmoothingEnabled = false`, `image-rendering: pixelated`.
- **Keep it idle-cheap**: redraw only when the frame changes, and poll only when it's needed (cursor polling only while the bar is auto-hidden).
- **The page only loads files that ship with the app** (CSP `default-src 'self'`), so Vite never inlines assets (`assetsInlineLimit: 0`).
- Linux is a non-goal. Don't add Linux makers or code paths.

## Workflow

- No branches or PRs: one commit per milestone, straight on `main`, made once its **Done when** list passes. Small fixes and doc changes between milestones get their own commits.
- Tick the milestone's checkboxes in `loaf-plan.md` as tasks land.
- Done is checked on the Mac unless the plan says otherwise. Windows-only behavior gets checked on my sister's PC (after M3, M11, M13) or in a Windows 11 ARM VM as a fallback.
- Known gotchas and their fixes are in section 9 of the plan. Check there first when something looks wrong.

## Commands

```bash
npm start           # run the app in dev; quit from the menu bar icon or with Ctrl+C
npm run typecheck   # TypeScript, no emit
npm run lint        # oxlint + oxfmt check; `npm run lint:fix` to fix and format
npm run package     # build the .app / .exe without an installer, in out/
npm run make        # build the installer for this OS (.dmg on the Mac; both in CI)
```

The cat's art is drawn from parameters in `tools/art/cat_art.py`; `python3 tools/art/export.py` (needs Pillow) writes the strips and `sprites.json` into `assets/sprites/`. Skins are colours only, in `src/shared/skins.ts`.

Every push to `main` that changes code builds both installers in CI and publishes them to the _Latest build_ release: <https://github.com/SalimMersally/loaf/releases/latest/download/Loaf-Setup.exe> and <https://github.com/SalimMersally/loaf/releases/latest/download/Loaf.dmg>. Use `[skip ci]` in the commit message when a non-Markdown change doesn't need a new build.

Run `typecheck` and `lint` before every commit. When a change touches how the page loads assets or files, also check the packaged app (`npm run package`), not just `npm start`.

## Status

M13 (Ship it) done, checked on my sister's PC. Planned for later: M14, moving to Tauri for a few-MB installer (spike on its own branch first).
