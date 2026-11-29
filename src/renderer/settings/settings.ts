// The settings page. Every control sends its change to main as soon as it's
// touched; main checks it, applies it and sends the settings back, and the
// form always shows what main sent.
import { RANGES, type Settings } from '../../shared/settings';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The settings page has no #${id}`);
  return element as T;
}

const size = byId<HTMLInputElement>('size');
const sizeValue = byId<HTMLOutputElement>('size-value');
const positionButtons =
  document.querySelectorAll<HTMLButtonElement>('[data-position]');
const moves = {
  blink: byId<HTMLInputElement>('blink'),
  stretch: byId<HTMLInputElement>('stretch'),
  sleep: byId<HTMLInputElement>('sleep'),
};

/** The settings main sent last. */
let current: Settings | undefined;

function update(change: Partial<Settings>): void {
  window.loafSettings.update(change);
}

Object.assign(size, RANGES.size);
size.addEventListener('input', () => update({ size: size.valueAsNumber }));

for (const button of positionButtons) {
  button.addEventListener('click', () =>
    update({ position: Number(button.dataset.position) }),
  );
}

for (const [name, checkbox] of Object.entries(moves)) {
  checkbox.addEventListener('change', () => {
    if (current) {
      update({ moves: { ...current.moves, [name]: checkbox.checked } });
    }
  });
}

function show(settings: Settings): void {
  current = settings;
  size.value = String(settings.size);
  sizeValue.textContent = String(settings.size);
  moves.blink.checked = settings.moves.blink;
  moves.stretch.checked = settings.moves.stretch;
  moves.sleep.checked = settings.moves.sleep;
}

window.loafSettings.onSettingsChange(show);
