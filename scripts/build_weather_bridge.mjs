import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const srcPath = join(root, 'vendor', 'dsh-composer-weather', 'client.js');
const outPath = join(root, 'src', 'weather-runtime.js');

function replaceOnce(text, needle, replacement, label) {
  const first = text.indexOf(needle);
  if (first < 0) throw new Error(`missing marker: ${label}`);
  if (text.indexOf(needle, first + needle.length) >= 0) throw new Error(`duplicate marker: ${label}`);
  return text.slice(0, first) + replacement + text.slice(first + needle.length);
}

function replaceBetween(text, startNeedle, endNeedle, replacement, label) {
  const start = text.indexOf(startNeedle);
  if (start < 0) throw new Error(`missing start marker: ${label}`);
  if (text.indexOf(startNeedle, start + startNeedle.length) >= 0) throw new Error(`duplicate start marker: ${label}`);
  const end = text.indexOf(endNeedle, start + startNeedle.length);
  if (end < 0) throw new Error(`missing end marker: ${label}`);
  return text.slice(0, start) + replacement + text.slice(end);
}

let source = readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n');
const factoryStart = source.indexOf('  factory(require) {\n');
if (factoryStart < 0) throw new Error('reference factory start missing');
const innerStart = factoryStart + '  factory(require) {\n'.length;
const applyMarker = '\n    function apply(ctx) {';
const applyAt = source.indexOf(applyMarker, innerStart);
if (applyAt < 0) throw new Error('reference apply(ctx) missing');
let core = source.slice(innerStart, applyAt);

core = replaceOnce(core, "const PACKAGE = 'dsh-composer-weather';", "const PACKAGE = 'dsh-huawei-style';", 'PACKAGE');
core = replaceOnce(core, "const NS = 'composer-weather';", "const NS = 'huawei-weather';", 'NS');
core = replaceOnce(
  core,
  "const STORAGE_KEY = 'dsh.composerWeather.v1';",
  "const STORAGE_KEY = 'dsh.huaweiComposerWeather.v1';",
  'STORAGE_KEY',
);
core = replaceOnce(
  core,
  "const DEFAULT_WEATHER = 'snow';",
  "const DEFAULT_WEATHER = 'auto';",
  'DEFAULT_WEATHER auto',
);

const spriteOld = `    function makeSnowSprite(theme) {
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      const g = cv.getContext('2d');
      if (!g) return cv;`;
const spriteNew = `    function makeSnowSprite(theme) {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
      const cv = document.createElement('canvas');
      if (!cv || typeof cv.getContext !== 'function') return null;
      cv.width = 32;
      cv.height = 32;
      const g = cv.getContext('2d');
      if (!g) return null;`;
core = replaceOnce(core, spriteOld, spriteNew, 'makeSnowSprite');
core = replaceOnce(
  core,
  `          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);`,
  `          ctx.globalAlpha = alpha;
          if (sprite) ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);`,
  'renderSnowDust sprite draw',
);

/* ---- 战狼 (Wolf Warrior) mode additions ---- */

core = replaceOnce(
  core,
  `    function normalizeWeather(value) {
      return value === 'snow' || value === 'rain' ? value : null;
    }`,
  `    function normalizeWeather(value) {
      return value === 'auto' || value === 'snow' || value === 'rain' || value === 'warwolf' || value === 'off' ? value : null;
    }`,
  'normalizeWeather warwolf',
);

