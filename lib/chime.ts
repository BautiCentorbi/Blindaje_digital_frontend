let context: AudioContext | null = null;

/** Los navegadores solo dejan sonar después de un toque: se llama desde uno. */
export function prepareChime() {
  context ??= new AudioContext();
  context.resume().catch(console.error);
}

/** Dos notas: suben si es una buena noticia, bajan si no. */
export function playChime(isGood: boolean) {
  navigator.vibrate?.(isGood ? [120, 80, 120] : 400);
  if (context?.state !== "running") return;

  const notes = isGood ? [660, 880] : [440, 330];
  for (const [index, frequency] of notes.entries()) {
    const start = context.currentTime + index * 0.2;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.3, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.35);
  }
}
