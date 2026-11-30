// The settings page. Every control sends its change to main as soon as it's
// touched; main checks it, applies it and sends the settings back, and the
// form always shows what main sent.
import { type Move, MOVES, RANGES, type Settings } from '../../shared/settings';
import { type SkinId, SKINS } from '../../shared/skins';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The settings page has no #${id}`);
  return element as T;
}

/** What each move is called on the page. */
const MOVE_LABELS: Record<Move, string> = {
  blink: 'Blinks',
  look: 'Looks around',
  groom: 'Grooms',
  yawn: 'Yawns',
  sleep: 'Falls asleep',
  walk: 'Walks around',
};

const skin = byId<HTMLSelectElement>('skin');
const size = byId<HTMLInputElement>('size');
const sizeValue = byId<HTMLOutputElement>('size-value');
const notes = byId<HTMLInputElement>('notes');
const startAtLogin = byId<HTMLInputElement>('start-at-login');
const positionButtons =
  document.querySelectorAll<HTMLButtonElement>('[data-position]');

/** The settings main sent last. */
let current: Settings | undefined;

function update(change: Partial<Settings>): void {
  window.loafSettings.update(change);
}

for (const [id, { name }] of Object.entries(SKINS)) {
  skin.add(new Option(name, id));
}
skin.addEventListener('change', () => update({ skin: skin.value as SkinId }));

Object.assign(size, RANGES.size);
size.addEventListener('input', () => update({ size: size.valueAsNumber }));

for (const button of positionButtons) {
  button.addEventListener('click', () =>
    update({ position: Number(button.dataset.position) }),
  );
}

const moveBoxes = Object.fromEntries(
  MOVES.map((move) => {
    const box = Object.assign(document.createElement('input'), {
      type: 'checkbox',
    });
    box.addEventListener('change', () => {
      if (current) update({ moves: { ...current.moves, [move]: box.checked } });
    });
    const label = document.createElement('label');
    label.className = 'check';
    label.append(box, ` ${MOVE_LABELS[move]}`);
    byId('moves').append(label);
    return [move, box];
  }),
) as Record<Move, HTMLInputElement>;

notes.addEventListener('change', () => update({ notes: notes.checked }));
startAtLogin.addEventListener('change', () =>
  update({ startAtLogin: startAtLogin.checked }),
);

function show(settings: Settings): void {
  current = settings;
  skin.value = settings.skin;
  size.value = String(settings.size);
  sizeValue.textContent = String(settings.size);
  for (const move of MOVES) moveBoxes[move].checked = settings.moves[move];
  notes.checked = settings.notes;
  startAtLogin.checked = settings.startAtLogin;
}

window.loafSettings.onSettingsChange(show);
