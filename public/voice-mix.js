export function clampGain(value) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;
}

export function normalizePeerMix(value) {
  return {gain:clampGain(value?.gain), muted:value?.muted===true};
}

// Both sliders are local. A peer adjustment never changes microphone gain.
export function effectiveGain(master, peer) {
  return clampGain(master) * clampGain(peer?.gain);
}
