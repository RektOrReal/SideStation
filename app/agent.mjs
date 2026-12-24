// Side Station: serves the iPhone deck and bridges it to apps, Wave Link 3, YouTube Music and Discord.
// No dependencies. Run: node agent.mjs  (or "Start Side Station.bat")
import http from 'node:http';
import https from 'node:https';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';
import { randomBytes, randomInt } from 'node:crypto';
import { networkInterfaces, cpus, totalmem, freemem, homedir } from 'node:os';
import { createInterface } from 'node:readline';

const DIR = dirname(fileURLToPath(import.meta.url));
const CFG_FILE = join(DIR, 'config.json');
const firstRun = !existsSync(CFG_FILE); // a fresh install: the setup page on the PC picks apps, mixer and music
const cfg = firstRun ? { port: 8080, apps: [] } : JSON.parse(readFileSync(CFG_FILE, 'utf8'));
// configs written before the setup page existed are the original Wave Link + YT Music deck
cfg.mixer ??= firstRun ? 'windows' : 'wavelink'; cfg.music ??= firstRun ? 'system' : 'pear';
cfg.discordMuteKeys ??= [17, 16, 18, 77]; cfg.setupDone ??= !firstRun; cfg.port ??= 8080;
const STATE_FILE = join(DIR, 'state.json'); // paired phone tokens + YT Music token. Keep private.
const st = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : {};
st.tokens ??= []; st.pearToken ??= '';
const save = () => writeFileSync(STATE_FILE, JSON.stringify(st, null, 1));
const expand = s => s.replace(/%(\w+)%/g, (_, k) => process.env[k] ?? '');
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);

// ---------- live events to phones (Server-Sent Events) ----------
const clients = new Set();
const emit = (event, data) => { const s = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) c.write(s); };
setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 25000);

// ---------- pairing ----------
const PIN = String(randomInt(0, 1e6)).padStart(6, '0'); // new PIN each start; paired phones stay paired
let pinFailures = 0;
const authed = req => { const m = /(?:^|;\s*)deck=([a-f0-9]{64})/.exec(req.headers.cookie || ''); return !!m && st.tokens.includes(m[1]); };

// ---------- apps ----------
let running = new Set();
function refreshRunning() {
  execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, maxBuffer: 8 << 20 }, (err, out) => {
    if (err) return;
    const now = new Set(out.split(/\r?\n/).map(l => l.split('","')[0].replace(/^"/, '').toLowerCase()).filter(Boolean));
    const changed = cfg.apps.some(a => now.has(a.process.toLowerCase()) !== running.has(a.process.toLowerCase()));
    running = now;
    if (changed) emit('apps', appsState());
  });
}
const appsState = () => cfg.apps.map(a => ({ id: a.id, name: a.name, running: running.has(a.process.toLowerCase()) }));
setInterval(refreshRunning, 2500); refreshRunning();

function run([cmd, ...args]) {
  const p = spawn(expand(cmd), args.map(expand), { detached: true, stdio: 'ignore', windowsHide: false });
  p.on('error', e => log('launch failed:', cmd, e.message)); p.unref();
}
function closeApp(a) {
  if (a.close) run(a.close);
  else execFile('taskkill', ['/IM', a.process], { windowsHide: true }, () => {});
  // apps that hide to the tray on close (Discord, YT Music) get force-closed if still running
  if (a.force) setTimeout(() => execFile('taskkill', ['/F', '/T', '/IM', a.process], { windowsHide: true }, () => setTimeout(refreshRunning, 500)), 3000);
  setTimeout(refreshRunning, 1500);
}

// ---------- Discord: global keybind via a long-lived PowerShell (fast, no per-press startup) ----------
let keyProc = null;
// Discord ignores .NET SendKeys; real keybd_event presses with short holds work (tested).
const KEY_LOOP = `Add-Type -Name K -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra); [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint code, uint type);'
while (($l = [Console]::In.ReadLine()) -ne $null) {
  $k = [int[]]($l -split ',')
  foreach ($v in $k) { [U.K]::keybd_event($v, [U.K]::MapVirtualKey($v, 0), 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 20 }
  Start-Sleep -Milliseconds 40; [array]::Reverse($k)
  foreach ($v in $k) { [U.K]::keybd_event($v, [U.K]::MapVirtualKey($v, 0), 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 10 }
}`;
function sendKeys(vks) { // vks: virtual-key codes pressed in order, e.g. [17,16,18,77] = Ctrl+Shift+Alt+M
  if (!keyProc || keyProc.exitCode !== null) {
    keyProc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(KEY_LOOP, 'utf16le').toString('base64')],
      { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  }
  keyProc.stdin.write(vks.join(',') + '\n');
}

// ---------- Wave Link 3 (local JSON-RPC WebSocket, unofficial) ----------
const WL_INFO = join(process.env.LOCALAPPDATA, 'Packages', 'Elgato.WaveLink_g54w8ztgkx496', 'LocalState', 'ws-info.json');
const WL = { connected: false, channels: [], mixes: [] };
let wl = null, wlId = 0; const wlPending = new Map();
const wlPublic = () => ({
  connected: WL.connected,
  mixes: WL.mixes.map(({ id, name, isMuted, level }) => ({ id, name, isMuted, level })),
  channels: WL.channels.map(c => ({ id: c.id, name: c.name, isMuted: c.isMuted, level: c.level, mixes: c.mixes,
    apps: (c.apps || []).map(a => a.name), hasIcon: !!c.image?.imgData })),
});
function wlCall(method, params = null) {
  return new Promise((res, rej) => {
    if (!wl || wl.readyState !== 1) return rej(new Error('Wave Link not connected'));
    const id = ++wlId; wlPending.set(id, { res, rej });
    wl.send(JSON.stringify({ id, jsonrpc: '2.0', method, params }));
    setTimeout(() => wlPending.delete(id) && rej(new Error(method + ' timed out')), 4000);
  });
}
let wlRefreshT = null;
async function wlRefresh() {
  try {
    const [{ channels }, { mixes }] = await Promise.all([wlCall('getChannels'), wlCall('getMixes')]);
    WL.channels = channels; WL.mixes = mixes; emitMixer();
  } catch (e) { log('Wave Link refresh:', e.message); }
}
function wlConnect() {
  let port;
  try { port = JSON.parse(readFileSync(WL_INFO, 'utf8')).port; } catch { return setTimeout(wlConnect, 5000); } // Wave Link not running
  const sock = new WebSocket(`ws://127.0.0.1:${port}`, { headers: { Origin: 'streamdeck://' } }); // 401 without this Origin
  wl = sock;
  sock.onopen = () => { WL.connected = true; log('Wave Link connected on', port); wlRefresh(); };
  sock.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.id && wlPending.has(m.id)) { const p = wlPending.get(m.id); wlPending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (/^(channel|mix)/.test(m.method || '')) { clearTimeout(wlRefreshT); wlRefreshT = setTimeout(wlRefresh, 40); }
  };
  sock.onerror = () => {};
  sock.onclose = () => {
    if (wl !== sock) return;
    if (WL.connected) log('Wave Link disconnected');
    WL.connected = false; emitMixer();
    for (const p of wlPending.values()) p.rej(new Error('Wave Link disconnected')); wlPending.clear();
    setTimeout(wlConnect, 3000);
  };
}
let wlStarted = false;
const wlEnsure = () => { if (!wlStarted && cfg.mixer === 'wavelink') { wlStarted = true; wlConnect(); } };
wlEnsure();

