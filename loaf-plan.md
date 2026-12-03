# Loaf

_A tiny cat that loafs on your taskbar (or Dock). Named after the "cat loaf" pose: paws tucked in, perfectly content._

Loaf sits on top of the Windows taskbar or the macOS Dock, does cute things now and then, reacts when clicked, and can be customized (look, size, moves, position) without touching code.

A small gift project, and an excuse to learn how desktop pets are built.

---

## 1. Goal

- **Loafs on the bar** and feels like part of the desktop, not like an app window.
- **Handles real-world bar setups**: bar at the bottom or on the side, full width or not, always shown or auto-hidden.
- **Feels alive**: idle animation, occasional blinks / stretches / naps, a reaction on click.
- **Customizable** from a settings window: skin, size, enabled moves, speed, position.
- **Easy for a non-developer**: one installer, starts with the computer, quiet tray / menu bar icon to control it.

### Platforms

| Platform    | Role                                                     |
| ----------- | -------------------------------------------------------- |
| **Windows** | Main target (the gift). Final testing on my sister's PC. |
| **macOS**   | Development machine, and a second target (a cat for me). |

### Non-goals (for now)

- **Linux**: Wayland doesn't let apps position themselves or stay on top, and tray icons depend on the desktop. Too much fighting the platform.
- Multiple monitors (see Backlog)
- Sound, physics, networking

---

## 2. How it works

The whole trick: a **small, frameless, transparent, always-on-top window** the size of the cat, placed so its bottom edge sits on the bar. The cat is just an animated image drawn inside it.

```
+------------------------------ screen bounds ------------------------------+
|                                                                           |
|                               work area                                   |
|                                                                           |
|                                                     +-------+             |
|                                                     |  cat  |  <- transparent window
+-----------------------------------------------------+-------+-------------+  <- bottom of work area
|  [Start] [Search] [apps...]          taskbar              [tray] 12:00    |
+---------------------------------------------------------------------------+
```

The OS gives us two rectangles: the full **screen bounds** and the **work area** (the screen minus the taskbar on Windows, minus the menu bar and Dock on macOS). In the simple case (bar at the bottom, always shown):

```
y = workArea.y + workArea.height - catHeight + pawOverlap   // paws slightly over the bar
x = workArea.x + offsetX                                    // wherever she wants it
```

Other bar layouts (side, auto-hidden, partial-width Dock) are covered in section 5.

### Electron in one table

| Process      | Runs as                            | Owns                                                           |
| ------------ | ---------------------------------- | -------------------------------------------------------------- |
| **Main**     | Node.js                            | Windows, positioning, tray icon, config file, screen info      |
| **Renderer** | The web page inside the cat window | Drawing frames, animation loop, the cat's state machine, mouse |

They talk over **IPC**, exposed safely through a **preload** script (`contextBridge`). Rule of thumb: the renderer _decides_ (e.g. "I'm being dragged to x=800"), the main process _does_ (moves the window).

---

## 3. Stack

| Concern                 | Choice                                                | Why                                                                                                      |
| ----------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| App shell               | **Electron**                                          | Same code on Windows and macOS; transparent / always-on-top windows, tray, login items built in          |
| Language                | **TypeScript**                                        | Already familiar from Angular                                                                            |
| Scaffolding & packaging | **Electron Forge 8** (`vite` template, TypeScript)    | One tool for dev server, build and installers                                                            |
| Lint & format           | **oxlint** + **oxfmt** (come with the template)       | Fast linter and formatter, like ESLint + Prettier. No unit tests: verified by running the app            |
| Installers              | **GitHub Actions** (`windows-latest`, `macos-latest`) | Building the Windows installer on a Mac needs Wine + Mono; CI avoids that, and builds the Mac `.dmg` too |
| Rendering               | **HTML `<canvas>`**, no framework                     | A few sprites don't need Angular; `imageSmoothingEnabled = false` keeps pixel art crisp                  |
| Art                     | **Piskel** (free, in browser) or Aseprite             | Draw 32×32 pixel art, export each animation as a horizontal strip                                        |
| Config                  | **JSON file** in `app.getPath('userData')`            | Simple, human-editable, easy to reset                                                                    |

### Alternatives considered

- **Tauri**: installer of a few MB instead of ~100 MB, Rust backend. Good candidate for a later port if size matters.
- **C# / WPF**: most native on Windows, but Windows-only and I develop on a Mac.
- **Java / JavaFX**: workable (Shimeji, the classic desktop pet, was Java), but taskbar info needs JNA and shipping a Java desktop app to a non-developer is clunkier.

### Getting started

Forge 8 (September 2026) replaced the `vite-typescript` template with `vite` + `--typescript`. The project was scaffolded in place (git already held the plan) with:

```bash
npm init electron-app@latest . -- --template=vite --typescript --force --skip-git
npm start
```

### Structure (grows with the milestones)

