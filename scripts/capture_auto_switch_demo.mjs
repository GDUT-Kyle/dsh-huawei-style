import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const buildRoot = path.join(root, 'build');
const browserCandidates = [
  process.env.DSH_HUAWEI_BROWSER,
  process.env.DSH_HUAWEI_EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const edge = browserCandidates.find((candidate) => fs.existsSync(candidate));
if (!edge) throw new Error('No Chromium-based browser found; set DSH_HUAWEI_BROWSER.');
const fixtureUrl = `${pathToFileURL(path.join(root, 'tests', 'weather_fixture.html')).href}?weather=auto&mode=session&theme=light`;
const outRoot = path.join(buildRoot, 'anim_frames');
const framesDir = path.join(outRoot, 'auto_switch');
fs.mkdirSync(buildRoot, { recursive: true });
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const WIDTH = 1120;
const HEIGHT = 700;
const INTERVAL_MS = 100;

const demoUi = String.raw`
(function () {
  if (document.getElementById('demo-style')) return;
  const style = document.createElement('style');
  style.id = 'demo-style';
  style.textContent = [
    '.mock-topbar { height: 96px; display: flex; flex-direction: column; align-items: stretch; justify-content: center; gap: 7px; padding: 10px 24px; font-weight: 500; }',
    '.mock-test { display: none !important; }',
    '.conversation { height: calc(100% - 96px); }',
    '.transcript { padding-top: 46px; gap: 16px; }',
    '.transcript .bubble { font-size: 14px; }',
    '.transcript p { font-size: 14px; }',
    '.demo-row1 { display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%; }',
    '.demo-title { display: flex; align-items: baseline; gap: 10px; color: #16243b; font-size: 16px; font-weight: 700; letter-spacing: 0.01em; white-space: nowrap; }',
    '.demo-title span { color: #7c8ba0; font-size: 11px; font-weight: 500; }',
    '.demo-hud { display: flex; align-items: center; gap: 8px; white-space: nowrap; }',
    '.demo-badge { display: inline-flex; align-items: center; gap: 3px; padding: 7px 12px; border: 1px solid #dbe3ef; border-radius: 999px; background: #f8fafc; color: #334155; font-size: 13px; font-weight: 600; line-height: 16px; }',
    '.demo-badge b { font-weight: 800; }',
    '.demo-badge.state { border-color: #c8dcff; background: #eef4ff; color: #1e4f91; }',
    '.demo-badge.weather[data-kind="snow"] { border-color: #b9d8f7; background: #eef6ff; color: #1d4f85; }',
    '.demo-badge.weather[data-kind="rain"] { border-color: #b7ddea; background: #ecf8fb; color: #155a70; }',
    '.demo-badge.weather[data-kind="warwolf"] { border-color: #f2c29f; background: #fff2e8; color: #9a3e10; }',
    '.demo-badge.weather[data-kind="off"] { border-color: #d7dee8; background: #f4f6f9; color: #5b6778; }',
    '.demo-arrow { color: #8b98ab; font-size: 14px; }',
    '.demo-legend { display: flex; gap: 8px; width: 100%; }',
    '.demo-chip { flex: 1 1 0; padding: 5px 6px; border: 1px solid transparent; border-radius: 8px; background: rgba(148, 163, 184, 0.08); color: #748195; font-size: 12px; line-height: 17px; text-align: center; }',
    '.demo-chip b { color: #475569; font-weight: 700; }',
    '.demo-chip.active { border-color: #8fb6ef; background: #eaf2ff; color: #1d4f85; box-shadow: inset 0 0 0 1px rgba(47, 109, 184, 0.08); }',
    '.demo-chip.active b { color: #123b6b; }'
  ].join('\n');
  document.head.appendChild(style);

  const bar = document.querySelector('.mock-topbar');
  bar.innerHTML =
    '<div class="demo-row1">' +
      '<div class="demo-title">Huawei-style · 自动切换天气<span>真实插件 client.js 渲染 · 离线浏览器夹具演示</span></div>' +
      '<div class="demo-hud">' +
        '<span class="demo-badge state">会话状态：<b id="demo-state">待机</b></span>' +
        '<span class="demo-arrow">→</span>' +
        '<span class="demo-badge weather" id="demo-weather-badge" data-kind="snow">自动天气：<b id="demo-weather">细雪</b></span>' +
      '</div>' +
    '</div>' +
    '<div class="demo-legend">' +
      '<span class="demo-chip" data-key="snow"><b>待机</b> → 细雪</span>' +
      '<span class="demo-chip" data-key="rain"><b>思考 / 等待 / 出错</b> → 细雨</span>' +
      '<span class="demo-chip" data-key="warwolf"><b>工作 / 指挥 / 完成</b> → 战狼</span>' +
      '<span class="demo-chip" data-key="off"><b>睡着了</b> → 关闭</span>' +
    '</div>';

  const META = {
    idle: {
      stateLabel: '待机', weatherLabel: '细雪', kind: 'snow', key: 'snow',
      bubble: '空闲待机中',
      p: '自动模式判定：待机 → 细雪。稀疏雪尘缓慢飘落，卡片上沿出现雪檐与霜花。',
      lead: '无需手动设置，天气随会话状态实时切换。'
    },
    thinking: {
      stateLabel: '思考中', weatherLabel: '细雨', kind: 'rain', key: 'rain',
      bubble: '正在思考这个问题…',
      p: '自动模式判定：思考中 → 细雨。细雨丝落向卡片上沿，激起一圈圈细小水纹。',
      lead: '状态一变，天气 Canvas 立即切换。'
    },
    working: {
      stateLabel: '工作中', weatherLabel: '战狼', kind: 'warwolf', key: 'warwolf',
      bubble: '正在执行任务、调用工具…',
      p: '自动模式判定：工作中 → 战狼。浅带火焰与卡通战狼登场，低透明度且避开输入框文字与按钮。',
      lead: '战狼动画阶段：奔跑入场'
    },
    sleeping: {
      stateLabel: '睡着了', weatherLabel: '关闭', kind: 'off', key: 'off',
      bubble: '已静置超过 60 秒',
      p: '自动模式判定：睡着了 → 关闭。天气带完全清空，界面恢复原样。',
      lead: '下一次新任务到来时，自动模式会再次切换。'
    }
  };

  function wolfPhase(ms) {
    const t = ms / 1000;
    if (t < 1.35) return '奔跑入场';
    if (t < 2.25) return '持枪跃起';
    if (t < 2.55) return '落地站稳';
    if (t < 4.45) return '点射开火';
    if (t < 4.72) return '收枪';
    if (t < 6.55) return '高举五星红旗';
    if (t < 7.55) return '冲刺离场';
    return '火焰余韵';
  }

  let currentState = 'idle';
  let workingStart = 0;
  window.__demoRefresh = function () {
    if (currentState !== 'working') return;
    const el = document.querySelector('.transcript .lead');
    if (el) el.textContent = '战狼动画阶段：' + wolfPhase(performance.now() - workingStart);
  };
  window.__demoSetState = function (state) {
    const meta = META[state];
    if (!meta) throw new Error('unknown demo state: ' + state);
    currentState = state;
    window.__weatherFixture.weatherApi.setSessionState(state);
    document.getElementById('demo-state').textContent = meta.stateLabel;
    document.getElementById('demo-weather').textContent = meta.weatherLabel;
    const badge = document.getElementById('demo-weather-badge');
    badge.dataset.kind = meta.kind;
    for (const chip of document.querySelectorAll('.demo-chip')) {
      chip.classList.toggle('active', chip.dataset.key === meta.key);
    }
    const bubble = document.querySelector('.transcript .bubble');
    const p = document.querySelector('.transcript p:not(.lead)');
    const lead = document.querySelector('.transcript .lead');
    if (bubble) bubble.textContent = meta.bubble;
    if (p) p.textContent = meta.p;
    if (lead) lead.textContent = meta.lead;
    if (state === 'working') {
      workingStart = performance.now();
      window.__demoRefresh();
    }
  };
  window.__demoSetState('idle');
})();
`;

// Headless Chrome only fires requestAnimationFrame around capture commits, so
// drive the page's animation clock deterministically. The engine schedules
// through window.requestAnimationFrame and reads performance.now(), exactly as
// in the real browser; advancing this queue runs the genuine plugin frame loop.
const fakeRafInit = String.raw`
(function () {
  let now = 1000;
  let nextId = 1;
  const callbacks = new Map();
  window.__virtualNow = now;
  try {
    Object.defineProperty(performance, 'now', { value: function () { return now; }, configurable: true });
  } catch (error) { /* keep browser clock if non-configurable */ }
  window.requestAnimationFrame = function (cb) {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  };
  window.cancelAnimationFrame = function (id) { callbacks.delete(id); };
  window.__pendingAnimationCount = function () { return callbacks.size; };
  window.__advanceAnimation = function (ms) {
    let remaining = ms;
    const step = 1000 / 60;
    while (remaining > 0) {
      const delta = Math.min(step, remaining);
      now += delta;
      window.__virtualNow = now;
      const batch = Array.from(callbacks.values());
      callbacks.clear();
      for (const cb of batch) {
        try { cb(now); } catch (error) { console.error('raf callback failed', error); }
      }
      remaining -= delta;
    }
    return { now: now, pending: callbacks.size };
  };
})();
`;

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const port = await freePort();
const profile = path.join(buildRoot, `edge_auto_demo_${Date.now()}`);
const proc = spawn(edge, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion',
  '--force-device-scale-factor=1', `--window-size=${WIDTH},${HEIGHT}`,
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

let ws;
let wsId = 1;
const pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = wsId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (pending.delete(id)) reject(new Error(`CDP timeout: ${method}`));
    }, 30000);
  });
}
async function evalJs(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) {
    const detail = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Runtime.evaluate failed';
    throw new Error(detail);
  }
  return res.result.value;
}
async function connect() {
  let target;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      // We start on about:blank, install the virtual rAF driver, then navigate
      // to the fixture. Pick the first page target rather than filtering by URL.
      target = list.find((item) => item.type === 'page');
      if (target?.webSocketDebuggerUrl) break;
    } catch { /* browser still starting */ }
    await sleep(200);
  }
  if (!target?.webSocketDebuggerUrl) throw new Error('Edge CDP target not found');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('CDP websocket error')); });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  // Headless Edge reports prefers-reduced-motion: reduce on this machine,
  // which intentionally freezes the engine. Emulate the normal desktop
  // setting so the capture exercises the animated path used in DSH.
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fakeRafInit });
  await send('Page.navigate', { url: fixtureUrl });
  for (let i = 0; i < 120; i += 1) {
    let ready = false;
    try { ready = await evalJs('!!(window.__weatherFixture && window.__harnessReady)'); } catch { /* navigation in progress */ }
    if (ready) return;
    let err = '';
    try { err = await evalJs('(document.getElementById("test-results") && !document.getElementById("test-results").hidden) ? document.getElementById("test-results").textContent : ""'); } catch { /* navigation in progress */ }
    if (err) throw new Error('fixture error: ' + err);
    await sleep(150);
  }
  throw new Error('fixture page did not become ready');
}

