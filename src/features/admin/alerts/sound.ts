"use client";

// A short two-tone chime made with Web Audio: no sound file to download. Browsers only allow
// sound after the person has tapped the page; unlockSound() is called from such a tap.

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  return context;
}

/** Call from a click or tap handler so later chimes may play. */
export function unlockSound() {
  void audio()?.resume();
}

export function playChime() {
  const ctx = audio();
  if (!ctx || ctx.state !== "running") return;
  [880, 1320].forEach((frequency, i) => {
    const start = ctx.currentTime + i * 0.18;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.17);
  });
}