// ---------- YouTube Music (th-ch / Pear) API Server plugin ----------
const PEAR = 'http://127.0.0.1:26538';
let pearAuthing = null, pearWsUp = false;
const pearAuth = () => pearAuthing ??= fetch(`${PEAR}/auth/deck-agent`, { method: 'POST' })
  .then(async r => { if (!r.ok) throw new Error('YT Music auth ' + r.status); st.pearToken = (await r.json()).accessToken; save(); log('YT Music authorized'); })
  .finally(() => { pearAuthing = null; });
async function pearFetch(method, path, body) {
  if (!st.pearToken) await pearAuth();
  const go = () => fetch(`${PEAR}/api/v1${path}`, { method, body,
    headers: { Authorization: 'Bearer ' + st.pearToken, ...(body ? { 'Content-Type': 'application/json' } : {}) } });
  let r = await go();
  if (r.status === 401 || r.status === 403) { st.pearToken = ''; save(); await pearAuth(); r = await go(); }
  return r;
}
const PEAR_ROUTES = /^\/(previous|next|play|pause|toggle-play|like|dislike|shuffle|toggle-mute|seek-to|volume|switch-repeat|song|repeat-mode|like-state|queue|queue\/next)$/;
function pearWsConnect() {
  if (cfg.music !== 'pear') return setTimeout(pearWsConnect, 5000); // another player was picked in setup
  // v3.12 checks the JWT on the live feed too, passed as ?token= (localhost only)
  if (!st.pearToken) return setTimeout(pearWsConnect, 3000); // first REST call gets the token
  const sock = new WebSocket(`${PEAR.replace('http', 'ws')}/api/v1/ws?token=${encodeURIComponent(st.pearToken)}`);
  let opened = false;
  sock.onopen = () => { opened = true; };
  sock.onmessage = e => {
    if (!pearWsUp) { pearWsUp = true; emit('status', status()); log('YT Music live feed connected'); }
    try { emit('pear', JSON.parse(e.data)); } catch {}
  };
  sock.onerror = () => {};
  sock.onclose = e => {
    if (pearWsUp) { pearWsUp = false; emit('status', status()); }
    if (e.code === 1008) { log('YT Music live feed refused the token; asking again on next request'); st.pearToken = ''; save(); }
    setTimeout(pearWsConnect, opened ? 1000 : 3000);
  };
}
pearWsConnect();
// shortcut: Discord exposes no mute state without an RPC app, so the deck tracks its own presses; mutes made in Discord itself aren't seen (hold the tile to resync)
const MUSIC = { ytmusic: { musicApp: 'youtube-music', musicName: 'YT Music' }, spotify: { musicApp: 'Spotify', musicName: 'Spotify' },
  chrome: { musicApp: 'chrome', musicName: 'Chrome' }, edge: { musicApp: 'MSEdge', musicName: 'Edge' }, any: { musicApp: '', musicName: 'Music' } };
const status = () => ({ wavelink: WL.connected, pearLive: cfg.music === 'pear' ? pearWsUp : !!SYS.song, discordMuted: !!st.discordMuted,
  music: cfg.music, musicName: cfg.musicName || 'YT Music', mixerName: { windows: 'Windows mixer', sonar: 'Sonar' }[cfg.mixer] || 'Wave Link',
  discord: cfg.apps.some(x => x.id === 'discord'), claude: cfg.claude !== false,
  rgb: st.rgb || null, rgbProfiles: Object.keys(cfg.rgb?.profiles || {}) });

// ---------- RGB profiles: press named buttons in L-Connect 3 and MSI Center ----------
// both apps run as admin, and Windows only lets an admin program press their buttons, so Side Station runs as admin on this PC
const RGB_WINS = ['lconnect', 'lconnectpop', 'msi'];
const rgbRun = q => new Promise(done => {
  const c = execFile('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(DIR, 'rgb.ps1')],
    { windowsHide: true, timeout: 30000, maxBuffer: 16 << 20 }, (e, out) => {
      try { done(JSON.parse(String(out).trim().split('\n').pop())); } catch { done({ ok: false, error: e?.message || 'no answer from rgb.ps1' }); } });
  c.stdin.end(JSON.stringify(q) + '\n');
});
const RGB_OPEN = { lconnect: [join(process.env.ProgramFiles || 'C:\\Program Files', 'Lian-Li', 'L-Connect 3', 'L-Connect 3.exe')],
  msi: ['explorer.exe', 'shell:AppsFolder\\9426MICRO-STARINTERNATION.MSICenter_kzh8wxbdkxb8p!App'] };
