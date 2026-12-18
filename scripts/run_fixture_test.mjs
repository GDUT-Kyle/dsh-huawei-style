// Run the offline weather fixture in headless Chromium/Edge and report its
// built-in DOM checks (55 checks at the time of writing). Set DSH_HUAWEI_BROWSER
// if the browser is not in a standard location.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const candidates = [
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
const browser = candidates.find((candidate) => fs.existsSync(candidate));
if (!browser) {
  console.error('No Chromium-based browser found; set DSH_HUAWEI_BROWSER.');
  process.exit(2);
}

const fixture = path.join(root, 'tests', 'weather_fixture.html');
if (!fs.existsSync(fixture)) {
  console.error('Fixture missing. Run `npm run build` first.');
  process.exit(2);
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-huawei-fixture-'));
const url = `${pathToFileURL(fixture).href}?test=1&mode=session&theme=light`;
try {
  const run = spawnSync(browser, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    `--user-data-dir=${profile}`, '--virtual-time-budget=15000', '--dump-dom', url,
  ], { encoding: 'utf8', timeout: 90000, maxBuffer: 64 * 1024 * 1024 });
  const dom = run.stdout || '';
  const match = dom.match(/<pre id="test-results"[^>]*>([\s\S]*?)<\/pre>/i);
  if (!match) {
    console.error('Could not find #test-results in browser DOM output.');
    if (run.stderr) console.error(run.stderr.slice(-2000));
    process.exit(1);
  }
  const text = match[1]
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
  console.log(text);
  const ok = /WEATHER_FIXTURE PASS ALL/.test(text) && !/^FAIL\b/m.test(text);
  process.exit(ok ? 0 : 1);
} finally {
  fs.rmSync(profile, { recursive: true, force: true });
}