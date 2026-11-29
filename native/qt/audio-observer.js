(function(expectedOrigin) {
  // This runs only in the configured main document. It observes failure kinds,
  // never device identifiers, audio data, credentials or provider frames.
  if (window.top !== window || location.origin !== new URL(expectedOrigin).origin || window.__wwatcherNativeAudio) return;
  const media = navigator.mediaDevices;
  let state = media && typeof media.getUserMedia === 'function' ? 'idle' : 'unsupported';
  const failure = error => {
    if (error && /^(NotAllowedError|PermissionDeniedError|SecurityError)$/.test(error.name))
      return /system/i.test(String(error.message)) ? 'system-denied' : 'denied';
    if (error && /^(NotFoundError|DevicesNotFoundError)$/.test(error.name)) return 'missing';
    if (error && /^(NotReadableError|TrackStartError|AbortError|OverconstrainedError)$/.test(error.name)) return 'unavailable';
    return 'failed';
  };
  Object.defineProperty(window, '__wwatcherNativeAudio', {value:Object.freeze({get state(){return state;}})});
  if (state === 'unsupported') return;
  const original = media.getUserMedia;
  media.getUserMedia = new Proxy(original, {apply(target, receiver, args) {
    state = 'asking';
    let result;
    try { result = Reflect.apply(target, receiver, args); }
    catch (error) { state = failure(error); throw error; }
    return Promise.resolve(result).then(stream => {state = 'active'; return stream;}, error => {state = failure(error); throw error;});
  }});
})