const phases = [
  { state: 'idle', frames: 17, settleMs: 200 },
  { state: 'thinking', frames: 17, settleMs: 100 },
  { state: 'working', frames: 68, settleMs: 0 },
  { state: 'sleeping', frames: 15, settleMs: 100 },
  { state: 'idle', frames: 15, settleMs: 100 }
];

const frames = [];
const phaseReport = [];

try {
  await connect();
  await evalJs(demoUi);
  console.log('animation debug', await evalJs(`JSON.stringify({
    pendingBefore: window.__pendingAnimationCount(),
    hidden: document.hidden,
    motion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    virtualNow: window.__virtualNow,
    perfNow: performance.now(),
    rafSource: String(window.requestAnimationFrame).slice(0, 60)
  })`));
  await evalJs('window.__advanceAnimation(16.7)');
  console.log('after tick', await evalJs('JSON.stringify({ pendingAfter: window.__pendingAnimationCount(), virtualNow: window.__virtualNow })'));
  await sleep(200);
  const demoStart = Date.now();
  let frameIndex = 0;
  let virtualMs = 0;
  for (let p = 0; p < phases.length; p += 1) {
    const phase = phases[p];
    await evalJs(`window.__demoSetState(${JSON.stringify(phase.state)})`);
    const startIndex = frameIndex;
    if (phase.settleMs > 0) {
      await evalJs(`window.__advanceAnimation(${phase.settleMs}); if (window.__demoRefresh) window.__demoRefresh();`);
      virtualMs += phase.settleMs;
    }
    for (let f = 0; f < phase.frames; f += 1) {
      await evalJs('window.__advanceAnimation(100); if (window.__demoRefresh) window.__demoRefresh();');
      virtualMs += 100;
      const shotAt = Date.now();
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const buf = Buffer.from(shot.data, 'base64');
      const file = `frame_${String(frameIndex).padStart(3, '0')}.png`;
      fs.writeFileSync(path.join(framesDir, file), buf);
      frames.push({
        file, index: frameIndex, phase: p, state: phase.state,
        t_ms: virtualMs, wall_t_ms: shotAt - demoStart, sha256: sha(buf)
      });
      frameIndex += 1;
    }
    const actualWeather = await evalJs('window.__weatherFixture.weatherApi.getWeather()');
    phaseReport.push({
      index: p, state: phase.state, framesPlanned: phase.frames, settleMs: phase.settleMs,
      frameStart: startIndex, frameEnd: frameIndex - 1, frames: frameIndex - startIndex,
      actualWeather, uniqueFrames: new Set(frames.slice(startIndex).map((f) => f.sha256)).size
    });
  }
  const finalWeather = await evalJs('window.__weatherFixture.weatherApi.getWeather()');
  fs.writeFileSync(path.join(framesDir, 'manifest.json'), JSON.stringify({
    capturedAt: new Date().toISOString(), viewport: { width: WIDTH, height: HEIGHT },
    intervalMs: INTERVAL_MS, timing: 'virtual-raf-clock', totalFrames: frames.length, totalDurationMs: frames.at(-1).t_ms,
    phases: phaseReport, frames, finalWeather
  }, null, 2));
  console.log(JSON.stringify({ totalFrames: frames.length, durationMs: frames.at(-1).t_ms, phases: phaseReport, finalWeather }, null, 2));
} finally {
  try { ws?.close(); } catch {}
  try { proc.kill(); } catch {}
  await sleep(300);
  if (process.platform === 'win32' && proc.pid) spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
}
