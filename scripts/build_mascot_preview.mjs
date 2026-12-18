import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const outDir = path.join(root, 'build');
fs.mkdirSync(outDir, { recursive: true });
const art = fs.readFileSync(path.join(root, 'src', 'mascot-art.js'), 'utf8');
const states = [
  ['idle', '待机', 'idle'],
  ['thinking', '思考', 'thinking'],
  ['working', '工作 / 写作', 'working'],
  ['conducting', '指挥子代理', 'conducting'],
  ['notification', '等你操作', 'notification'],
  ['error', '出错了', 'error'],
  ['happy', '完成', 'happy'],
  ['sleeping', '睡着', 'sleeping']
];
const cards = states.map(([id, zh, en]) => `
      <div class="card" data-state="${id}">
        <canvas id="c-${id}" width="256" height="256"></canvas>
        <div class="label"><b>${zh}</b><span>${en}</span></div>
      </div>`).join('');
const html = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <title>Huawei Wolf Warrior mascot preview</title>
  <style>
    :root { color-scheme: light; }
    html[data-theme="dark"] { color-scheme: dark; }
    * { box-sizing: border-box; }
    html, body { margin: 0; }
    body { font-family: "Segoe UI", "Microsoft YaHei", sans-serif; background: #f6f7f9; color: #1f2937; }
    html[data-theme="dark"] body { background: #0f1622; color: #f3f4f6; }
    .sheet { width: 960px; padding: 24px 24px 26px; }
    .title { display: flex; align-items: baseline; gap: 10px; margin: 0 0 4px; font-size: 18px; font-weight: 650; }
    .title small { font-weight: 400; font-size: 12px; opacity: .58; }
    .sub { margin: 0 0 18px; font-size: 12px; opacity: .6; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
    .card { border: 1px solid #e5e7eb; border-radius: 16px; background: #ffffff; padding: 14px 8px 12px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    html[data-theme="dark"] .card { background: #182231; border-color: #2b3a50; }
    canvas { width: 176px; height: 176px; image-rendering: auto; display: block; }
    .label { display: flex; align-items: baseline; gap: 7px; font-size: 13px; }
    .label span { font-size: 10px; opacity: .48; letter-spacing: .02em; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="title">华为战狼吉祥物 · 八种动作状态 <small>dsh-huawei-style</small></div>
    <div class="sub">128×128 矢量设计坐标 · 2× 超采样画布；${
      ''
    }</div>
    <div class="grid">${cards}
    </div>
  </div>
  <script>
${art}
  </script>
  <script>
    (function () {
      const params = new URLSearchParams(location.search);
      const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      const renderer = createHuaweiMascotRenderer();
      const still = params.get('still') === '1';
      const fixedT = params.has('t') ? Number(params.get('t')) : 1.15;
      const canvases = Array.from(document.querySelectorAll('canvas'));
      const started = performance.now();
      function frame(now) {
        const t = still ? fixedT : fixedT + (now - started) / 1000;
        for (const canvas of canvases) {
          try {
            renderer.draw(canvas, canvas.id.slice(2), t, {});
          } catch (error) {
            const detail = canvas.parentElement.querySelector('.label span');
            if (detail && !detail.dataset.errorShown) {
              detail.dataset.errorShown = '1';
              detail.textContent = 'ERROR ' + (error && error.message ? error.message : error);
            }
            console.error(canvas.id, error);
          }
        }
        if (!still) requestAnimationFrame(frame);
      }
      if ('requestAnimationFrame' in window) requestAnimationFrame(frame);
      else for (const canvas of canvases) renderer.draw(canvas, canvas.id.slice(2), fixedT, {});
      document.querySelector('.sub').textContent = '128×128 矢量设计坐标 · 2× 超采样画布；' + (still ? '静态预览' : '实时循环');
    })();
  </script>
</body>
</html>`;
fs.writeFileSync(path.join(outDir, 'mascot_preview.html'), html);
console.log('wrote mascot_preview.html', html.length, 'chars');