core = replaceOnce(
  core,
  "        rain: 'Rain',\n        snowDesc:",
  "        rain: 'Rain',\n        auto: 'Auto',\n        warwolf: 'Wolf Warrior',\n        off: 'Off',\n        snowDesc:",
  'STRINGS.en warwolf label',
);
core = replaceOnce(
  core,
  "        rain: '细雨',\n        snowDesc:",
  "        rain: '细雨',\n        auto: '自动',\n        warwolf: '战狼',\n        off: '关闭',\n        snowDesc:",
  'STRINGS.zh warwolf label',
);
core = replaceOnce(
  core,
  "        rainDesc: 'Fine slanted rain with tiny rings where drops meet the top rim. Clear and light.',\n        current: 'Current: ',",
  "        rainDesc: 'Fine slanted rain with tiny rings where drops meet the top rim. Clear and light.',\n        autoDesc: 'Follow the session automatically: snow when idle, rain while thinking or on alerts, Wolf Warrior while executing or celebrating, and Off during a quiet minute.',\n        warwolfDesc: 'Low-opacity flames and embers in a shallow strip above the composer, with a tiny cartoon Wolf Warrior raising the red flag, running, jumping and firing. It stays click-through and hides while you scroll away from the latest message.',\n        offDesc: 'Turn off the weather animation above the composer.',\n        current: 'Current: ',",
  'STRINGS.en warwolf description',
);
core = replaceOnce(
  core,
  "        rainDesc: '细斜雨丝落在上沿，溅起一圈圈很小的水环，清透轻盈。',\n        current: '当前：',",
  "        rainDesc: '细斜雨丝落在上沿，溅起一圈圈很小的水环，清透轻盈。',\n        autoDesc: '跟随会话状态自动切换：空闲时细雪，思考、等待或出错时细雨，执行任务与完成时战狼，静置一分钟后关闭。',\n        warwolfDesc: '输入框上沿浅窄区域里的低透明度火焰与火星，配一名举着红旗奔跑、跳跃、开枪的卡通战狼；不拦截点击，向上翻阅历史消息时自动隐藏。',\n        offDesc: '关闭输入框上方的天气动画，界面保持原样。',\n        current: '当前：',",
  'STRINGS.zh warwolf description',
);
core = replaceOnce(
  core,
  "        hint: 'Choose the weather above the composer. It is ambient animation only: it never reads your draft, never handles clicks or keys, and never restyles the composer.',",
  "        hint: 'Choose the weather above the composer: Auto follows the session state between light snow, fine rain, Wolf Warrior and Off; you can also pin any one mode. It is ambient animation only: it never reads your draft, never handles clicks or keys, and never restyles the composer.',",
  'STRINGS.en hint',
);
core = replaceOnce(
  core,
  "        hint: '选择输入框上方的天气。它只做纯氛围动画：不读取输入内容，不接管点击或按键，也不改动输入框样式。',",
  "        hint: '输入框上方天气：自动会随会话状态在细雪、细雨、战狼与关闭之间切换，也可以手动固定任意一种。它只做纯氛围动画：不读取输入内容，不接管点击或按键，也不改动输入框样式。',",
  'STRINGS.zh hint',
);

core = replaceBetween(
  core,
  '    let currentWeather = readStoredWeather();',
  '    /* ------------------------------------------------------------------ *\n     * Math helpers',
  `    let currentPreference = readStoredWeather();
    let autoWeatherState = 'idle';
    let currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
    const weatherListeners = new Set();

    function getWeather() {
      return currentWeather;
    }

    function getWeatherPreference() {
      return currentPreference;
    }

    function subscribeWeather(listener) {
      weatherListeners.add(listener);
      return () => {
        weatherListeners.delete(listener);
      };
    }

    function emitWeather() {
      for (const listener of Array.from(weatherListeners)) {
        try {
          listener();
        } catch {
          /* one bad subscriber must not stop the others */
        }
      }
    }

    function setWeather(next) {
      const valid = normalizeWeather(next);
      if (!valid) return false;
      let saved = true;
      try {
        window.localStorage.setItem(STORAGE_KEY, valid);
      } catch {
        saved = false;
      }
      const previousPreference = currentPreference;
      const previousWeather = currentWeather;
      currentPreference = valid;
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      if (previousPreference !== currentPreference || previousWeather !== currentWeather) emitWeather();
      return saved;
    }

    function setAutoWeatherState(state) {
      const next = normalizeAutoWeatherState(state);
      if (next === autoWeatherState) return;
      autoWeatherState = next;
      if (currentPreference !== 'auto') return;
      const nextWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      if (nextWeather !== currentWeather) {
        currentWeather = nextWeather;
        emitWeather();
      }
    }

    function clearAutoWeatherState() {
      setAutoWeatherState('idle');
    }

    function refreshWeatherFromStorage() {
      const next = readStoredWeather();
      if (next === currentPreference) return;
      currentPreference = next;
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);
      emitWeather();
    }

    function useWeather() {
      const [value, setValue] = React.useState(getWeatherPreference);
      React.useEffect(
        () => subscribeWeather(() => setValue(getWeatherPreference())),
        [],
      );
      return value;
    }

    /* ------------------------------------------------------------------ *
     * Math helpers`,
  'session-aware weather store',
);
core = replaceOnce(
  core,
  '     * Math helpers    /* ------------------------------------------------------------------ *\n     * Math helpers',
  '     * Math helpers',
  'dedupe math helpers comment',
);