let rgbBusy = false;
// a profile is a list of steps in config.json: { win, name, type?, nth?, state?, mouse? } presses; { wait: ms } pauses
async function rgbProfile(name) {
  const steps = cfg.rgb?.profiles?.[name]; if (!steps) throw new Error('No RGB profile "' + name + '"');
  if (rgbBusy) throw new Error('Still switching the last profile');
  rgbBusy = true;
  try {
    for (const s of steps) {
      if (s.wait) { await new Promise(r => setTimeout(r, Math.min(s.wait, 10000))); continue; }
      if (!RGB_WINS.includes(s.win)) throw new Error('Bad step window ' + s.win);
      let r = await rgbRun({ op: 'press', ...s });
      if (!r.ok && /isn't open/.test(r.error) && RGB_OPEN[s.win]) { // app closed to the tray: open it and try again
        spawn(RGB_OPEN[s.win][0], RGB_OPEN[s.win].slice(1), { detached: true, stdio: 'ignore' }).unref();
        await new Promise(r2 => setTimeout(r2, 9000)); r = await rgbRun({ op: 'press', ...s });
      }
      if (!r.ok) throw new Error(r.error);
      await new Promise(r2 => setTimeout(r2, s.after ?? 500));
    }
    st.rgb = name; save(); emit('status', status()); log('RGB profile:', name);
  } finally { rgbBusy = false; }
}

// ---------- Windows bridge (winbridge.ps1): what's playing in any player + per-app volume ----------
const SYS = { song: null, media: null, art: null, audio: null, icons: new Map(), sig: '', lastPos: 0, at: 0 };
let bridge = null, bridgeErrAt = 0;
const bridgeNeeded = () => cfg.mixer === 'windows' || cfg.music === 'system';
function bridgeStart() {
  if (bridge || !bridgeNeeded()) return;
  const b = bridge = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(DIR, 'winbridge.ps1')],
    { windowsHide: true, env: { ...process.env, DECK_MUSIC: cfg.music === 'system' ? (cfg.musicApp || '') : '' } });
  createInterface({ input: b.stdout }).on('line', l => { let o; try { o = JSON.parse(l); } catch { return; } bridgeMsg(o); });
  b.stderr.on('data', d => { if (Date.now() - bridgeErrAt > 60000) { bridgeErrAt = Date.now(); log('bridge:', String(d).trim().slice(0, 300)); } });
  b.on('error', e => log('bridge failed:', e.message));
  b.on('exit', () => {
    if (bridge !== b) return; // replaced on purpose
    bridge = null; SYS.audio = null; SYS.song = null; emitMixer(); emit('status', status()); setTimeout(bridgeStart, 5000);
  });
}
function bridgeRestart() { const b = bridge; bridge = null; SYS.song = null; SYS.media = null; if (b) { b.stdin.end(); b.kill(); } bridgeStart(); }
const bridgeSend = o => { if (!bridge?.stdin.writable) throw new Error('The Windows helper isn’t running'); bridge.stdin.write(JSON.stringify(o) + '\n'); };
function bridgeMsg(o) {
  if (o.t === 'icon') SYS.icons.set(o.id, Buffer.from(o.png, 'base64'));
  else if (o.t === 'art') SYS.art = { key: o.key, buf: Buffer.from(o.b64, 'base64'), n: (SYS.art?.n || 0) + 1 };
  else if (o.t === 'media') sysMedia(o);
  else if (o.t === 'audio') {
    const was = JSON.stringify(SYS.audio); SYS.audio = { master: o.master, apps: o.apps || [] };
    if (JSON.stringify(SYS.audio) !== was) { if (cfg.mixer === 'windows') emitMixer(); sysEmitSong(true); }
  } else if (o.t === 'err' && Date.now() - bridgeErrAt > 60000) { bridgeErrAt = Date.now(); log('bridge:', o.msg); }
}
// media app id (e.g. Spotify.exe, chrome, MSEdge) -> the process id the bridge uses for its volume
const procOf = x => /spotify/i.test(x) ? 'spotify' : /chrome/i.test(x) ? 'chrome' : /msedge/i.test(x) ? 'msedge' : /youtube-music/i.test(x) ? 'youtube-music'
  : String(x || '').toLowerCase().replace(/\.exe$/, '').replace(/[^a-z0-9]+/g, '-');
