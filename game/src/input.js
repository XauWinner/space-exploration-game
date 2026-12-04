// Keyboard and mouse state, plus click handling, in one place.
// The game reads `keys` every fixed step; clicks are queued with their canvas
// coordinates so the UI layer can answer them in order.

export const keys = Object.create(null);
export const clickQueue = [];
export const mouse = { x: 0, y: 0, inside: false };

let attached = false;

/** Keys the game treats as game input (preventDefault keeps the page from scrolling). */
const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
  'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  'e', 'E', 'l', 'L', 'p', 'P', 'm', 'M',
]);

/** Attach listeners to a canvas once; safe to call again. */
export function attachInput(canvas, onFirstGesture) {
  if (attached) return;
  attached = true;

  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.key)) event.preventDefault();
    if (!event.repeat) keys[event.key.toLowerCase()] = true;
    keys[event.key] = true;
    if (onFirstGesture) onFirstGesture();
  });
  window.addEventListener('keyup', (event) => {
    keys[event.key.toLowerCase()] = false;
    keys[event.key] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    clickQueue.push({ x, y, button: event.button });
    if (onFirstGesture) onFirstGesture();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** True while any of the given keys is held. */
export function keyDown(...names) {
  return names.some((n) => keys[n.toLowerCase()] || keys[n]);
}

/** True once for a key press: callers clear it after reading. */
export function consumeKey(name) {
  const lower = name.toLowerCase();
  if (keys[lower] || keys[name]) {
    keys[lower] = false;
    keys[name] = false;
    return true;
  }
  return false;
}

/** Drain all queued clicks. */
export function drainClicks() {
  return clickQueue.splice(0, clickQueue.length);
}

/** Clear every held key (used when switching screens). */
export function clearKeys() {
  for (const k of Object.keys(keys)) keys[k] = false;
  clickQueue.length = 0;
}