core = replaceOnce(
  core,
  "    const TAU = Math.PI * 2;\n",
  "    const TAU = Math.PI * 2;\n    const warwolfArt = createHuaweiWarwolfArt();\n",
  'warwolf art instance',
);

// The user explicitly wants the weather to move like the reference demo.
// This host reports prefers-reduced-motion: reduce when Windows animations
// are disabled, which froze the engine. Keep the Canvas loop running always.
core = replaceOnce(
  core,
  `      const motionQuery = typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
      let reduced = Boolean(motionQuery && motionQuery.matches);`,
  `      const motionQuery = null;
      // Always animate: the plugin's animation is explicitly requested.
      let reduced = false;`,
  'always animate weather',
);
core = replaceOnce(
  core,
  `      const onMotionChange = () => {
        reduced = Boolean(motionQuery && motionQuery.matches);
        if (reduced) {
          if (rafId) window.cancelAnimationFrame(rafId);
          running = false;
          rafId = 0;
          resetWeather();
          if (width > 0 && height > 0) settleStill();
        } else {
          updateRunning();
        }
      };`,
  `      const onMotionChange = () => {
        // Always animate regardless of OS reduced-motion reporting.
        reduced = false;
        updateRunning();
      };`,
  'always animate weather motion change',
);

core = replaceOnce(
  core,
  "      const getWeatherValue = typeof options.getWeather === 'function' ? options.getWeather : getWeather;",
  "      const heroSurface = !!options.hero;\n      const getWeatherValue = typeof options.getWeather === 'function' ? options.getWeather : getWeather;",
  'heroSurface engine option',
);

core = replaceOnce(
  core,
  `      function resetWeather() {
        time = 0;
        if (weather === 'snow') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initSnow();
          rainDrops = [];
          rainRipples = [];
        } else if (weather === 'rain') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initRain();
        }
      }`,
  `      function resetWeather() {
        time = 0;
        if (weather === 'snow') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initSnow();
          rainDrops = [];
          rainRipples = [];
        } else if (weather === 'rain') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          initRain();
        } else if (weather === 'warwolf' || weather === 'off') {
          snowFlakes = [];
          ridge = [];
          frostLayer = null;
          frostLayerKey = '';
          rainDrops = [];
          rainRipples = [];
        }
      }`,
  'resetWeather warwolf',
);

