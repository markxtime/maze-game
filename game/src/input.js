// Keyboard and mouse: WASD/arrows to walk, Shift to sprint, click a corridor
// to chalk-mark it (right-click rubs chalk out), P pause, M mute, R restart.

export function createInput(canvas, hooks) {
  const input = {
    up: false, down: false, left: false, right: false, sprint: false,
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Enter' || e.code === 'Space') hooks.onConfirm();
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.onPause();
    if (e.code === 'KeyM') hooks.onMute();
    if (e.code === 'KeyR') hooks.onRestart();
    hooks.onAnyKey();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(input)) input[k] = false;
  });

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('mousedown', (e) => {
    const pos = canvasPos(e);
    hooks.onClick(pos.x, pos.y, e.button === 2);
    hooks.onAnyKey();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
