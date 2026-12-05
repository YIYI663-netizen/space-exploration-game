// input.js — keyboard state and chart clicks. Knows nothing about the game;
// it reports which keys are held and where on the canvas the player clicked.

export function createInput(canvas, onChartClick) {
  const keys = { up: false, down: false, left: false, right: false, boost: false, brake: false };
  const actionHandlers = [];

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'boost', ShiftRight: 'boost',
    Space: 'brake',
  };

  window.addEventListener('keydown', (ev) => {
    const slot = KEYMAP[ev.code];
    if (slot) { keys[slot] = true; ev.preventDefault(); }
    if (ev.code === 'KeyE' && !ev.repeat) for (const h of actionHandlers) h('interact');
    if (ev.code === 'KeyR' && !ev.repeat) for (const h of actionHandlers) h('restart');
  });
  window.addEventListener('keyup', (ev) => {
    const slot = KEYMAP[ev.code];
    if (slot) { keys[slot] = false; ev.preventDefault(); }
  });
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (ev.clientY - rect.top) * (canvas.height / rect.height);
    onChartClick(sx, sy);
  });

  return {
    keys,
    onAction(fn) { actionHandlers.push(fn); },
  };
}
