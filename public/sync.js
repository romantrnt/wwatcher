export function roomPosition(state, now) {
  return state.position + (state.playing ? Math.max(0, now - state.updatedAt) / 1000 : 0);
}
export function correction(state, player, now, force = false) {
  const duration = player.getDuration();
  const raw = roomPosition(state, now);
  const target = Math.max(0, Number.isFinite(duration) && duration > 0 ? Math.min(raw,duration) : raw);
  const current = player.getCurrentTime();
  return {target, seek: Number.isFinite(current) && Math.abs(current-target) > (force ? .18 : state.playing ? 1.1 : .35),
    play: state.playing && (Number.isFinite(duration) && duration > 0 ? target < duration - .12 : true)};
}