core = replaceOnce(
  core,
  `        } else if (weather === 'rain') {
          renderRain();
        }
        ctx.globalAlpha = 1;`,
  `        } else if (weather === 'rain') {
          renderRain();
        } else if (weather === 'warwolf') {
          const contentHost = typeof canvas.closest === 'function' ? canvas.closest('[data-conversation-content]') : null;
          const scroller = contentHost && typeof contentHost.querySelector === 'function'
            ? contentHost.querySelector('[data-conversation-scroll]')
            : null;
          const followingTail = !scroller || !!(contentHost.querySelector('[data-chat-following-tail]'));
          if (heroSurface || followingTail) {
            warwolfArt.render(ctx, { width, height, band: BAND, dark, time, reduced, hero: heroSurface });
          }
        }
        ctx.globalAlpha = 1;`,
  'render warwolf',
);

core = replaceOnce(
  core,
  `        } else if (weather === 'rain') {
          for (let i = 0; i < 60; i += 1) step(0.05);
          rainRipples = [];
          seedStillRipples();
        }
        render();`,
  `        } else if (weather === 'rain') {
          for (let i = 0; i < 60; i += 1) step(0.05);
          rainRipples = [];
          seedStillRipples();
        }
        render();`,
  'settleStill warwolf',
);

core = replaceOnce(
  core,
  `        const engine = createAmbientEngine(canvas, {
          getWeather,
          subscribeWeather,
          target: card,
          skyCanvas,
        });`,
  `        const engine = createAmbientEngine(canvas, {
          getWeather,
          subscribeWeather,
          target: card,
          skyCanvas,
          hero: true,
        });`,
  'BlankWeatherCanvas hero option',
);

core = replaceBetween(
  core,
  '    function WeatherSwatch({ kind }) {',
  '    /**\n     * Configuration card rendered on this bundle\'s page in Plugins.',
  `    function WeatherSwatch({ kind }) {
      if (kind === 'auto') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('g', { fill: 'currentColor' },
            h('circle', { cx: 13, cy: 11, r: 1.3, opacity: 0.85 }),
            h('circle', { cx: 20, cy: 16, r: 1.0, opacity: 0.6 }),
            h('circle', { cx: 26, cy: 9, r: 1.15, opacity: 0.78 }),
          ),
          h('path', {
            d: 'M31 19 C33 14 35 12 37 16 C39 10 42 14 44 19 Z',
            fill: '#e85a20', opacity: 0.85,
          }),
          h('path', {
            d: 'M8 6 C15 1 23 2 29 5 M29 5 L25 6 M29 5 L27 1 M48 18 C49 23 47 27 43 30 M43 30 L47 29 M43 30 L45 26',
            fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #4278c8)',
            strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: 0.8,
          }),
        );
      }
      if (kind === 'off') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('path', {
            d: 'M20 15 H36', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.8, strokeLinecap: 'round', opacity: 0.55,
          }),
        );
      }
      if (kind === 'warwolf') {
        return h('svg', {
          className: 'dcw-swatch',
          viewBox: '0 0 56 36',
          'aria-hidden': 'true',
          focusable: 'false',
        },
          h('rect', {
            x: 6, y: 24, width: 44, height: 9, rx: 4.5,
            fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
          }),
          h('path', {
            d: 'M7 31 C8 25 10 22 12 17 C13 21 15 22 16 12 C18 18 20 22 22 14 C23 20 25 27 27 31 Z',
            fill: '#e85a20', opacity: 0.82,
          }),
          h('path', {
            d: 'M28 31 C29 26 31 23 32 18 C33 22 35 24 36 14 C38 21 40 25 43 13 C44 22 47 26 50 31 Z',
            fill: '#f39236', opacity: 0.68,
          }),
          h('g', { fill: '#e76a20', opacity: 0.8 },
            h('circle', { cx: 20, cy: 8, r: 1.0 }),
            h('circle', { cx: 36, cy: 7, r: 1.1 }),
            h('circle', { cx: 45, cy: 9.5, r: 0.8 }),
          ),
        );
      }
      const snow = kind === 'snow';
      return h('svg', {
        className: 'dcw-swatch',
        viewBox: '0 0 56 36',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', {
          x: 6, y: 24, width: 44, height: 9, rx: 4.5,
          fill: 'none', stroke: 'currentColor', strokeOpacity: 0.42, strokeWidth: 1.2,
        }),
        snow
          ? h(React.Fragment, null,
              h('g', { fill: 'currentColor' },
                h('circle', { cx: 12, cy: 8.5, r: 1.25, opacity: 0.9 }),
                h('circle', { cx: 19.5, cy: 16.5, r: 0.95, opacity: 0.66 }),
                h('circle', { cx: 27, cy: 10, r: 1.45, opacity: 0.82 }),
                h('circle', { cx: 34.5, cy: 18.5, r: 0.95, opacity: 0.62 }),
                h('circle', { cx: 23, cy: 21.5, r: 1.05, opacity: 0.75 }),
                h('circle', { cx: 37, cy: 7.5, r: 0.85, opacity: 0.55 }),
              ),
              h('path', {
                d: 'M9 23.3 Q14 21.7 18 22.4 T27 22.7 T37 22.1 T47 23.2',
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1.15, strokeLinecap: 'round', opacity: 0.8,
              }),
              h('g', {
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 0.8, strokeLinecap: 'round', opacity: 0.55,
              },
                h('path', { d: 'M54 1 L45 12 M54 1 L50 14 M54 1 L40 7 M54 1 L52 10' }),
                h('path', { d: 'M7 34 L15 27 M7 34 L12 25 M7 34 L18 31' }),
              ),
            )
          : h(React.Fragment, null,
              h('g', {
                fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1.15, strokeLinecap: 'round', opacity: 0.78,
              },
                h('path', { d: 'M14 4.5 L11.7 10.7 M25 8.5 L22.7 14.8 M35 4.5 L32.7 10.7 M43 10 L40.8 15.5 M20 16.5 L18.2 21' }),
              ),
              h('g', {
                fill: 'none', stroke: 'currentColor', strokeWidth: 0.9, opacity: 0.55,
              },
                h('ellipse', { cx: 17, cy: 23.6, rx: 3.5, ry: 1.1 }),
                h('ellipse', { cx: 32, cy: 23.6, rx: 2.7, ry: 0.85 }),
                h('ellipse', { cx: 43.5, cy: 23.6, rx: 2.1, ry: 0.65 }),
              ),
              h('path', {
                d: 'M9 22.9 L47 22.9', fill: 'none',
                stroke: 'var(--dsw-alias-brand-primary, #5b8fa8)',
                strokeWidth: 1, strokeLinecap: 'round', opacity: 0.5,
              }),
            ),
      );
    }

`,
  'WeatherSwatch warwolf',
);

