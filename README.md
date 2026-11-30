# Loaf

A tiny pixel-art cat that sits on the Windows taskbar or the macOS Dock. It blinks, looks around, grooms, yawns, falls asleep when you leave it alone, and now and then says something nice.

## Install (Windows)

1. Download [Loaf-Setup.exe](https://github.com/SalimMersally/loaf/releases/latest/download/Loaf-Setup.exe) and open it.
2. Windows may say **"Windows protected your PC"**, because the app isn't signed. Click **More info**, then **Run anyway**. You only do this once.
3. The cat appears on your taskbar. From now on it starts by itself when you log in.

To update, download and open the installer again. Your settings stay.

## Using it

- **Click** the cat to make it happy. **Double-click** it for a little note.
- **Drag** it along the taskbar to move it. It remembers where you put it.
- The **cat icon** in the taskbar corner (you may need to click **^** first) has the menu: hide or show the cat, reset its position, **Settings…** and quit.
- In **Settings** you can pick its colours and size, choose which moves it makes (walking is off at first), and turn notes or starting at login off.

To remove it: **Settings → Apps → Installed apps → Loaf → Uninstall**.

## For developers

Electron + TypeScript. The plan and every decision are in [loaf-plan.md](loaf-plan.md); how we work is in [CLAUDE.md](CLAUDE.md).

```bash
npm install
npm start
```

MIT licensed.