```
loaf/
├── .github/workflows/
│   └── build.yml               # Windows and macOS installers in CI (M3)
├── src/
│   ├── main/                   # main process (Node)
│   │   ├── main.ts             # entry + composition root: wires everything together
│   │   ├── cat-window.ts       # CatWindow: the transparent cat window (show, hide, move, jump)
│   │   ├── settings-window.ts  # the settings window                (M9)
│   │   ├── note-bubble.ts      # the speech bubble's window above the cat (M11)
│   │   ├── pages.ts            # loads a page in dev or packaged    (M9)
│   │   ├── seat-keeper.ts      # keeps the cat seated as things change (M4)
│   │   ├── settings-store.ts   # owns the settings: validate, save, broadcast (M9)
│   │   ├── config.ts           # config.json: validated read, atomic write (M8)
│   │   ├── tray.ts             # tray / menu bar icon + menu        (M2)
│   │   ├── bar/                # pure domain: no Electron imports
│   │   │   ├── geometry.ts     #   Point, Size, Rect, DisplayArea
│   │   │   ├── bar.ts          #   BarInfo, shownBar()              (M4)
│   │   │   └── seating.ts      #   Seat, restingSeat(), seatOnShowingBar(), positions along a seat
│   │   └── platform/           # the only place with OS differences
│   │       ├── platform.ts     #   the port: what Loaf needs from the OS
│   │       ├── index.ts        #   picks the adapter by process.platform
│   │       ├── windows.ts      #   adapter
│   │       ├── mac.ts          #   adapter
│   │       └── mac-dock.ts     #   reads and watches the Dock's settings (M4, M8)
│   ├── preload/
│   │   ├── cat-preload.ts      # window.loaf for the cat's page     (M7)
│   │   └── settings-preload.ts # window.loafSettings for the settings page (M9)
│   ├── shared/                 # used by main and the pages
│   │   ├── sprites.ts          #   sprites.json types               (M10)
│   │   ├── skins.ts            #   the skins: a colour per slot     (M10)
│   │   ├── notes.ts            #   the built-in notes               (M11)
│   │   ├── timings.ts          #   behaviour timings                (M7)
│   │   ├── settings.ts         #   Settings: type, defaults, ranges, validation (M9)
│   │   ├── channels.ts         #   IPC channel names                (M9)
│   │   ├── cat-api.ts          #   window.loaf                      (M7)
│   │   └── settings-api.ts     #   window.loafSettings              (M9)
│   └── renderer/
│       ├── cat/                # the cat's page
│       │   ├── renderer.ts     #   composition root                 (M5)
│       │   ├── sprite-images.ts #  the PNG strips, bundled by Vite, painted per skin (M10)
│       │   ├── recolor.ts      #   key colour → skin colour          (M10)
│       │   ├── animator.ts     #   plays a strip: which frame, when the next is due (M5)
│       │   ├── cat-canvas.ts   #   draws one frame, crisp at any display scale (M5)
│       │   ├── cat-brain.ts    #   the cat's state machine          (M6)
│       │   ├── life-clock.ts   #   random moves, notes, sleep       (M7)
│       │   ├── walk.ts         #   plans a walk: which way, how far (M12)
│       │   └── pointer.ts      #   click vs drag, double-click, hover (M8)
│       ├── settings/           # the settings page                  (M9)
│       └── bubble/             # the speech bubble's page           (M11)
├── tools/art/                  # draws the cat: strips (M10), app and tray icons (M13)
├── assets/
│   ├── sprites/                # the strips + sprites.json         (M10)
│   └── icons/                  # app icons, tray icons (incl. macOS template image)
├── index.html                  # the cat's page
├── settings.html               # the settings page                  (M9)
├── bubble.html                 # the speech bubble's page           (M11)
└── forge.config.mts
```

---

## 4. Platform differences

Everything OS-specific lives behind one small port in `src/main/platform/` (ports and adapters, desktop edition). The rest of the app never checks `process.platform`.

```ts
export interface Platform {
  readonly catWindowOptions: BrowserWindowConstructorOptions; // OS-specific window options
  readonly pawsCanOverlapBar: boolean; // false on Windows: the taskbar fights for the top spot
  hideAppIcon(): void; // no Dock icon (macOS)
  keepOnTop(win: BrowserWindow): void; // z-order rules for this OS
  trayIcon(): NativeImage; // black template image (macOS) vs colored icon (Windows)
  openTrayMenuOnClick(tray: Tray): void; // Windows only opens it on right-click by default
  // added in its milestone:
  // probeBar(display: Display): Promise<BarInfo>;            where the bar is, section 5 (M4)
}
```

The port only grows when a milestone needs it.

| Concern           | Windows                                                                      | macOS                                                                    |
| ----------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Cat sits on       | Taskbar                                                                      | Dock                                                                     |
| Controls          | Tray icon near the clock                                                     | Menu bar icon (use a `trayTemplate.png` so it adapts to light/dark mode) |
| Hide the app icon | `skipTaskbar: true` + `type: 'toolbar'` (a tool window: also not in Alt+Tab) | `app.dock.hide()` (accessory app: no Dock icon, not in Cmd+Tab)          |
| Stay on top       | `setAlwaysOnTop(true, 'screen-saver')`                                       | Same, plus `setVisibleOnAllWorkspaces(true)` so it's on every Space      |
| Click-through     | `setIgnoreMouseEvents(true, { forward: true })`                              | Same                                                                     |
| Start at login    | `app.setLoginItemSettings({ openAtLogin: true })`                            | Same                                                                     |
| Package           | Squirrel `Setup.exe`, built in CI                                            | `Loaf.dmg` (arm64, ad-hoc signed), built in CI                           |

---

## 5. Bar layouts

The bar isn't always a full-width strip at the bottom. Loaf handles these cases:

| Situation                    | Typical example                                  | Where the cat sits                                                               |
| ---------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| Bottom, shown, full width    | Windows taskbar (default)                        | **On the bar**, anywhere along it                                                |
| Bottom, shown, partial width | macOS Dock (default)                             | **On the Dock**, x limited to the Dock's actual span                             |
| Left / right                 | Dock on the side; Windows 10 taskbar on the side | **On the floor**: bottom edge of the screen, beside the bar                      |
| Top                          | Windows 10 taskbar at the top                    | **On the floor**                                                                 |
| Auto-hidden (any edge)       | "Automatically hide the Dock / taskbar"          | **On the floor**; hops up onto the bar while it's shown, back down when it hides |

"Floor" = the bottom edge of the screen when nothing is there to sit on.

### The model (pure, no Electron)

```ts
type Edge = 'bottom' | 'left' | 'right' | 'top';

interface BarInfo {
  edge: Edge;
  autoHides: boolean;
  thickness: number; // DIPs while the bar is shown
}

interface Seat {
  y: number; // top of the cat's window
  minX: number; // range for the window's left edge
  maxX: number;
}

function chooseSeat(
  bar: BarInfo,
  display: { bounds: Rect; workArea: Rect },
  cat: { width: number; height: number; pawOverlap: number },
  barShowing: boolean, // only matters when the bar auto-hides
): Seat;
```

`chooseSeat` is a pure function holding every row of the table above. The OS adapters' `probeBar()` translate OS facts into a `BarInfo` (an anti-corruption layer), so the domain only speaks "bar" and "seat". Since M8, `BarInfo` also has `span?: { minX, maxX }`: the part of the edge a shown bar covers, when it isn't the whole edge (the macOS Dock).

### Detecting the bar (`probeBar` adapters)

**Both platforms: compare screen bounds and work area** (`shownBar()` in the domain).
The edge where the work area is smaller than the screen is where the bar lives, and the gap is its thickness. No gap, or just a few pixels, means the bar is auto-hidden. (On macOS, ignore the top gap: that's the menu bar, and the Dock can't be at the top.)

**macOS extras**

- Only when no Dock is visible (auto-hidden): edge from `defaults read com.apple.dock orientation`, and thickness estimated from `tilesize` (icon size) + padding, measured once. No permission needed. A missing key means the default (bottom).
- The Dock's own window covers the whole screen (measured), so its span can't be read without the Accessibility permission: that spike moved to M8.

**Windows extras**