const musicVol = () => SYS.audio?.apps.find(x => x.id === procOf(SYS.media?.app));
function sysMedia(m) {
  const had = !!SYS.song; SYS.media = m;
  SYS.song = m.title ? { title: m.title, artist: m.artist, album: m.album, videoId: '', isPaused: !m.playing, songDuration: Math.round(m.dur) || 0,
    elapsedSeconds: m.pos, imageSrc: SYS.art?.key === m.key ? '/api/media/art?n=' + SYS.art.n : '' } : null;
  if (had !== !!SYS.song) emit('status', status());
  sysEmitSong(false);
}
// phones get the same live events as from YT Music's own feed, so the remote works unchanged
function sysEmitSong(force) {
  if (cfg.music !== 'system') return;
  const m = SYS.media || {}, v = musicVol();
  const sig = JSON.stringify([SYS.song?.title, SYS.song?.artist, SYS.song?.imageSrc, m.playing, m.dur, v?.level, v?.muted]);
  const expected = SYS.lastPos + (m.playing ? (Date.now() - SYS.at) / 1000 : 0);
  if (!force && sig === SYS.sig && Math.abs((m.pos || 0) - expected) < 3) return;
  SYS.sig = sig; SYS.lastPos = m.pos || 0; SYS.at = Date.now();
  emit('pear', { type: 'PLAYER_INFO', song: SYS.song, isPlaying: !!m.playing, position: m.pos || 0, volume: v ? Math.round(v.level * 100) : undefined, muted: !!v?.muted });
}
async function sysPear(req, res, path) {
  const v = musicVol(), b = req.method === 'POST' ? await readBody(req) : {};
  if (req.method === 'GET' && path === '/song') return SYS.song ? send(res, 200, SYS.song) : send(res, 204);
  if (req.method === 'GET' && path === '/volume') return send(res, 200, { state: v ? Math.round(v.level * 100) : 100, isMuted: !!v?.muted });
  if (req.method === 'POST') {
    const cmd = { '/toggle-play': 'toggle', '/play': 'play', '/pause': 'pause', '/next': 'next', '/previous': 'prev', '/seek-to': 'seek' }[path];
    if (cmd) { bridgeSend({ op: 'media', cmd, sec: Number(b.seconds) || 0 }); return send(res, 204); }
    if (path === '/volume' || path === '/toggle-mute') {
      if (!v) return send(res, 409, { error: 'The player isn’t making sound yet' });
      bridgeSend(path === '/volume' ? { op: 'app', id: v.id, level: lvl(Number(b.volume) / 100), muted: false } : { op: 'app', id: v.id, muted: !v.muted });
      return send(res, 204);
    }
  }
  return send(res, 404, { error: 'Not available for this player' });
}
const winMixer = () => ({ connected: !!SYS.audio,
  mixes: SYS.audio ? [{ id: 'master', name: 'PC volume', level: SYS.audio.master.level, isMuted: SYS.audio.master.muted }] : [],
  channels: (SYS.audio?.apps || []).map(x => ({ id: x.id, name: x.name, level: x.level, isMuted: x.muted, apps: [x.name], hasIcon: SYS.icons.has(x.id) })) });
// ---------- SteelSeries Sonar: the unofficial local API that GG's own window uses ----------
const SONAR = { base: null, data: null, mode: null, sig: '' };
// current GG keeps this file in SteelSeries\GG; older installs used SteelSeries Engine 3
const SONAR_CORES = ['GG', 'SteelSeries Engine 3'].map(d => join(process.env.ProgramData || 'C:\\ProgramData', 'SteelSeries', d, 'coreProps.json'));
const sonarCore = () => SONAR_CORES.find(p => existsSync(p)) || SONAR_CORES[0];
const SONAR_CH = [['game', 'Game'], ['chatRender', 'Chat'], ['media', 'Media'], ['aux', 'Aux'], ['chatCapture', 'Mic']];
// GG's discovery address is localhost with a self-signed certificate it makes on every start, so it can't be verified
const ggGet = (addr, p) => new Promise((ok, no) => {
  const [host, port] = addr.split(':');
  https.get({ host, port, path: p, rejectUnauthorized: false, timeout: 2000 }, r => {
    let b = ''; r.on('data', d => b += d); r.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { no(e); } });
  }).on('error', no).on('timeout', function () { this.destroy(new Error('timeout')); });
});
async function sonarFind() {
  const s = (await ggGet(JSON.parse(readFileSync(sonarCore(), 'utf8')).ggEncryptedAddress, '/subApps')).subApps?.sonar;
  if (!s?.isEnabled || !s.isRunning || !s.metadata?.webServerAddress) throw new Error('Sonar is off');
  return s.metadata.webServerAddress.replace(/\/$/, '');
}
const sonarReq = (p, method = 'GET') => fetch(SONAR.base + p, { method, signal: AbortSignal.timeout(2000) })
  .then(r => { if (!r.ok) throw new Error('Sonar answered ' + r.status); return r.json(); });
async function sonarPoll() {
  if (cfg.mixer === 'sonar') {
    try {
      SONAR.base ??= await sonarFind();
      SONAR.mode = /^stream/i.test(await sonarReq('/mode/')) ? 'stream' : 'classic';
      SONAR.data = await sonarReq(SONAR.mode === 'stream' ? '/volumeSettings/streamer' : '/volumeSettings/classic');
    } catch { SONAR.base = null; SONAR.data = null; } // GG restarts on a new port: look it up again next time
    const sig = JSON.stringify([SONAR.mode, SONAR.data]); if (sig !== SONAR.sig) { SONAR.sig = sig; emitMixer(); }
  }
  setTimeout(sonarPoll, 1500);
}
// streamer mode: every channel has two sliders, what you hear (monitoring) and what the stream gets (streaming),
// shown on the phone like Wave Link's two mixes
const SONAR_MIX = [['monitoring', 'Monitoring'], ['streaming', 'Stream']];
const sv = x => ({ level: x?.volume ?? 0, isMuted: !!x?.muted });
// the master's spot in streamer data isn't in any capture: try masters, then a "master" device
const sonarMaster = (d, s) => d.masters?.stream?.[s] ?? d.devices?.master?.stream?.[s] ?? { volume: 1, muted: false };
const sonarMixer = () => {
  const d = SONAR.data, chat = id => id === 'chatRender' ? ['Discord'] : []; // Discord's audio is Sonar's Chat channel
  if (!d) return { connected: false, mixes: [], channels: [] };
  if (SONAR.mode === 'stream') return { connected: true,
    mixes: SONAR_MIX.map(([id, name]) => ({ id, name, ...sv(sonarMaster(d, id)) })),
    channels: SONAR_CH.map(([id, name]) => { const mixes = SONAR_MIX.map(([s]) => ({ mixId: s, ...sv(d.devices?.[id]?.stream?.[s]) }));
      return { id, name, level: mixes[0].level, isMuted: mixes.every(m => m.isMuted), mixes, apps: chat(id), hasIcon: false }; }) };
  return { connected: true, mixes: [{ id: 'master', name: 'Sonar master', ...sv(d.masters?.classic) }],
    channels: SONAR_CH.map(([id, name]) => ({ id, name, ...sv(d.devices?.[id]?.classic), apps: chat(id), hasIcon: false })) };
};
// slider: null in classic mode; in streamer mode null means both sliders (the Discord Audio tile mutes both)
async function sonarSet(id, slider, level, muted) {
  if (!SONAR.data) throw new Error('Sonar isn’t reachable. Is SteelSeries GG open with Sonar on?');
  let d;
  if (SONAR.mode === 'stream') for (const s of slider ? [slider] : SONAR_MIX.map(x => x[0])) {
    if (level !== null) d = await sonarReq(`/volumeSettings/streamer/${s}/${id}/volume/${level}`, 'PUT');
    if (muted !== null) d = await sonarReq(`/volumeSettings/streamer/${s}/${id}/isMuted/${muted}`, 'PUT');
  } else {
    if (level !== null) d = await sonarReq(`/volumeSettings/classic/${id}/Volume/${level}`, 'PUT');
    if (muted !== null) d = await sonarReq(`/volumeSettings/classic/${id}/Mute/${muted}`, 'PUT');
  }
  if (d?.masters || d?.devices) { SONAR.data = d; SONAR.sig = ''; emitMixer(); }
}
sonarPoll();
const mixerPublic = () => cfg.mixer === 'windows' ? winMixer() : cfg.mixer === 'sonar' ? sonarMixer() : wlPublic();
function emitMixer() { emit('wavelink', mixerPublic()); }
bridgeStart();

