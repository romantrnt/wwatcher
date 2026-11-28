const ORIGIN = 'https://github.com/romantrnt/wwatcher/releases';
const API = 'https://api.github.com/repos/romantrnt/wwatcher/releases?per_page=30';
const BUILD_TAG = 'v0.1.0-rc.1';
const TAG = /^v?(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})(?:-(alpha|beta|rc)\.(0|[1-9]\d{0,7}))?$/;
function version(tag) {
  const m = typeof tag === 'string' && TAG.exec(tag);
  return m ? [+m[1], +m[2], +m[3], m[4] ? ['alpha', 'beta', 'rc'].indexOf(m[4]) : 3, +(m[5] || 0)] : null;
}
function compare(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return Math.sign(a[i] - b[i]);
  return 0;
}
function bestRelease(list, platform, buildTag = BUILD_TAG) {
  const installed = version(buildTag);
  if (!installed || !Array.isArray(list)) return null;
  const ending = { linux: '-linux-x86_64.AppImage', win32: '-win-x64.exe', android: '-android-release.apk' }[platform];
  if (!ending) return null;
  let newest;
  for (const r of list) {
    const v = version(r?.tag_name);
    if (!v || r.draft !== false || (installed[3] === 3 && (r.prerelease || v[3] < 3))) continue;
    const name = 'wwatcher-' + v.slice(0, 3).join('.') + ending;
    const download = ORIGIN + '/download/' + r.tag_name + '/' + name;
    const asset = Array.isArray(r.assets) && r.assets.find(a => a?.name === name && a.browser_download_url === download && a.state === 'uploaded' && a.size > 0);
    if (!asset || (newest && compare(v, newest.version) <= 0)) continue;
    newest = {version:v, tag:r.tag_name, download, notes:ORIGIN + '/tag/' + r.tag_name, newer:compare(v, installed) > 0};
  }
  return newest || null;
}
async function checkRelease(platform, buildTag) {
  const response = await fetch(API, {headers:{accept:'application/vnd.github+json','user-agent':'wwatcher/' + buildTag}, redirect:'error', signal:AbortSignal.timeout(7000)});
  if (!response.ok) throw Error('Release request failed');
  let bytes = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 1_000_000) throw Error('Release list too large');
    chunks.push(chunk);
  }
  return bestRelease(JSON.parse(Buffer.concat(chunks).toString('utf8')), platform, buildTag);
}
module.exports = {BUILD_TAG, ORIGIN, version, compare, bestRelease, checkRelease};