- A shown taskbar is fully covered by the work-area comparison.
- Auto-hidden: assume the bottom edge and the Windows 11 default thickness (48 px). Windows 11 only allows the bottom edge anyway. Stretch: read the exact taskbar state through `SHAppBarMessage` via FFI (e.g. `koffi`).

**Auto-hide: is the bar showing right now?**
Only while a bottom bar auto-hides, poll `screen.getCursorScreenPoint()` (~every 150 ms). The cursor touching the bottom edge means the bar is sliding in, so the cat hops up. Once the cursor leaves the bar area, the cat hops back down after a short delay. It's an approximation, but good enough.

**When to re-probe:** at startup, on `screen` events (`display-metrics-changed`, `display-added`, `display-removed`), and on macOS whenever the Dock's preferences file is saved. Measured on macOS 26: moving, resizing or auto-hiding a **shown** Dock fires one `display-metrics-changed` with `["workArea"]`. Moving or resizing an **auto-hidden** Dock fires nothing reliable, but always rewrites `~/Library/Preferences/com.apple.dock.plist`, so the Mac adapter watches that folder (`watchBarSettings()` in the port). macOS also sends bursts of 15-30 events with nothing changed, so every change waits 250 ms to settle and probes once. No timers.

---

## 6. Testing strategy

| When                    | Where                       | How                                                                                                                                        |
| ----------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Every day               | My Mac                      | `npm start`, `npm run lint`, `npm run typecheck`                                                                                           |
| Every push to `main`    | GitHub Actions              | Builds `Loaf-Setup.exe` and `Loaf.dmg` (code changes only) and publishes them to the _Latest build_ release: no sign-in needed to download |
| After **M3**            | Sister's Windows PC (5 min) | First real check: does it sit on the taskbar and stay on top?                                                                              |
| After **M4**            | My Mac                      | Walk through every Dock layout in _System Settings → Desktop & Dock_                                                                       |
| In M13 (moved from M11) | Sister's Windows PC         | Click-through around the speech bubble                                                                                                     |
| **M13**                 | Sister's Windows PC         | Full final check before gifting, including the auto-hidden taskbar                                                                         |

The early check after M3 matters: taskbar positioning and z-order are the riskiest Windows-only parts, and finding a problem at the very end would mean rework across milestones.

**Fallback** if her PC isn't available: VMware Fusion is free and runs Windows 11 for ARM on Apple Silicon (close enough for most checks, but not a substitute for the final test on real hardware).

**On her PC:** the installer is unsigned, so SmartScreen will warn ("Windows protected your PC" → _More info_ → _Run anyway_). Uninstall afterwards from _Settings → Apps_.

---

## 7. Sprites and skins

**Sprites** are the drawing; **skins** are the colours. Every skin is the same cat in a different coat.

- The cat is drawn from parameters by `tools/art/cat_art.py` (front view sitting, side view for walk and stretch, side loaf for sleep). `python3 tools/art/export.py` (needs Pillow) writes the strips and `sprites.json` into `assets/sprites/`. Changing a pose = changing a parameter and re-exporting.
- Every frame is **32 × 40**, the cat on the bottom row. One PNG per animation, frames **left to right**, file name = animation name.
- Ten animations: `idle`, `blink`, `look`, `groom`, `yawn`, `stretch`, `sleep`, `happy`, `jump`, `walk` (side view, for M12).
- The strips use one **key colour** per slot: base, patches, points (ears, tail), mask, chest, eyes. `sprites.json` lists them. Outline, blush, pink, tongue, heart and "z" are fixed colours.
- A skin (`src/shared/skins.ts`) gives a colour per slot. The cat's page recolours each strip once (key colour → the skin's colour) and redraws: switching is instant, no reload, no resize.
- `sprites.json` is the single source of truth for both processes: main reads the frame size and `pawOverlap`, the renderer reads the animations. Vite bundles it into both builds, typed as `Sprites`.
- Drawing by hand later (Piskel): use exactly the key colours from `sprites.json` for the slots.

```json
{
  "frameWidth": 32,
  "frameHeight": 40,
  "pawOverlap": 2,
  "slots": {
    "base": "#f2f0ec",
    "patches": "#c8844a",
    "points": "#9c6038",
    "mask": "#e6d2bc",
    "chest": "#fffdf8",
    "eyes": "#2a2a48"
  },
  "animations": {
    "idle": { "file": "idle.png", "frames": 12, "fps": 3, "loop": true }
  }
}
```

---

## 8. Milestones

Each milestone ends with something runnable. One commit per milestone, straight on `main`, once its **Done when** list passes. Unless stated otherwise, "done" is checked on the Mac.

### M1: A cat sits on the bar

No movement, no customization. Just the cat, in the right place, assuming the simple case: bar at the bottom, always shown.

- [x] Scaffold in place with Forge 8 (`--template=vite --typescript`), confirm `npm start` opens a window
- [x] Trim the template: Linux makers (`deb`, `rpm`), auto-opening DevTools, the Dock-click `activate` handler, the empty preload (comes back with the first IPC in M8). Keep the Fuses plugin
- [x] Organize by role: `main/` (composition root, cat window), `main/bar/` (domain), `main/platform/` (port + adapters)
- [x] Create the cat window: `frame: false`, `transparent: true`, `resizable: false`, `hasShadow: false`, shown without taking focus
- [x] Size = sprite × scale (start with 32×32 × 3 = 96×96)
- [x] `platform/` port + adapters with only what M1 needs: hide app icon, keep on top (see section 4)
- [x] Seat from `screen.getPrimaryDisplay().workArea`; start at the horizontal center so it's over the Dock on the Mac
- [x] Placeholder 32×32 loaf sprite (real art in M5), shown with a plain `<img>` (`image-rendering: pixelated`) on a fully transparent page. Canvas arrives with animation in M5

**Done when**

- With the Dock at the bottom, the cat sits on it with no border, background or shadow
- No Dock icon, and it shows on every Space / desktop
- It stays visible when clicking other windows
- Pixels are crisp on the Retina display

_Learn:_ main vs renderer, window options, screen geometry, app lifecycle.

---

### M2: Tray / menu bar icon

So it can be controlled (and closed) without a terminal. Comes before the Windows check, so the first install on her PC can be quit without Task Manager.

- [x] `CatWindow` class wrapping the Electron window: `show()`, `hide()`, `isShown`, a shown/hidden event
- [x] Tray icon (Windows) / menu bar icon (macOS) with a menu: **Hide Loaf / Show Loaf** (one item, label follows the cat), **Quit Loaf**. Reset position waits for dragging (M8)
- [x] Platform port: `trayIcon()` (black template image on macOS, colored on Windows) and one click opens the menu on both OSes
- [x] Placeholder tray icons (1× and 2×), bundled into the main build by Vite, so dev and packaged work the same. Final icons in M13
- [x] Single instance: `app.requestSingleInstanceLock()`; launching again shows the cat if it was hidden
- [x] Hidden state isn't remembered across restarts yet (needs the config file from M8)