// ---------- setup: detects apps on this PC; only reachable from the PC itself ----------
const psJson = cmd => new Promise(res => execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd + ' | ConvertTo-Json -Compress'],
  { windowsHide: true, maxBuffer: 8 << 20 }, (e, out) => { try { const j = JSON.parse(out); res(Array.isArray(j) ? j : j ? [j] : []); } catch { res([]); } }));
async function detect() {
  const L = process.env.LOCALAPPDATA || '', A = process.env.APPDATA || '', PF = process.env.ProgramFiles || 'C:\\Program Files',
    PF86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const first = (...ps) => ps.find(x => x && existsSync(x)) || null;
  const [procs, store, pearApi] = await Promise.all([
    psJson('Get-Process | Where-Object Path | Select-Object Name,Path -Unique'),
    psJson('Get-AppxPackage -Name SpotifyAB.SpotifyMusic | Select-Object PackageFamilyName'),
    fetch(PEAR + '/api/v1/song', { signal: AbortSignal.timeout(1500) }).then(() => true, () => false)]);
  // a running copy's path, unless it's a portable app's temporary unpacked copy (gone after it closes)
  const runningPath = (n, notTemp) => procs.find(x => String(x.Name).toLowerCase() === n && !(notTemp && /\\temp\\/i.test(x.Path)))?.Path || null;
  const portable = re => { for (const f of ['Desktop', 'Downloads'].map(x => join(homedir(), x))) {
    try { const hit = readdirSync(f).find(n => re.test(n)); if (hit) return join(f, hit); } catch {} } return null; };
  const spotifyExe = first(join(A, 'Spotify', 'Spotify.exe')), spotifyStore = store[0]?.PackageFamilyName;
  return {
    discord: first(join(L, 'Discord', 'Update.exe')),
    steam: first(join(PF86, 'Steam', 'steam.exe'), join(PF, 'Steam', 'steam.exe')),
    chrome: first(join(PF, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(PF86, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(L, 'Google', 'Chrome', 'Application', 'chrome.exe')),
    edge: first(join(PF86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(PF, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    spotify: spotifyExe ? [spotifyExe] : spotifyStore ? ['explorer.exe', 'shell:AppsFolder\\' + spotifyStore + '!Spotify'] : null,
    ytmusic: first(join(L, 'Programs', 'youtube-music', 'YouTube Music.exe')) || portable(/^youtube-music.*.exe$/i) || runningPath('youtube music', true),
    pearApi, sonar: SONAR_CORES.some(p => existsSync(p)) || existsSync(join(PF, 'SteelSeries', 'GG')), waveLink: existsSync(dirname(WL_INFO)), claude: existsSync(join(homedir(), '.claude')),
  };
}
const appDefs = d => ({
  discord: d.discord && { id: 'discord', name: 'Discord', process: 'Discord.exe', force: true, launch: [d.discord, '--processStart', 'Discord.exe'] },
  steam: d.steam && { id: 'steam', name: 'Steam', process: 'steam.exe', launch: [d.steam], close: [d.steam, '-shutdown'] },
  chrome: d.chrome && { id: 'chrome', name: 'Chrome', process: 'chrome.exe', launch: [d.chrome] },
  edge: d.edge && { id: 'edge', name: 'Edge', process: 'msedge.exe', launch: [d.edge] },
  spotify: d.spotify && { id: 'spotify', name: 'Spotify', process: 'Spotify.exe', force: true, launch: d.spotify },
  ytmusic: d.ytmusic && { id: 'ytmusic', name: 'YT Music', process: 'YouTube Music.exe', force: true, launch: [d.ytmusic] },
});
const lanUrls = () => Object.values(networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254'))
  .map(i => `http://${i.address}:${cfg.port}`);
const validKeys = k => Array.isArray(k) && k.length >= 2 && k.length <= 5 && k.every(v => Number.isInteger(v) && v >= 8 && v <= 254);
async function setupRoute(req, res, p) {
  // the PC only, by address and by name (stops other devices and DNS-rebinding pages)
  if (!isLocal(req) || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(res, 403, { error: 'Setup only opens on the PC itself' });
  if (p === '/setup' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': TYPES.html, 'Cache-Control': 'no-cache' }); return res.end(readFileSync(join(DIR, 'setup.html')));
  }
  if (req.method === 'POST' && req.headers['x-deck'] !== '1') return send(res, 403, { error: 'bad request' }); // custom header blocks cross-site posts
  if (p === '/api/setup' && req.method === 'GET') {
    const chosenMusic = cfg.music === 'pear' ? 'ytmusic' : Object.keys(MUSIC).find(k => MUSIC[k].musicApp === (cfg.musicApp || '')) || 'any';
    return send(res, 200, { detected: await detect(), pin: PIN, urls: lanUrls(), done: cfg.setupDone,
      current: { mixer: cfg.mixer, music: chosenMusic, apps: cfg.apps.map(x => x.id), discordMuteKeys: cfg.discordMuteKeys, claude: cfg.claude !== false } });
  }
  if (p === '/api/setup/discord-test' && req.method === 'POST') {
    const { keys } = await readBody(req); if (!validKeys(keys)) return send(res, 400, { error: 'Pick a shortcut with a modifier and a key' });
    sendKeys(keys); return send(res, 200, { ok: true });
  }
  if (p === '/api/setup/save' && req.method === 'POST') {
    const b = await readBody(req), d = await detect(), defs = appDefs(d);
    if (!['wavelink', 'windows', 'sonar'].includes(b.mixer) || !MUSIC[b.music]) return send(res, 400, { error: 'Pick a mixer and a music app' });
    if (b.discordMuteKeys !== undefined && !validKeys(b.discordMuteKeys)) return send(res, 400, { error: 'Pick a shortcut with a modifier and a key' });
    const pear = b.music === 'ytmusic' && d.pearApi; // full remote only when YT Music's API Server plugin is on
    Object.assign(cfg, { mixer: b.mixer, music: pear ? 'pear' : 'system', ...MUSIC[b.music], apps: (b.apps || []).map(k => defs[k]).filter(Boolean),
      discordMuteKeys: b.discordMuteKeys || cfg.discordMuteKeys, claude: !!b.claude, setupDone: true });
    writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); log('Setup saved:', cfg.mixer, 'mixer,', cfg.musicName, cfg.music === 'pear' ? '(full remote)' : '');
    wlEnsure(); bridgeRestart(); refreshRunning(); emit('apps', appsState()); emitMixer(); emit('status', status());
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'not found' });
}

// ---------- PC monitor: CPU/RAM from Node, GPU from one long-lived nvidia-smi ----------
// shortcut: no CPU temperature or FPS (Windows needs an admin sensor tool / frame counter for those); add LibreHardwareMonitor + PresentMon to get them
const MON = { cpu: 0, ramUsed: 0, ramTotal: totalmem(), gpu: null };
const cpuSnap = () => { let idle = 0, total = 0; for (const c of cpus()) { for (const k in c.times) total += c.times[k]; idle += c.times.idle; } return { idle, total }; };
let cpuPrev = cpuSnap();
setInterval(() => {
  const now = cpuSnap(), dt = now.total - cpuPrev.total;
  MON.cpu = dt ? Math.round(100 * (1 - (now.idle - cpuPrev.idle) / dt)) : 0; cpuPrev = now;
  MON.ramUsed = totalmem() - freemem();
  if (clients.size) emit('monitor', MON);
}, 2000);
(function gpuWatch() {
  const p = spawn('nvidia-smi', ['--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,fan.speed', '--format=csv,noheader,nounits', '-l', '2'], { windowsHide: true });
  let buf = '';
  p.stdout.on('data', d => {
    buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop();
    const f = (lines.filter(Boolean).pop() || '').split(',').map(s => s.trim()); if (f.length < 7) return;
    const n = i => { const v = Number(f[i]); return Number.isFinite(v) ? v : null; };
    MON.gpu = { name: f[0].replace(/^NVIDIA GeForce /, ''), temp: n(1), load: n(2), memUsed: n(3), memTotal: n(4), power: n(5), fan: n(6) };
  });
  p.on('error', () => { MON.gpu = null; }); // no NVIDIA card/driver: the page just hides the GPU cards
  p.on('exit', () => { MON.gpu = null; setTimeout(gpuWatch, 10000); });
})();

// ---------- Claude command center: Claude Code hooks report here; the phone answers permission requests ----------
// Hooks are accepted from this PC only. Only a paired phone can answer, and only allow-once / deny for one request.
const CL = { sessions: new Map(), pending: new Map() };
const isLocal = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const clPublic = () => ({ sessions: [...CL.sessions.values()].sort((x, y) => y.at - x.at), pending: [...CL.pending.values()].map(({ res, timer, ...p }) => p) });
const clEmit = () => emit('claude', clPublic());
function clTouch(h, state) {
  if (!h.session_id) return null;
  let s = CL.sessions.get(h.session_id);
  if (!s) CL.sessions.set(h.session_id, s = { id: h.session_id, agents: 0, state: 'idle' });
  if (h.cwd) { s.cwd = h.cwd; s.project = basename(h.cwd); }
  if (h.session_title) s.title = h.session_title;
  if (state) s.state = state;
  s.at = Date.now(); return s;
}
const toolSummary = (i = {}) => String(i.command ?? i.file_path ?? i.url ?? i.path ?? i.pattern ?? JSON.stringify(i)).slice(0, 400);
function clResolve(id, decision) { // decision null = no answer: Claude falls back to its normal on-screen prompt
  const p = CL.pending.get(id); if (!p) return false;
  clearTimeout(p.timer); CL.pending.delete(id);
  send(p.res, 200, decision ? { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } } : {});
  const s = CL.sessions.get(p.sessionId); if (s && decision) s.state = 'working';
  clEmit(); return true;
}
setInterval(() => { for (const [id, s] of CL.sessions) if (Date.now() - s.at > 12 * 3600e3) CL.sessions.delete(id); }, 3600e3);
async function clHook(req, res, p) {
  if (!isLocal(req)) return send(res, 403, { error: 'local only' });
  const h = await readBody(req, 5e6), e = h.hook_event_name;
  if (p === '/hook/permission') {
    const s = clTouch(h, 'waiting');
    if (!s || !clients.size) { clEmit(); return send(res, 200, {}); } // no phone watching: don't hold up the normal prompt
    const id = randomBytes(8).toString('hex');
    CL.pending.set(id, { id, sessionId: s.id, project: s.project || '', tool: String(h.tool_name || 'Tool'), summary: toolSummary(h.tool_input), at: Date.now(), res,
      timer: setTimeout(() => clResolve(id, null), (cfg.claudeWaitSeconds ?? 100) * 1000) });
    res.on('close', () => { const q = CL.pending.get(id); if (q) { clearTimeout(q.timer); CL.pending.delete(id); clEmit(); } }); // answered on the PC / session stopped
    return clEmit();
  }
  if (e === 'SessionEnd') CL.sessions.delete(h.session_id);
  else {
    const note = h.notification_type === 'permission_prompt' ? 'waiting' : h.notification_type === 'idle_prompt' ? 'idle' : null;
    const s = clTouch(h, { UserPromptSubmit: 'working', Stop: 'idle', Notification: note }[e] || null);
    if (s && e === 'UserPromptSubmit') s.prompt = String(h.prompt || '').replace(/\s+/g, ' ').slice(0, 140);
    if (s && e === 'SubagentStart') s.agents++;
    if (s && e === 'SubagentStop') s.agents = Math.max(0, s.agents - 1);
    if (s && e === 'Stop') s.agents = 0;
  }
  clEmit(); return send(res, 200, {});
}

// ---------- HTTP ----------
const send = (res, code, obj, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(obj === undefined ? '' : JSON.stringify(obj)); };
const readBody = (req, max = 10000) => new Promise((res, rej) => {
  let s = ''; req.on('data', d => { s += d; if (s.length > max) { rej(new Error('too large')); req.destroy(); } });
  req.on('end', () => { try { res(s ? JSON.parse(s) : {}); } catch { rej(new Error('bad json')); } });
});
const STATIC = { '/': 'deck.html', '/ytm': 'remote.html', '/icon.png': 'icon.png', '/glass.css': 'glass.css', '/theme.js': 'theme.js' };
const TYPES = { html: 'text/html; charset=utf-8', png: 'image/png', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8' };
// album art is proxied so the page can read its pixels for the color theme (cross-origin canvases are locked)
const ART_HOSTS = /(^|\.)(ytimg\.com|googleusercontent\.com|ggpht\.com)$/;
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const lvl = v => Math.min(1, Math.max(0, Number(v)));

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  try {
    if (req.method === 'GET' && STATIC[p]) {
      const f = STATIC[p];
      res.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()], 'Cache-Control': 'no-cache' });
      return res.end(readFileSync(join(DIR, f)));
    }
    if (p === '/pair' && req.method === 'POST') {
      if (pinFailures >= 5) return send(res, 429, { error: 'Too many wrong PINs. Restart Side Station.' });
      const { pin } = await readBody(req);
      if (String(pin) !== PIN) { pinFailures++; return send(res, 403, { error: 'Wrong PIN' }); }
      const token = randomBytes(32).toString('hex'); st.tokens.push(token); save(); log('New phone paired');
      return send(res, 200, { ok: true }, { 'Set-Cookie': `deck=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=315360000` });
    }
    if (p === '/setup' || p.startsWith('/api/setup')) return await setupRoute(req, res, p);
    // lists or presses controls in the RGB apps, to record profiles; this PC only, like setup
    if ((p === '/api/rgb-dev' || p === '/api/restart') && req.method === 'POST') {
      if (!isLocal(req) || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') || req.headers['x-deck'] !== '1') return send(res, 403, { error: 'PC only' });
      // Side Station runs as admin, so only it can end itself; start it again with: schtasks /Run /TN SideStation
      if (p === '/api/restart') { send(res, 200, { ok: true }); setTimeout(() => process.exit(0), 300); return; }
      const b = await readBody(req);
      if (!['dump', 'press'].includes(b.op) || !RGB_WINS.includes(b.win)) return send(res, 400, { error: 'op: dump|press, win: ' + RGB_WINS.join('|') });
      return send(res, 200, await rgbRun(b));
    }
    if ((p === '/hook/event' || p === '/hook/permission') && req.method === 'POST') return await clHook(req, res, p);
    if (!p.startsWith('/api/')) return send(res, 404, { error: 'not found' });
    if (!authed(req)) return send(res, 401, { error: 'not paired' });

    if (p === '/api/state') return send(res, 200, { apps: appsState(), wavelink: mixerPublic(), status: status(), monitor: MON, claude: clPublic() });
    if (p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`event: apps\ndata: ${JSON.stringify(appsState())}\n\nevent: wavelink\ndata: ${JSON.stringify(mixerPublic())}\n\nevent: status\ndata: ${JSON.stringify(status())}\n\n`);
      clients.add(res); req.on('close', () => clients.delete(res)); return;
    }
    let m;
    if ((m = /^\/api\/apps\/([\w-]+)\/(launch|close)$/.exec(p)) && req.method === 'POST') {
      const a = cfg.apps.find(x => x.id === m[1]); if (!a) return send(res, 404, { error: 'unknown app' });
      m[2] === 'launch' ? run(a.launch) : closeApp(a); log(m[2], a.name);
      setTimeout(refreshRunning, 1500); return send(res, 200, { ok: true });
    }
    if (p === '/api/art' && req.method === 'GET') {
      let u; try { u = new URL(url.searchParams.get('u')); } catch { return send(res, 400, { error: 'bad url' }); }
      if (u.protocol !== 'https:' || !ART_HOSTS.test(u.hostname)) return send(res, 403, { error: 'host not allowed' });
      const r = await fetch(u, { redirect: 'error' });
      const type = r.headers.get('content-type') || '';
      if (!r.ok || !type.startsWith('image/')) return send(res, 502, { error: 'art fetch failed' });
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'private, max-age=86400' });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    if (p === '/api/claude/answer' && req.method === 'POST') {
      const b = await readBody(req); const pend = CL.pending.get(String(b.id)); if (!pend) return send(res, 404, { error: 'Already answered' });
      log('Claude request', b.allow === true ? 'allowed' : 'denied', 'from the deck:', pend.tool, '-', pend.project);
      clResolve(pend.id, b.allow === true ? { behavior: 'allow' } : { behavior: 'deny', message: 'Denied from Side Station' }); return send(res, 200, { ok: true });
    }
    if ((m = /^\/api\/rgb\/([\w-]+)$/.exec(p)) && req.method === 'POST') {
      try { await rgbProfile(m[1]); return send(res, 200, { ok: true }); } catch (e) { return send(res, 502, { error: e.message }); }
    }
    if (p === '/api/discord/toggle-mute' && req.method === 'POST') { sendKeys(cfg.discordMuteKeys); st.discordMuted = !st.discordMuted; save(); emit('status', status()); return send(res, 200, { ok: true, muted: st.discordMuted }); }
    if (p === '/api/discord/resync' && req.method === 'POST') { st.discordMuted = !st.discordMuted; save(); emit('status', status()); return send(res, 200, { ok: true, muted: st.discordMuted }); }
    if (p === '/api/media/art') {
      if (!SYS.art) return send(res, 404, { error: 'no art' });
      res.writeHead(200, { 'Content-Type': SYS.art.buf[0] === 0x89 ? 'image/png' : 'image/jpeg', 'Cache-Control': 'private, max-age=86400' }); return res.end(SYS.art.buf);
    }
    if (cfg.mixer === 'sonar' && /^\/api\/wavelink\/(channel|mix)$/.test(p) && req.method === 'POST') {
      const b = await readBody(req), isMix = p.endsWith('/mix'), id = isMix ? 'master' : b.id;
      if (id !== 'master' && !SONAR_CH.some(c => c[0] === id)) return send(res, 404, { error: 'unknown channel' });
      const slider = s => SONAR_MIX.some(x => x[0] === s) ? s : null;
      // a fader for one slider comes as { mixes: [{ mixId, level | isMuted }] }; a mix fader names its slider as id
      const ch = Array.isArray(b.mixes) && b.mixes[0] ? { ...b.mixes[0], s: slider(b.mixes[0].mixId) } : { ...b, s: isMix ? slider(b.id) : null };
      if (Array.isArray(b.mixes) && !ch.s) return send(res, 404, { error: 'unknown mix' });
      try { await sonarSet(id, ch.s, ch.level === undefined ? null : lvl(ch.level), typeof ch.isMuted === 'boolean' ? ch.isMuted : null); }
      catch (e) { return send(res, 502, { error: e.message }); }
      return send(res, 200, { ok: true });
    }
    if (cfg.mixer === 'windows' && /^\/api\/wavelink\/(channel|mix)$/.test(p) && req.method === 'POST') {
      const b = await readBody(req), isMix = p.endsWith('/mix');
      if (!isMix && !SYS.audio?.apps.some(x => x.id === b.id)) return send(res, 404, { error: 'unknown app' });
      bridgeSend({ op: isMix ? 'master' : 'app', id: b.id, level: b.level === undefined ? null : lvl(b.level), muted: typeof b.isMuted === 'boolean' ? b.isMuted : null });
      return send(res, 200, { ok: true });
    }
    if (cfg.mixer === 'windows' && (m = /^\/api\/wavelink\/icon\/([\w-]+)$/.exec(p))) {
      const png = SYS.icons.get(m[1]); if (!png) return send(res, 404, { error: 'no icon' });
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' }); return res.end(png);
    }
    if ((m = /^\/api\/pear(\/.*)$/.exec(p)) && cfg.music !== 'pear') return await sysPear(req, res, m[1]);
    if (p === '/api/wavelink/channel' && req.method === 'POST') {
      const b = await readBody(req); const c = WL.channels.find(x => x.id === b.id); if (!c) return send(res, 404, { error: 'unknown channel' });
      const params = { id: c.id, ...pick(b, ['isMuted']) };
      if (b.level !== undefined) params.level = lvl(b.level);
      // Wave Link 3.5 (interfaceRevision 3) wants "id" per mix; older notes say "mixId"
      if (Array.isArray(b.mixes)) params.mixes = b.mixes.map(x => ({ ...x, id: x.mixId ?? x.id })).filter(x => WL.mixes.some(mx => mx.id === x.id))
        .map(x => ({ id: x.id, ...pick(x, ['isMuted']), ...(x.level !== undefined ? { level: lvl(x.level) } : {}) }));
      await wlCall('setChannel', params); return send(res, 200, { ok: true });
    }
    if (p === '/api/wavelink/mix' && req.method === 'POST') {
      const b = await readBody(req); const mx = WL.mixes.find(x => x.id === b.id); if (!mx) return send(res, 404, { error: 'unknown mix' });
      await wlCall('setMix', { id: mx.id, ...pick(b, ['isMuted']), ...(b.level !== undefined ? { level: lvl(b.level) } : {}) });
      return send(res, 200, { ok: true });
    }
    if ((m = /^\/api\/wavelink\/icon\/([\w-]+)$/.exec(p))) {
      const d = WL.channels.find(x => x.id === m[1])?.image?.imgData; if (!d) return send(res, 404, { error: 'no icon' });
      const b64 = d.replace(/^data:[^,]+,/, '');
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' }); return res.end(Buffer.from(b64, 'base64'));
    }
    if ((m = /^\/api\/pear(\/.*)$/.exec(p)) && PEAR_ROUTES.test(m[1])) {
      const body = req.method === 'POST' ? JSON.stringify(await readBody(req)) : undefined;
      const r = await pearFetch(req.method, m[1], body === '{}' ? undefined : body);
      res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    const offline = /fetch failed|ECONNREFUSED/.test(e.message + (e.cause?.code || ''));
    return send(res, offline ? 503 : 500, { error: offline ? 'YT Music is not running or its API Server plugin is off' : e.message });
  }
}).listen(cfg.port, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254')).map(i => i.address);
  console.log('\n  Side Station running');
  for (const ip of ips) console.log(`  On your iPhone open:  http://${ip}:${cfg.port}`);
  console.log(`  Pairing PIN:          ${PIN}\n`);
  if (!cfg.setupDone) spawn('cmd', ['/c', 'start', '', `http://localhost:${cfg.port}/setup`], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
});
