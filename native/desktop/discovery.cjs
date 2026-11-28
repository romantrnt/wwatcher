const {version,compare} = require('./releases.cjs');
const INTERVAL_MS = 12 * 60 * 60 * 1000;
const DELAY_MS = 15 * 1000;
function shouldDiscover(last,build,now=Date.now()) {
  const at=last?.at;
  return last?.build!==build || !Number.isSafeInteger(at) || at<1 || at>now || now-at>=INTERVAL_MS;
}
// A saved notice is only a UI hint; it never supplies an installable candidate.
function availableHint(last,build) {
  const newer=version(last?.available), installed=version(build);
  return newer && installed && compare(newer,installed)>0 && (installed[3]!==3 || newer[3]===3) ? last.available : null;
}
module.exports={INTERVAL_MS,DELAY_MS,shouldDiscover,availableHint};
