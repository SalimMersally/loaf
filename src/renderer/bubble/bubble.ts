// The note bubble's page. Everything it needs is in its URL: the note, where
// the tail points, and how long to stay. It plays one note (fade in, stay,
// fade out); main hides the window afterwards.

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The bubble page has no #${id}`);
  return element;
}

const params = new URLSearchParams(location.search);
const bubble = byId('bubble');

// textContent shows the note as plain text: it can never become HTML.
byId('note').textContent = params.get('text') ?? '';
bubble.style.setProperty('--tail-x', `${Number(params.get('tail')) || 50}%`);
bubble.style.setProperty('--show-ms', `${Number(params.get('ms')) || 3000}ms`);