core = replaceOnce(
  core,
  `      const options = [
        { value: 'snow', name: 'snow', desc: 'snowDesc' },
        { value: 'rain', name: 'rain', desc: 'rainDesc' },
      ];`,
  `      const options = [
        { value: 'auto', name: 'auto', desc: 'autoDesc' },
        { value: 'snow', name: 'snow', desc: 'snowDesc' },
        { value: 'rain', name: 'rain', desc: 'rainDesc' },
        { value: 'warwolf', name: 'warwolf', desc: 'warwolfDesc' },
        { value: 'off', name: 'off', desc: 'offDesc' },
      ];`,
  'WeatherConfig warwolf option',
);

core = replaceOnce(
  core,
  "      const weather = useWeather();\n",
  "      const weather = useWeather();\n      const effectiveWeather = getWeather();\n",
  'WeatherConfig effective weather',
);
core = replaceOnce(
  core,
  "        }, failed\n          ? t('saveFailed')\n          : `${t('current')}${t(weather)} · ${t('saved')}`),",
  "        }, failed\n          ? t('saveFailed')\n          : `${t('current')}${weather === 'auto' ? t('auto') + ' → ' + t(effectiveWeather) : t(weather)} · ${t('saved')}`),",
  'WeatherConfig auto footer',
);