**Done when**

- Cat can be hidden, shown and quit from the icon
- Launching the app twice still gives one cat, and launching it while the cat is hidden brings it back

---

### M3: Windows build in CI + first check on her PC

- [x] Add `.github/workflows/build-windows.yml` (see Appendix A): typecheck + lint + make, x64 only, skips docs-only pushes, installers kept 7 days
- [x] Installer named `Loaf-Setup.exe`; `.gitattributes` keeps LF line endings so the format check passes on Windows
- [x] Push, download `Loaf-Setup.exe` from the run's artifacts (first run: 1 min 48 s, 148 MB; it's almost all Electron, Loaf's own code is 14 KB)
- [x] Publish each build to a _Latest build_ GitHub Release, so any PC can download it without signing in: <https://github.com/SalimMersally/loaf/releases/latest/download/Loaf-Setup.exe> (artifacts need a GitHub login and come zipped)
- [x] Run the checklist below on my sister's PC, then fix what it finds (no speculative Windows fixes before that). Everything worked except the paw overlap: the bottom 6 px went over the taskbar after clicking the cat and behind it after clicking anything else
- [x] Sit flush on the Windows taskbar: the port says whether the paws can overlap the bar (macOS yes, Windows no). The taskbar shares Windows' single "topmost" group with the cat, and Windows brings it back in front whenever another app is clicked

**Checklist on her PC** (about 10 minutes)

1. Note: Windows 10 or 11, display scale (_Settings → System → Display → Scale_), taskbar position, auto-hide on or off
2. Download <https://github.com/SalimMersally/loaf/releases/latest/download/Loaf-Setup.exe> and run it. SmartScreen: _More info → Run anyway_. The cat should appear by itself
3. The cat sits on the taskbar, centered, paws slightly over its top edge
4. No Loaf button in the taskbar, and Loaf isn't in Alt+Tab
5. Click the taskbar, open the Start menu, click other windows: the cat stays visible (note when it goes behind)
6. Pixels look sharp and even at her scale
7. Tray icon: find it (maybe in the `^` overflow, drag it out), left click opens the menu, Hide / Show work
8. Hide the cat, launch Loaf from the Start menu: the cat comes back, still one cat
9. Quit Loaf from the menu, then uninstall from _Settings → Apps_

**Done when**

- Every push to `main` produces a Windows installer
- On Windows: the cat sits on the taskbar, isn't in Alt+Tab or the taskbar, and stays visible after clicking the taskbar, Start menu and other windows
- Pixels are crisp at her display scaling (check 100% / 125% / 150% if possible)

---

### M4: Any bar layout

Everything in section 5.

