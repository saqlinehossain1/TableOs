export function playAlertChime(kind: "waiter" | "kitchen") {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes =
      kind === "kitchen"
        ? [587.33, 880.0] // D5 -> A5 crisp kitchen bell
        : [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 soft chime

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.11;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
    // Free it, since a shift can sound hundreds of alerts.
    setTimeout(() => void ctx.close(), 1_000);
  } catch {
    // Ignore autoplay restrictions before user interaction.
  }
}
