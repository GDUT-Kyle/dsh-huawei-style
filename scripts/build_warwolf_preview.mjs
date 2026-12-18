import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const outDir = path.join(root, 'build');
fs.mkdirSync(outDir, { recursive: true });

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>warwolf preview</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #d9dde3; font-family: "Segoe UI", "Microsoft YaHei", sans-serif; color: #222; }
  .scene { width: 1380px; margin: 14px auto; padding: 18px; border-radius: 18px; }
  .scene.light { background: #f7f8fa; color: #222; }
  .scene.dark { background: #17191c; color: #e9edf2; }
  .scene h2 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .panel { padding: 8px; border-radius: 12px; background: rgba(127,127,127,0.08); }
  .label { font-size: 11px; opacity: 0.72; margin-bottom: 4px; display: flex; justify-content: space-between; }
  .chatline { font-size: 13px; line-height: 20px; padding: 0 8px; opacity: 0.92; }
  .band { position: relative; width: 432px; height: 160px; overflow: hidden; }
  .band canvas { display: block; width: 432px; height: 160px; }
  .card { position: relative; width: 432px; margin: 0 auto; padding: 10px 14px 8px; border-radius: 16px;
    background: #ffffff; box-shadow: 0 5px 18px rgba(20,30,50,0.14); color: #2a2c2e; }
  .dark .card { background: #26292e; color: #e2e7ed; box-shadow: 0 5px 18px rgba(0,0,0,0.4); }
  .card .draft { font-size: 12px; opacity: 0.52; padding: 8px 2px 24px; }
  .card .row { display: flex; justify-content: space-between; align-items: center; font-size: 11px; opacity: 0.8; }
  .pill { padding: 2px 8px; border-radius: 999px; border: 1px solid currentColor; }
  .send { width: 23px; height: 23px; border-radius: 50%; background: #3e7bfa; color: #fff; display: grid; place-items: center; }
</style>
</head>
<body>
<script src="../src/warwolf-art.js"></script>
<script>
(function () {
  var art = createHuaweiWarwolfArt();
  var cases = [
    { t: 0.75, name: '① 奔跑 run' },
    { t: 1.8, name: '② 跃起 jump' },
    { t: 2.95, name: '③ 开火 fire' },
    { t: 4.6, name: '收枪 ready' },
    { t: 5.4, name: '④ 举旗 flag' },
    { t: 6.95, name: '⑤ 冲刺 exit' }
  ];
  var themes = [ { key: 'light', dark: false, title: '浅色主题 / light' }, { key: 'dark', dark: true, title: '深色主题 / dark' } ];
  themes.forEach(function (theme) {
    var scene = document.createElement('section');
    scene.className = 'scene ' + theme.key;
    scene.innerHTML = '<h2>' + theme.title + '</h2><div class="grid"></div>';
    var grid = scene.querySelector('.grid');
    cases.forEach(function (item) {
      var panel = document.createElement('div');
      panel.className = 'panel';
      panel.innerHTML = '<div class="label"><span>' + item.name + '</span><span>t=' + item.t + 's</span></div>'
        + '<div class="chatline">上面的文字保持清晰可读，不被火舌盖住。</div>'
        + '<div class="band"><canvas width="864" height="320"></canvas></div>'
        + '<div class="card"><div class="draft">输入消息…  按钮区域不受影响</div><div class="row"><span class="pill">HUAWEI</span><span>Auto&nbsp;&nbsp;<span class="send">↑</span></span></div></div>';
      var cv = panel.querySelector('canvas');
      var ctx = cv.getContext('2d');
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      art.render(ctx, { width: 432, band: 160, height: 96, dark: theme.dark, time: item.t, reduced: false });
      grid.appendChild(panel);
    });
    document.body.appendChild(scene);
  });
})();
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(outDir, 'warwolf_preview.html'), html, 'utf8');
console.log('wrote warwolf_preview.html', Buffer.byteLength(html));