- [x] `bar/` domain: `BarInfo`, `shownBar()`, `Seat`, `chooseSeat()` (replaces M1's `seatOnBottomBar`)
- [x] `probeBar` adapters: work-area comparison on both; on macOS, `defaults read` only when the Dock is auto-hidden; auto-hide fallback on Windows
- [x] Auto-hidden Dock thickness: `tilesize` + padding, padding measured once with auto-hide off (26 on macOS 26: icon size 58 gives an 84 pt Dock)
- [x] `SeatKeeper`: re-probes on `screen` events and re-seats the cat; verify macOS sends the events for Dock changes (a slow poll only if it doesn't)
- [x] Auto-hide: cursor polling only while a bottom bar auto-hides, hop up / down (a plain window move for now; the `jump` animation arrives in M7)
- [x] On the floor, no paw overlap
- [x] macOS: watch the Dock's preferences file, because moving or resizing an auto-hidden Dock sends no screen event; wait for bursts of changes to settle (250 ms) before probing
- [x] Dock span (stay between the Dock's ends) moved to M8: the cat sits centered until it can move

**Done when** (on the Mac, walking through _System Settings → Desktop & Dock_, no restart in between)

- Dock at the bottom → sits on the Dock
- Dock on the left or right → sits on the floor
- Dock auto-hidden → sits on the floor, hops up while the Dock is shown, back down when it hides
- Changing resolution / scaling keeps the cat seated correctly
- With the bar always shown, CPU stays near zero (no polling)

---

### M5: Idle animation

- [x] Placeholder `idle` strip generated from the M1 sprite: breathing (head and shoulders rise 1 px) plus an ear twitch every few seconds, 12 frames at 3 fps (a 4 s loop). My own Piskel art can replace it any time
- [x] `skin.json` (only `idle` for now) read by both processes: main sizes the window from it (replaces the `SPRITE` constant), the renderer plays it
- [x] `animator.ts`: picks the frame from elapsed time (so speed is consistent), sleeps until the next frame is due (a timer, not a 60 fps `requestAnimationFrame` loop), redraws **only when the frame changes**
- [x] `cat-canvas.ts`: canvas sized in real pixels (CSS size × `devicePixelRatio`, re-checked on each draw), `imageSmoothingEnabled = false`. Replaces M1's `<img>`
- [x] No `backgroundThrottling` change unless the animation stutters

**Done when**

- Idle loops smoothly and stays crisp
- CPU usage (Activity Monitor) is near zero, including the bar probing from M4

---

### M6: Click reaction and the cat's brain

- [x] Placeholder `happy` strip: a 3 px hop with a pink heart above the head, 8 frames at 10 fps. My own art can replace it any time
- [x] `skin.json` gets `loop` (`idle` loops, `happy` plays once); the animator reports when a non-looping animation ends
- [x] `cat-brain.ts`: a pure state machine (transition table: state + event → new state + animation to play), like an NgRx reducer
- [x] Spam-clicking: clicks while reacting are ignored, the cat finishes its hop first
- [x] Only clicks on the cat's own pixels count (alpha hit-test on the canvas); the pointer cursor only shows there (Windows only: on macOS an app that isn't active can't change the cursor, and Loaf is never active; confirmed, the page does ask for it). Clicks on the transparent corners still don't reach the app behind (M11)
- [x] No focus stealing on either OS: `focusable: false` on both; on macOS also `acceptFirstMouse` (the first click reaches the page) and `type: 'panel'` (a non-activating panel: clicking doesn't activate Loaf)

```
           click
   Idle ───────────► Reacting       (clicks while Reacting are ignored)
    ▲                    │
    └──── anim ends ─────┘
```

**Done when**

- A click plays the reaction once and returns to idle
- Spam-clicking never leaves the cat stuck or glitched
- Clicking the cat doesn't take keyboard focus from the app being typed in (Mac now, Windows next time on a PC)
- The pointer cursor only shows over the cat itself (Windows; check next time on a PC)

Result on the Mac: 10 clicks gave 10 hops, 9 spam clicks were ignored, the cat always came back to idle, and no click activated Loaf.

---

### M7: Random life

Built in two stages, one commit: first the renderer-only part (blink, stretch, sleep), then the jump with the first IPC.

- [x] Placeholder art: the idle cat gets open eyes (so blinking and sleeping read; `happy` keeps its squint), plus `blink`, `stretch` (rises tall and yawns), `sleep` (closed eyes, slower breathing, a drifting "z") and `jump` (crouch, launch, airborne, land)
- [x] `src/shared/timings.ts`: every behaviour timing in one object, read by both processes (settings in M9): blink every 3–8 s, stretch every 1–3 min, asleep after 5 min without a click, a 350 ms hop
- [x] `life-clock.ts`: the only place with randomness. Sends `blinkDue`, `stretchDue` and `sleepy` at random times; a click on the cat restarts the sleep countdown (hovering doesn't)
- [x] The brain's table grows to 7 states; waking up reuses `stretch`
- [x] First IPC: a preload script exposes `window.loaf.onHop()` through `contextBridge`; main sends `hop` when an auto-hidden bar shows or hides, and the page plays `jump`
- [x] `CatWindow.jumpTo()`: main moves the window along an eased curve (fast start going up, falling faster coming down). Only auto-hide hops jump; other re-seats still just move

| State      | Plays   | On                                                                                                    |
| ---------- | ------- | ----------------------------------------------------------------------------------------------------- |
| idle       | idle    | blinkDue → blinking, stretchDue → stretching, sleepy → sleeping, clicked → reacting, hopped → hopping |
| blinking   | blink   | ends → idle; clicked → reacting; sleepy → sleeping; hopped → hopping                                  |
| stretching | stretch | ends → idle; clicked → reacting; sleepy → sleeping; hopped → hopping                                  |
| reacting   | happy   | ends → idle; hopped → hopping                                                                         |
| sleeping   | sleep   | clicked → wakingUp; hopped → hopping                                                                  |
| wakingUp   | stretch | ends → idle; hopped → hopping                                                                         |
| hopping    | jump    | ends → idle                                                                                           |

**Done when**

- Watching for a few minutes, it feels alive and not repetitive
- Falls asleep and wakes up correctly
- Hopping onto a revealed bar looks like a jump, not a teleport
- CPU stays near zero

Result on the Mac (with test timings): blinks every 3–8 s, stretches, blinks ignored mid-stretch and while asleep, asleep on time, a click wakes it with a stretch, 4 hops → 4 jumps. Under 1% CPU.

---

### M8: Drag along the bar and remember position

- [x] First page → main IPC: `window.loaf.dragTo(x)` and `dragEnded()`. Main validates every message (the page is the less trusted side) and only listens to the cat's own window
- [x] Drag in screen coordinates (`screenX`, pointer capture keeps events coming outside the small window); moving more than 4 px is a drag, otherwise releasing is a click. Main clamps x to the seat and keeps y locked to it
- [x] Position saved as a fraction along the resting seat (0 = left end, 1 = right end), so it survives screen and Dock changes. A hop keeps x where it is, clamped onto the bar
- [x] `config.ts`: `config.json` in `userData`, validated on read (missing or odd → defaults), written atomically (temp file + rename). Only `position` for now; settings come in M9
- [x] Dock span without the Accessibility permission: a lower bound from the Dock's saved contents (pinned apps + folders + Finder + Trash, × icon size, centred). Unpinned open apps only make the Dock wider, so the cat never ends past the Dock's ends. Re-read when the Dock's preferences change (already watched). Windows: the taskbar spans the whole width
- [x] An auto-hidden Dock makes the cat jump only if it slides in under the cat; no hops while dragging
- [x] **Reset position** in the tray menu (moved here from M2) → the default spot (the middle until M9, the right since)
- [x] Dragging doesn't change the cat's mood (a sleeping cat stays asleep), but counts as interaction for the sleep countdown
- [x] ⚠️ Don't use CSS `-webkit-app-region: drag`. On Windows, drag regions swallow mouse clicks, so the cat can't be clicked anymore. (It may seem fine on the Mac, which is exactly why to avoid it.)

**Done when**

- The cat slides anywhere along its seat and stays there after a restart
- Clicks still trigger the reaction, drags don't
- With an auto-hidden Dock, a cat parked away from the Dock stays on the floor when the Dock slides in
- Reset position puts it back at the default spot

Result on the Mac: drags follow the mouse along the floor, clicks still hop, a cat parked away from the Dock stays down when it slides in, the position survives a restart. The Dock span is a lower bound, so near the Dock's ends the cat stops short (running apps that aren't pinned, and the real icon spacing of ~61 pt, aren't counted). Decided (2026-11-29): keep this estimate. The exact span would need the Accessibility permission.

---

### M9: Settings window

- [x] Tray / menu bar → **Settings…** opens a small normal window: one at a time (reopening brings it forward), closing really closes it, brought to the front explicitly on macOS (Loaf is an accessory app)
- [x] Settings, applied as you touch them (no Save button): size 1, 2 or 3 (default 2), drawn at 2×, 3× and 4× (1× is too small), position (Left / Middle / Right, the same position dragging and Reset use; default Right) and which moves the cat makes (blink / stretch / sleep). Speed, the sleep timeout and "where to sit" were tried and dropped: not needed
- [x] On the floor the cat keeps 24 pt from the screen's left and right edges (out of the rounded corners), so Left and Right have some padding
- [x] `src/shared/settings.ts`: the `Settings` type, defaults, ranges and one validation function, used for `config.json` and for every change from the settings page
- [x] Main owns the settings (`SettingsStore`): validates each change, saves once changes settle (300 ms), broadcasts to both pages
- [x] Main applies size and position; the cat page applies the moves
- [x] Two pages, two preloads, least privilege: the settings page can read and change settings but not move the cat; the cat page only receives settings. Each preload remembers the latest settings, so a page that subscribes late still gets them
- [x] One Vite build for both pages (`index.html` + `settings.html`), renamed from `cat_window` to `pages`; page code in `src/renderer/cat/` and `src/renderer/settings/`
- [x] Plain HTML form with native controls, `color-scheme: light dark`; the window fits the form (300 × 256)

**Done when**

- Every setting changes the cat immediately and survives a restart
- Deleting `config.json` falls back to defaults cleanly
- Settings opens in front of other windows, and only once

Result on the Mac: every setting applies live and survives a restart; no `config.json` gives size 2 at the right (24 pt from the edge); an older `config.json` with extra keys still loads (they're dropped at the next save); the packaged app builds both pages and both preloads.

---

### M10: Skins (colours) and the new art

The shape never changes between skins, only the colours. So a skin is a colour palette, and the art is drawn once.

- [x] New art, drawn from scratch: four takes on a shaded tabby loaf were rejected; the chosen design (Option A) is a clean, cute front-facing sitting cat (thick outline, flat colours, pink blush) in the style of a reference picture, plus a side view for the stretch (the classic "front legs forward, rear up" pose from a reference silhouette) and the walk, and a side loaf for sleep. The reference pictures were stock / clipart, so nothing is copied
- [x] `tools/art/`: the parametric cat (`cat_art.py`) and the exporter (`export.py`), committed so the art can be changed and re-exported
- [x] Ten animations: idle, blink, look, groom, yawn, stretch, sleep, happy, jump, walk (M12). The frame grows to 32 × 40 to leave room above the sitting cat
- [x] Naming: **sprites** are the drawing (`assets/sprites/`, `sprites.json`, `src/shared/sprites.ts`), **skins** are the colours (`src/shared/skins.ts`: a typed registry)
- [x] Six colour slots, so one drawing makes many coats: base, patches, points, mask, chest, eyes
- [x] Skins: calico (default), orange tabby, grey, Siamese, tuxedo, black
- [x] The cat's page recolours each strip once per skin and switches in place: no reload, no resize
- [x] Settings: a Skin dropdown and five moves (blink, look around, groom, yawn, sleep); the `skin` setting is checked against the registry (unknown → default)
- [x] New moves in the brain and life clock: look around (every 20–60 s), groom (1–4 min), yawn (2–5 min)
- [x] The stretch only happens when the cat wakes up: while awake it blinks, looks around, grooms and yawns (the random stretch from M7 is removed)
- [x] Skins from a folder on disk, or a colour picker: backlog

**Done when**

- Switching skins works live and survives a restart
- The new art plays every animation, crisp at every size

Result on the Mac: every animation plays, all six skins switch live, the new moves happen on their own and can be turned off; dev and packaged builds run without errors.

---

### M11: Little notes (gift touch)

- [x] A built-in list of short notes: encouragement for studying or working, and cat sounds. Generic, so they can live in the public repo (no personal notes: nobody can type them on her PC)
- [x] When: a double-click on the cat, and on its own about every 30 minutes (25–35, never the same note twice in a row). Seldom enough not to distract (decided 2026-11-30: 1–2 hours was too rare)
- [x] A sleeping cat wakes up for a note: it stretches, then says it. A click on a sleeping cat does the same (decided 2026-11-30). With notes off, the timer doesn't wake it
- [x] Settings: one checkbox, "Says little notes" (on by default)
- [x] The bubble has its own small window above the cat: transparent, fully click-through, follows the cat. The cat's window doesn't change. The bubble page gets its text in its URL (no preload, no IPC)
- [x] Click-through for the cat window's empty space: `setIgnoreMouseEvents(true, { forward: true })`, and the page turns clicks back on only while the mouse is over the cat's own pixels
- [x] Notes are shown with `textContent`, never `innerHTML`
- [x] Bubble look: white rounded bubble, the cat's dark outline, a tail pointing at the cat, system font; fades in, stays ~3 s plus reading time, fades out; kept on screen near the edges

**Done when**

- A note appears on double-click and now and then, is readable, and fades out
- Clicks on the empty space around the cat, and on the bubble, reach the app behind (worth a quick check on her PC too)

Result on the Mac: double-click shows a note that fades out, a sleeping cat stretches before it talks, clicks pass through the bubble and around the cat; dev and packaged builds run without errors. Click-through on Windows still to check on her PC.

---

### M12: Walking

- [x] A sixth move in Settings, "Walks around", **off by default** (decided 2026-11-30: walking can be distracting)
- [x] Now and then (every 3–8 min, only while sitting idle) the cat walks 1–2 cat widths along its seat, looks around, and walks back to its own spot. Its position never changes, so nothing is saved
- [x] It walks toward the side with more room: from position `p`, left with chance `p`
- [x] The page decides, main moves: the page asks `walkAway(distance)` / `walkHome()` with `ipcRenderer.invoke`, and main's promise resolves when the cat stops. Main slides the window at a slow, steady pace (half a cat width a second), kept within the seat
- [x] The walk strip faces left; the canvas mirrors it (`ctx.scale(-1, 1)`) while walking right. The hit-test reads the canvas, so it's mirrored for free
- [x] Interruptions: clicks are ignored while it walks; a drag, a hop or a re-seat stops the walk and the cat ends up at its (new) spot; it falls asleep only after it's home; a note can still be said on the way

**Done when**

- Walks out, turns and comes back naturally, and only when the move is turned on
- Never walks past the seat's ends, and doesn't fight with dragging

Result on the Mac: with walking on, the cat walks out 1–2 widths, looks around and comes back to the exact same x; drags and hops cut a walk short cleanly; dev and packaged builds run without errors.

---

### M13: Ship it

- [x] App icon from our own cat: `tools/art/icons.py` draws the calico head and writes `icon.ico` (Windows), `icon.icns` (macOS) and `icon.png`, crisp at every size. The Windows tray icon gets the calico colours too; the macOS menu bar keeps its black template
- [x] Start at login, **on by default** (it's a gift: the cat should come back after a reboot without her finding a setting), with a "Start when I log in" checkbox. On Windows it points at Squirrel's `Update.exe`, not the versioned app folder, so it survives reinstalls. Only in the packaged app, never from `npm start`
- [x] One release: the rolling _Latest build_ stays the only download (decided 2026-11-30: no versioned releases, no auto-update; to update, she reinstalls from the same link and keeps her settings)
- [x] Smaller download: drop Chromium's interface languages except English (about 10 MB off the installer)
- [x] macOS: `npm run make` locally → `.zip` with the `.app` (apps built on my own Mac open without Gatekeeper warnings). Since 2026-12-03 CI builds `Loaf.dmg` instead (Appendix A)
- [x] `README.md`: what Loaf is, and a few lines for her: install, the one-time "More info → Run anyway", where the tray icon is, double-click for a note
- [x] Final full run on my sister's PC, with everything deferred to it (checklist below)

Result on the Mac: the app and zip carry the new icon; a Windows package made on the Mac keeps only `en-US.pak`. Start at login is refused while the app runs from `out/` (macOS wants it in `/Applications`).

Result on her PC (2026-11-30): everything works. Two fixes on the way, both in section 9: start at login (doubled quotes in the Run entry) and a new version per build so reinstalls really update.

**Final check on her PC**

- Install: SmartScreen's "Run anyway" once, then the cat appears on the taskbar
- Clicks on the empty space around the cat and on the bubble reach the app behind; clicking and dragging the cat still work
- Double-click shows a note; a sleeping cat stretches before it talks
- Settings: skin, size, position, moves (walking on), notes, start at login
- Taskbar auto-hide on and off: the cat sits on the floor and hops up when the taskbar shows
- Reboot: Loaf starts by itself, with the same settings
- Uninstall from Settings → Apps: the cat and the tray icon are gone

**Done when**

- On Windows she installs with a double-click, the cat appears, and it survives a reboot
- With the taskbar auto-hidden, the cat sits on the floor and hops up when the taskbar shows
- On my Mac the packaged app behaves the same as `npm start`

---

### M14: Tauri (a few MB instead of 136)

Decided 2026-11-30: move from Electron to **Tauri 2**, so the installer is a few MB and easy to share (WhatsApp, a link). Electron ships its own Chromium; Tauri uses the browser engine the OS already has (WebView2 on Windows 10/11, WebKit on macOS). Java was ruled out (it needs a Java runtime: 30–40 MB bundled, or an install); C# WinForms was ruled out because it's Windows-only and Loaf is developed on the Mac. **Planned only: to be started later.**

**Approach: thin Rust, the domain stays TypeScript**

- Rust does only what needs native code: windows (transparent, frameless, on top, no taskbar button), click-through, cursor and monitor info, the tray, start at login, single instance, and the platform probes (Dock preferences on macOS)
- Everything that decides stays in TypeScript and is reused: `bar/` (seating), the seat keeper, settings rules, the cat's brain, life clock, walk planning, notes, skins, the pages. It runs in the webviews instead of Electron's main process
- The `Platform` port stays the seam: today's Electron adapters become Tauri commands behind the same interface. OS checks still live in one place (`src-tauri/src/platform/` on the Rust side)
- IPC: `contextBridge` preloads become small wrappers over Tauri's `invoke` (page → Rust, returns a promise) and events (Rust → page). Same rule: the page asks, the core moves windows. Tauri's capabilities file grants each window only the commands it uses (least privilege, like our per-page preloads)
- Config stays `config.json` in the app's data folder, same shape, so settings survive the switch

**The spike first (its own branch, the one exception to "straight on main")**

On a branch `tauri-spike`, in the same repo: the smallest app that proves the risky parts, checked on the Mac and in the Windows 11 ARM VM. If any of these can't be made to work, we stop and keep Electron.

- [ ] A transparent, frameless, always-on-top window showing the idle cat, crisp, on the Dock / taskbar
- [ ] It never takes focus from the app you're typing in (macOS: a non-activating panel, e.g. the `tauri-nspanel` plugin; Windows: a no-activate tool window)
- [ ] Click-through with hover: Tauri's `set_ignore_cursor_events` has no `forward` option (the page stops seeing mouse moves). Replacement: Rust reads the cursor position ~30 times a second **only while the cursor is near the cat's window**, the page answers "is this pixel the cat?", and clicks are turned on or off. Idle cost must stay near zero
- [ ] Stays above the taskbar on Windows (the M3 gotcha: the taskbar comes back in front on clicks)
- [ ] Monitor bounds and work area, to find the bar (Tauri 2's monitor API)
- [ ] The tray icon with its menu
- [ ] Installer size measured: NSIS `.exe` on Windows, `.app` zip on macOS. Target: under 10 MB

**Then the port, milestone by milestone, on the branch**

- [ ] Seating and every bar layout (M4), Dock preferences watching (M4/M8) in Rust
- [ ] Animation, brain, life clock (M5–M7): the page code as it is
- [ ] Drag along the bar and remembered position (M8)
- [ ] Settings window (M9), skins (M10), notes and the bubble window (M11), walking (M12)
- [ ] Ship (M13): app icons from `tools/art/icons.py`, start at login (`tauri-plugin-autostart`), single instance (`tauri-plugin-single-instance`), CI builds the NSIS installer on GitHub Actions into the same _Latest build_ release and link
- [ ] Merge into `main`, remove Electron, Forge and Squirrel; update CLAUDE.md (stack, commands, rules) and this plan's sections 3–4

**What you'll learn**

Tauri's core and webviews (vs Electron's main and renderer), Rust basics where needed (commands, state, plugins), Tauri's capability-based permissions, and how WebView2 / WebKit differ from a bundled Chromium.

**Done when**

- The Windows installer is a few MB (under 10) and installs with a double-click
- Everything in M13's final checklist passes again, on her PC
- On my Mac it behaves the same as the Electron version did

---

## 9. Known gotchas

| Symptom                                                                 | Fix                                                                                                                                                                                             |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cat's paws go behind the taskbar after clicking another app (Windows)   | The taskbar is topmost too, and Windows brings it to the front on every click elsewhere: sit flush, no overlap (`pawsCanOverlapBar: false`)                                                     |
| Cat disappears when switching Spaces (macOS)                            | `setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true })`                                                                                                                           |
| Dock icon comes back (macOS)                                            | `setVisibleOnAllWorkspaces` re-shows it unless you pass `skipTransformProcessType: true`                                                                                                        |
| Cat sits a few px too high, paws not over the Dock (macOS)              | macOS pushes windows back inside the screen: `enableLargerThanScreen: true`                                                                                                                     |
| Menu bar icon invisible in light or dark mode                           | Use a template image (file name ending in `Template.png`)                                                                                                                                       |
| Tray / menu bar icon disappears after a while                           | The `Tray` object was garbage-collected: keep a reference for the app's whole life                                                                                                              |
| Tray icon not visible on Windows 11                                     | New icons go into the `^` overflow: drag it out, or _Settings → Personalization → Taskbar → Other system tray icons_                                                                            |
| Menu bar icon missing on a MacBook with a notch                         | Too many menu bar icons: it's hidden behind the notch. Cmd-drag icons to make room                                                                                                              |
| Cat floats past the end of the Dock                                     | Dock span unknown or stale: check the Accessibility permission, re-probe more often                                                                                                             |
| Magnified Dock icons poke into the cat                                  | Expected while hovering; optional: cat ducks while the cursor is over the Dock                                                                                                                  |
| macOS top gap mistaken for a bar                                        | It's the menu bar; ignore the top edge on macOS                                                                                                                                                 |
| Hidden bar detected as "no bar at all"                                  | A hidden Dock leaves a strip of a few px; treat any gap under ~10 px as auto-hidden                                                                                                             |
| Auto-hidden Dock moved or resized, cat doesn't follow                   | No screen event for that: watch `~/Library/Preferences` for `com.apple.dock.plist` (the folder, since macOS replaces the file)                                                                  |
| Dozens of `display-metrics-changed` events with nothing changed (macOS) | Normal: wait ~250 ms for the burst to settle, then probe once                                                                                                                                   |
| Cat sinks into a revealed auto-hidden Dock                              | Its height is estimated as `tilesize` + 26 (macOS 26). Re-measure with auto-hide off if macOS changes the Dock                                                                                  |
| Blurry pixel art                                                        | Integer scale, `imageSmoothingEnabled = false`, `image-rendering: pixelated`                                                                                                                    |
| Animation pauses or stutters                                            | `webPreferences: { backgroundThrottling: false }`                                                                                                                                               |
| Clicks don't reach the cat (Windows)                                    | Don't use `-webkit-app-region: drag`; implement dragging manually                                                                                                                               |
| First click on the cat does nothing (macOS)                             | The cat's window is never active, and macOS spends the first click on activating it: `acceptFirstMouse: true`                                                                                   |
| Clicking the cat takes focus from the app you're typing in              | `focusable: false` on both OSes, plus `type: 'panel'` on macOS (a non-activating panel)                                                                                                         |
| No pointer cursor over the cat (macOS)                                  | Only the active app can change the cursor, and Loaf is never active. Accepted: works on Windows                                                                                                 |
| Big transparent window blocks clicks behind it                          | `setIgnoreMouseEvents(true, { forward: true })`, toggled on hover                                                                                                                               |
| Mac build shared with someone else is blocked                           | Unsigned apps from the internet need _System Settings → Privacy & Security → Open Anyway_                                                                                                       |
| Downloaded Mac app is "damaged and can't be opened"                     | Its signature doesn't match the bundle (the fuses plugin signs only the binary, before `Info.plist` is rewritten): ad-hoc sign the whole app with `osxSign: { identity: '-' }`                  |
| `npm run make` fails at `hdiutil detach` (Operation not permitted)      | A security agent on the Mac (CrowdStrike Falcon) holds the new disk image while it scans it. CI has none; locally, retry or `diskutil eject /Volumes/Loaf`                                      |
| Packaged app shows nothing, `npm start` works                           | Vite inlined a small image as a `data:` URL, which the CSP blocks: `build.assetsInlineLimit: 0`                                                                                                 |
| CI lint fails on every file (Windows)                                   | Git checked files out with CRLF line endings: `.gitattributes` with `* text=auto eol=lf`                                                                                                        |
| CI publish can't find the file it downloaded                            | upload-artifact keeps the folders after a wildcard (`**/x.exe` arrives as `x64/x.exe`): upload an exact path                                                                                    |
| Cat keeps showing after stopping `npm start`                            | Only `npm` got the stop signal (IDE stop button, closed panel), and Forge doesn't pass it on to Electron. Quit with Ctrl+C in the terminal; clean up with `pkill -f loaf/node_modules/electron` |

---

- **Windows: the Apps list shows Electron's icon.** Squirrel takes that icon from `iconUrl`, a web address it downloads at install time (not a file). We point it at `assets/icons/icon.ico` on GitHub.
- **Windows: a reinstall doesn't update anything.** Squirrel sees the same version as already installed. CI gives every build its own version, `1.1.<run number>` (1.0 before the workflow was renamed and its run number restarted), so a reinstall is a real update that also re-creates the shortcuts. A shortcut can still show an old icon from Windows' icon cache until it's re-created.

- **Windows: start at login registered, but nothing starts.** Old Electron examples wrap the exe name in quotes (`"\"Loaf.exe\""`). Electron now quotes arguments itself, so the Run entry became `--processStart "\"Loaf.exe\""` and Update.exe looked for a file named with quotes. Pass the bare name.

- **Windows: after sleep, the cat is huge and stretched, and Reset Position puts it off screen.** Windows resized the cat's window while the display slept, and moves only set the position. Every move now sets the size too (`setBounds`), and the cat is re-seated on `powerMonitor` `resume` and `unlock-screen`.
- **Windows: Settings has a File / Edit / View menu bar.** Electron gives every window its default menu there; `removeMenu()` on the Settings window.

## 10. Backlog / ideas

- Multiple monitors: choose which screen the cat lives on (and follow the Dock when it moves to another display)
- Side Dock / taskbar: the cat clings to the bar's edge instead of sitting on the floor
- Partial Dock: dragging past the end makes the cat hop down to the floor instead of stopping
- Exact Windows taskbar state (edge, auto-hide, thickness) via `SHAppBarMessage`
- Hide during fullscreen apps (videos, games). Today the cat shows over them on both OSes: on Windows a topmost window always did, and on macOS since M6 (the non-activating panel that stops focus stealing also floats over fullscreen apps). Decided (2026-11-29): showing over fullscreen apps is fine, not planned
- Day / night mood: sleepier at night, playful in the morning
- Eyes follow the cursor
- Petting: wiggle the mouse over the cat → purr animation
- Meow sounds (toggle, off by default)
- Seasonal accessories (a hat in December…)
- Remote notes: load messages from a URL (e.g. a GitHub Gist) so new notes arrive without reinstalling
- Port to Tauri for a much smaller installer
- Linux (X11 only), if ever needed

---

## Appendix A: Build workflow

The workflow lives in [`.github/workflows/build.yml`](.github/workflows/build.yml). It runs on every push to `main` that changes more than Markdown files, and from the _Run workflow_ button. A newer push cancels an older build still running.

| Job       | Runs on                          | Token     | Does                                                                                                               |
| --------- | -------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------ |
| `build`   | `windows-latest`, `macos-latest` | read-only | `npm ci` → `npm run typecheck` → `npm run lint` → `npm run make`, hands `Loaf-Setup.exe` / `Loaf.dmg` to `publish` |
| `publish` | `ubuntu-latest`                  | can write | Replaces the _Latest build_ release (tag `latest-build`) with both installers                                      |

The split is for security: `npm ci` runs code from hundreds of third-party packages, so that job never holds a token that can write to the repo. The publish job runs no npm code.

Download link, no sign-in needed: <https://github.com/SalimMersally/loaf/releases/latest/download/Loaf-Setup.exe>

Tag-triggered versioned releases come in M13. macOS builds stay local, so CI only needs the Windows runner.
