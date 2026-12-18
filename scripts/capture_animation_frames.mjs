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
const framesRoot = path.join(buildRoot, 'anim_frames');
fs.mkdirSync(framesRoot, { recursive: true });
const warwolfUrl = pathToFileURL(path.join(root, 'src', 'warwolf-art.js')).href;
const mascotUrl = pathToFileURL(path.join(root, 'src', 'mascot-art.js')).href;

const html = String.raw`<!doctype html>
<html><head><meta charset="utf-8"><title>animation capture</title></head><body>
<script src="${warwolfUrl}"></script>
<script src="${mascotUrl}"></script>
<script>
(function () {
  const art = createHuaweiWarwolfArt();
  const mascot = createHuaweiMascotRenderer();
  const MASCOT_STATES = [
    ['idle', '待机', 'idle'],
    ['thinking', '思考中', 'thinking'],
    ['working', '工作中', 'working'],
    ['conducting', '指挥中', 'conducting'],
    ['notification', '待操作', 'notification'],
    ['error', '出错', 'error'],
    ['happy', '完成', 'happy'],
    ['sleeping', '睡着了', 'sleeping']
  ];
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  window.__renderMascotFrame = function (state, t) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    mascot.draw(cv, state, t, {});
    return cv.toDataURL('image/png');
  };
  window.__renderMascotSheetFrame = function (t) {
    const W = 800, H = 466;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = '#f5f6f8'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#13253f'; c.font = '600 19px "Microsoft YaHei","Segoe UI",sans-serif'; c.textBaseline = 'alphabetic';
    c.fillText('华为战狼吉祥物 · 八种动作状态', 22, 29);
    c.fillStyle = '#6b7280'; c.font = '11px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillText('dsh-huawei-style · 原画脚本实时绘制；GIF / WebP 为连续捕获帧', 22, 47);
    for (let i = 0; i < MASCOT_STATES.length; i += 1) {
      const col = i % 4, row = Math.floor(i / 4);
      const x = 20 + col * 192, y = 60 + row * 200, w = 176, h = 190;
      c.save(); c.shadowColor = 'rgba(15,23,42,0.08)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
      c.fillStyle = '#ffffff'; rr(c, x, y, w, h, 16); c.fill(); c.restore();
      const cell = document.createElement('canvas'); cell.width = 256; cell.height = 256;
      mascot.draw(cell, MASCOT_STATES[i][0], t, {});
      c.drawImage(cell, x + 14, y + 8, 148, 148);
      c.fillStyle = '#1f2937'; c.font = '600 13px "Microsoft YaHei","Segoe UI",sans-serif';
      c.fillText(MASCOT_STATES[i][1], x + 18, y + 176);
      const wZh = c.measureText(MASCOT_STATES[i][1]).width;
      c.fillStyle = '#9ca3af'; c.font = '10px "Segoe UI",sans-serif';
      c.fillText(MASCOT_STATES[i][2], x + 18 + Math.max(44, wZh + 8), y + 176);
    }
    return cv.toDataURL('image/png');
  };
  window.__renderWarwolfFrame = function (t, dark) {
    const W = 640, H = 360, B = 160, TOP = 116;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = dark ? '#14171c' : '#f6f7f9'; c.fillRect(0, 0, W, H);
    c.fillStyle = dark ? '#eef2f7' : '#16243b'; c.font = '600 16px "Microsoft YaHei","Segoe UI",sans-serif'; c.textBaseline = 'alphabetic';
    c.fillText('dsh-huawei-style · 战狼天气循环', 26, 30);
    c.textAlign = 'right'; c.fillStyle = dark ? '#9fb0c7' : '#6b7280'; c.font = '11px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillText('自动模式 · 执行任务中', W - 26, 30); c.textAlign = 'left';
    c.fillStyle = dark ? '#b6c2d4' : '#374151'; c.font = '12px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillText('上面的文字保持清晰可读，不被火舌盖住。', 26, 64);
    c.fillStyle = dark ? '#7e8ca3' : '#8b95a5';
    c.fillText('输入框、按钮与文字始终留在原位；向上翻阅离开最新消息时自动隐藏。', 26, 84);
    // The weather art uses destination-out edge blending, so render it on its
    // own transparent layer (exactly like the plugin canvas) before compositing
    // it over this preview's mock page background.
    const bandCanvas = document.createElement('canvas');
    bandCanvas.width = W; bandCanvas.height = B;
    const bandCtx = bandCanvas.getContext('2d');
    art.render(bandCtx, { width: W, band: B, height: 0, dark: dark, time: t, reduced: false });
    c.drawImage(bandCanvas, 0, TOP);
    c.save(); c.shadowColor = dark ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.16)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    c.fillStyle = dark ? '#242830' : '#ffffff'; rr(c, 110, 276, 420, 76, 16); c.fill(); c.restore();
    c.fillStyle = dark ? '#9aa5b4' : '#8b95a5'; c.font = '12px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillText('Ask anything, @ to mention, / for actions', 126, 302);
    c.strokeStyle = dark ? '#455065' : '#dce1e8'; c.lineWidth = 1;
    c.beginPath(); c.arc(134, 329, 9, 0, Math.PI * 2); c.stroke();
    c.fillStyle = dark ? '#8b98ab' : '#65758c'; c.font = '13px "Segoe UI",sans-serif'; c.fillText('+', 130, 333);
    c.fillStyle = dark ? '#aab6c8' : '#526071'; c.font = '11px "Microsoft YaHei",sans-serif'; c.fillText('HUAWEI', 151, 333);
    c.textAlign = 'right'; c.fillText('Auto', 493, 333); c.textAlign = 'left';
    c.fillStyle = dark ? '#eef2f7' : '#ffffff'; c.beginPath(); c.arc(509, 329, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = dark ? '#242830' : '#0f172a'; c.font = '600 11px "Segoe UI",sans-serif'; c.fillText('↑', 505, 333);
    return cv.toDataURL('image/png');
  };
  window.__ready = true;
})();
</script></body></html>`;
const captureHtml = path.join(buildRoot, 'animation_capture.html');
fs.writeFileSync(captureHtml, html, 'utf8');

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const pngFromDataUrl = (url) => {
  if (typeof url !== 'string' || !url.startsWith('data:image/png;base64,')) throw new Error('unexpected frame data');
  return Buffer.from(url.slice('data:image/png;base64,'.length), 'base64');
};

