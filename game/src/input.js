// Input: keyboard and mouse, translated into the game's own intents. It knows
// nothing of the rules; main.js decides what each intent means.
export function attachInput(canvas, intents) {
  const onClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    // CSS pixels: the space layout.js computes in (the context is already dpr-scaled)
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    intents.click(x, y);
  };
  const onKey = (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      intents.confirm();
    } else if (key === 'h') {
      intents.hint();
    } else if (key === 'r') {
      intents.restart();
    } else if (key === 'n') {
      intents.next();
    }
  };
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
  };
}
