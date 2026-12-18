import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const ref = join(root, 'vendor', 'dsh-composer-weather', 'test', 'harness.html');
let html = readFileSync(ref, 'utf8');
html = html
  .replace('<title>dsh-composer-weather · offline harness</title>', '<title>dsh-huawei-style · weather fixture</title>')
  .replace('src="vendor/react.production.min.js"', 'src="../vendor/dsh-composer-weather/test/vendor/react.production.min.js"')
  .replace('src="vendor/react-dom.production.min.js"', 'src="../vendor/dsh-composer-weather/test/vendor/react-dom.production.min.js"')
  .replace('src="harness.js"', 'src="weather_fixture.js"')
  .replace('<div id="config-root"></div>', '<div id="config-root"></div>\n    <pre id="test-results" hidden></pre>')
  .replace('body.show-config #config-root { display: block; }', 'body.show-config #config-root { display: block; }\n    #test-results { position: fixed; inset: 8px; z-index: 100; margin: 0; padding: 14px; overflow: auto; background: #fff; color: #111; font: 12px/1.5 monospace; white-space: pre-wrap; }')
  .replace('DeepSeek Harness <span class="mock-test">offline harness · DSH 0.3.0-rc.2 DOM shape</span>', 'Huawei-style weather fixture <span class="mock-test">offline DOM · composer-weather engine</span>');
const out = join(root, 'tests', 'weather_fixture.html');
writeFileSync(out, html);
console.log('wrote tests/weather_fixture.html', Buffer.byteLength(html), 'bytes');