const port = await freePort();
const profile = path.join(buildRoot, `edge_anim_${Date.now()}`);
const proc = spawn(edge, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  `file:///${captureHtml.replace(/\\/g, '/')}`
], { stdio: 'ignore' });

let ws;
let wsId = 1;
const pending = new Map();
async function connect() {
  let target;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find((item) => item.type === 'page' && String(item.url).includes('animation_capture.html'));
      if (target?.webSocketDebuggerUrl) break;
    } catch { /* browser not up yet */ }
    await sleep(200);
  }
  if (!target?.webSocketDebuggerUrl) throw new Error('Edge CDP target not found');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = (e) => reject(new Error('CDP websocket error')); });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  await send('Runtime.enable');
  for (let i = 0; i < 60; i += 1) {
    const ready = await evalJs('window.__ready === true');
    if (ready) return;
    await sleep(150);
  }
  throw new Error('capture page did not become ready');
}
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
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Runtime.evaluate failed');
  return res.result.value;
}
function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}
async function saveFrame(dir, index, expression) {
  const url = await evalJs(expression);
  const buf = pngFromDataUrl(url);
  fs.writeFileSync(path.join(dir, `frame_${String(index).padStart(3, '0')}.png`), buf);
  return sha(buf);
}

try {
  await connect();
  const MASCOT_FRAMES = 30;
  const WARWOLF_FRAMES = 80;
  const sheetDir = path.join(framesRoot, 'mascot_sheet');
  const lightDir = path.join(framesRoot, 'warwolf_light');
  const darkDir = path.join(framesRoot, 'warwolf_dark');
  for (const dir of [sheetDir, lightDir, darkDir]) resetDir(dir);

  const sheetHashes = [];
  for (let i = 0; i < MASCOT_FRAMES; i += 1) {
    const t = i * 0.1;
    sheetHashes.push(await saveFrame(sheetDir, i, `window.__renderMascotSheetFrame(${t})`));
  }
  const stateChecks = {};
  for (const id of ['idle', 'thinking', 'working', 'conducting', 'notification', 'error', 'happy', 'sleeping']) {
    const hashes = [];
    for (const t of [0.4, 1.1, 2.2, 3.3]) hashes.push(sha(pngFromDataUrl(await evalJs(`window.__renderMascotFrame('${id}', ${t})`))));
    stateChecks[id] = { samples: hashes.length, unique: new Set(hashes).size, moving: new Set(hashes).size >= 2 };
  }
  const lightHashes = [];
  const darkHashes = [];
  for (let i = 0; i < WARWOLF_FRAMES; i += 1) {
    const t = i * 0.1;
    lightHashes.push(await saveFrame(lightDir, i, `window.__renderWarwolfFrame(${t}, false)`));
    darkHashes.push(await saveFrame(darkDir, i, `window.__renderWarwolfFrame(${t}, true)`));
  }
  const poseChecks = {};
  for (const [name, t] of [['run', 0.75], ['jump', 1.8], ['fire', 2.95], ['ready', 4.6], ['flag', 5.4], ['exit', 6.95]]) {
    const h = sha(pngFromDataUrl(await evalJs(`window.__renderWarwolfFrame(${t}, false)`)));
    poseChecks[name] = { t, sha256: h };
  }
  const report = {
    capturedAt: new Date().toISOString(),
    mascotSheet: { frames: MASCOT_FRAMES, fps: 10, durationSec: MASCOT_FRAMES / 10, uniqueFrames: new Set(sheetHashes).size, states: stateChecks },
    warwolfLight: { frames: WARWOLF_FRAMES, fps: 10, durationSec: WARWOLF_FRAMES / 10, uniqueFrames: new Set(lightHashes).size },
    warwolfDark: { frames: WARWOLF_FRAMES, fps: 10, durationSec: WARWOLF_FRAMES / 10, uniqueFrames: new Set(darkHashes).size },
    warwolfPoseFrames: poseChecks
  };
  fs.writeFileSync(path.join(framesRoot, 'manifest.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (report.mascotSheet.uniqueFrames < MASCOT_FRAMES) throw new Error('mascot sheet has duplicate frames');
  if (Object.values(stateChecks).some((s) => !s.moving)) throw new Error('a mascot state is not animating');
  if (report.warwolfLight.uniqueFrames < WARWOLF_FRAMES || report.warwolfDark.uniqueFrames < WARWOLF_FRAMES) throw new Error('warwolf frames not all unique');
} finally {
  try { ws?.close(); } catch {}
  try { proc.kill(); } catch {}
  await sleep(300);
  if (process.platform === 'win32' && proc.pid) spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
}