core = replaceOnce(
  core,
  `.dcw-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
`,
  `.dcw-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.dcw-option:has(input[value="auto"]) {
  grid-column: 1 / -1;
}
`,
  'auto option full row CSS',
);

const output = `/*
 * Composer weather runtime for dsh-huawei-style.
 * Adapted from dsh-composer-weather v0.1.2
 * https://github.com/moonmoonCL/dsh-composer-weather
 * Copyright (c) 2026 dsh-composer-weather contributors.
 * Licensed under the MIT License; see LICENSE-dsh-composer-weather.txt.
 *
 * Changes: embedded as a factory inside the host plugin bundle, slot ids and
 * storage key are namespaced, registration happens through dsh-huawei-style's
 * existing apply(ctx), and Canvas sprite creation is guarded for headless tests.
 * The snow rendering and animation engine is otherwise unchanged.
 * Wolf Warrior mode, its flame/hero renderer and the four-way config card
 * are original additions for dsh-huawei-style.
 */
function createHuaweiComposerWeather(require) {
${core}

    function normalizeAutoWeatherState(state) {
      switch (state) {
        case 'idle':
        case 'thinking':
        case 'working':
        case 'conducting':
        case 'notification':
        case 'error':
        case 'happy':
        case 'sleeping':
          return state;
        default:
          return 'idle';
      }
    }

    function autoWeatherForState(state) {
      switch (normalizeAutoWeatherState(state)) {
        case 'working':
        case 'conducting':
        case 'happy':
          return 'warwolf';
        case 'thinking':
        case 'notification':
        case 'error':
          return 'rain';
        case 'sleeping':
          return 'off';
        case 'idle':
        default:
          return 'snow';
      }
    }

    function resolveWeatherMode(preference, state) {
      const valid = normalizeWeather(preference) || DEFAULT_WEATHER;
      return valid === 'auto' ? autoWeatherForState(state) : valid;
    }

    function applyWeather(ctx) {
      currentPreference = readStoredWeather();
      autoWeatherState = 'idle';
      currentWeather = resolveWeatherMode(currentPreference, autoWeatherState);

      ctx.effect(
        () => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }),
        'dsh-huawei-style: composer weather locale',
      );

      ctx.effect(() => {
        const previous = document.getElementById('dsh-huawei-weather-styles');
        if (previous) previous.remove();
        const style = document.createElement('style');
        style.id = 'dsh-huawei-weather-styles';
        style.textContent = CSS_TEXT;
        document.head.appendChild(style);
        return () => {
          style.remove();
        };
      }, 'dsh-huawei-style: composer weather styles');

      ctx.effect(() => {
        const onStorage = (event) => {
          if (event.key === STORAGE_KEY || event.key === null) refreshWeatherFromStorage();
        };
        window.addEventListener('storage', onStorage);
        return () => {
          window.removeEventListener('storage', onStorage);
        };
      }, 'dsh-huawei-style: cross-tab weather preference sync');

      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay',
        id: 'huawei-weather',
        order: -9,
        locale: NS,
      }, SessionWeather));

      ctx.slots.inject('conversation.hero.frame', () => ctx.slots.register({
        name: 'conversation.hero.frame',
        id: 'huawei-weather-blank',
        order: 100,
        locale: NS,
      }, HeroWeatherFrame));

      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE,
        locale: NS,
      }, WeatherConfig));
    }

    return {
      applyWeather,
      setSessionState: setAutoWeatherState,
      clearSessionState: clearAutoWeatherState,
      getWeather,
      getWeatherPreference,
    };
}
`;
if (output.includes('window.__ModuleLoader__.load')) throw new Error('outer loader wrapper was not removed');
if (output.includes("return { inject: ['slots', 'locale'], apply };")) throw new Error('reference plugin export remains');
writeFileSync(outPath, output);
console.log(`weather-runtime.js ${Buffer.byteLength(output)} bytes`);
