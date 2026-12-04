// All sound is synthesized with WebAudio — no audio files, no network.
// One job: bleeps, pings and chimes that make a scan answer and a discovery
// land.

export function newAudio() {
  return { ctx: null, muted: false, thrustOsc: null, thrustGain: null };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
  } catch {
    return null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playScan(audio) {
  tone(audio, 880, 0.35, 'sine', 0.07, 1760);
  setTimeout(() => tone(audio, 1320, 0.25, 'sine', 0.05, 1980), 120);
}

export function playPickup(audio) {
  tone(audio, 660, 0.09, 'triangle', 0.09);
  setTimeout(() => tone(audio, 990, 0.12, 'triangle', 0.09), 70);
}

export function playDiscovery(audio) {
  // A little rising arpeggio: the discovery landing.
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => tone(audio, f, 0.3, 'sine', 0.07), i * 110);
  });
}

export function playDock(audio) {
  tone(audio, 220, 0.2, 'square', 0.05, 110);
}

export function playDamage(audio) {
  tone(audio, 140, 0.25, 'sawtooth', 0.09, 70);
}

export function playClick(audio) {
  tone(audio, 1200, 0.05, 'square', 0.04);
}

export function playWin(audio) {
  [523, 659, 784, 1046, 1318].forEach((f, i) => {
    setTimeout(() => tone(audio, f, 0.45, 'sine', 0.07), i * 140);
  });
}

// A soft filtered-noise hum while the ship thrusts; call every frame.
export function thrustHum(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensure(audio);
  if (!ctx) return;
  if (on && !audio.thrustOsc) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.0;
    gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    audio.thrustOsc = osc;
    audio.thrustGain = gain;
  } else if (!on && audio.thrustOsc) {
    const osc = audio.thrustOsc;
    const gain = audio.thrustGain;
    gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.08);
    setTimeout(() => { try { osc.stop(); } catch { /* already stopped */ } }, 120);
    audio.thrustOsc = null;
    audio.thrustGain = null;
  }
}
