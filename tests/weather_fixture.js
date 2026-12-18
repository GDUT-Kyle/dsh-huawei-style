(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const state = {
    mode: params.get('mode') === 'blank' ? 'blank' : 'session',
    theme: params.get('theme') === 'light' ? 'light' : 'dark',
  };
  let simulateScrolledAway = false;
  const STORAGE_KEY = 'dsh.huaweiComposerWeather.v1';
  const requestedWeather = params.get('weather');
  const initialWeather = requestedWeather === 'auto' || requestedWeather === 'snow' || requestedWeather === 'rain' || requestedWeather === 'warwolf' || requestedWeather === 'off'
    ? requestedWeather
    : 'auto';
  try { localStorage.setItem(STORAGE_KEY, initialWeather); } catch { /* ignore */ }

  const cleanups = [];
  const registrations = [];
  const localeRegistrations = [];
  let roots = [];
  let disposed = false;
  const ctx = {
    effect(fn, label) {
      const dispose = fn();
      if (typeof dispose === 'function') cleanups.push({ label, dispose });
    },
    locale: {
      register(ns, dict) {
        localeRegistrations.push({ ns, dict });
        return () => {};
      },
    },
    slots: {
      inject(name, fn) { return fn(); },
      register(descriptor, Component) {
        registrations.push({ ...descriptor, Component });
        return () => {};
      },
    },
  };

  const captured = window.__ModuleLoader__.captured;
  if (!captured) throw new Error('client.js was not captured');
  const plugin = captured.factory(function requireShim(name) {
    if (name === 'react') return window.React;
    if (name === 'react-dom') return window.ReactDOM;
    throw new Error('unexpected require(' + name + ')');
  });
  plugin.apply(ctx);
  const weatherApi = plugin.weather || {};
  // Debug/demo hook for the offline fixture; the production plugin does not
  // expose a global. Used by capture_auto_switch_demo.mjs to drive the same
  // session-state API that the real mascot calls.
  window.__weatherFixture = { weatherApi, remount, alphaStats, state };

  const overlay = registrations.find((e) => e.name === 'conversation.input.overlay' && e.id === 'huawei-weather');
  const frame = registrations.find((e) => e.name === 'conversation.hero.frame' && e.id === 'huawei-weather-blank');
  const configEntry = registrations.find((e) => e.name === 'plugins.bundle.config' && e.key === 'dsh-huawei-style');
  if (!overlay) throw new Error('huawei-weather overlay missing');
  if (!frame) throw new Error('huawei-weather-blank HOC missing');
  if (!configEntry) throw new Error('plugins.bundle.config weather picker missing');

  function makeConfigComponent() {
    const lang = params.get('lang') === 'en' ? 'en' : 'zh';
    const first = localeRegistrations.find((entry) => entry.ns === 'huawei-weather');
    const dict = (first && first.dict && first.dict[lang]) || {};
    return React.createElement(configEntry.Component, { t: (key) => (dict[key] !== undefined ? dict[key] : key) });
  }

  function cardHtml(withAnchor) {
    return `
      <div class="hero-headline" data-harness-hero>构建万物互联的智能世界</div>
      <section class="transcript">
        <div class="bubble">试试把输入框上方的细雪做得克制一点。</div>
        <p>雪尘、薄雪檐与两角霜花，安静清冷。天气带只占输入框上方约 160px。</p>
        <p class="lead">不读取草稿，不抢走输入框的注意力。</p>
      </section>
      <div class="composer-seat">
        <div class="card" data-composer-card>
          ${withAnchor ? '<div class="overlayAnchor" data-composer-overlay></div>' : ''}
          <div class="grow"><div class="draft"></div><div class="placeholder">Ask anything, @ to mention, / for actions</div></div>
          <div class="toolbar" data-harness-toolbar>
            <div class="tools"><span class="plus">+</span><span>HUAWEI</span></div>
            <div class="trailing"><span>Auto</span><span class="send">↑</span></div>
          </div>
          <div class="dock" data-harness-dock><span>Context 0%</span></div>
        </div>
      </div>`;
  }

  function unmountRoots() {
    for (const root of roots) {
      try { root.unmount(); } catch { /* already gone */ }
    }
    roots = [];
    document.getElementById('conversation-stage').innerHTML = '';
    document.getElementById('hero-frame-root').innerHTML = '';
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function frames(count = 2) {
    // Headless Chromium may throttle requestAnimationFrame after the first paint;
    // yield through timers instead so the fixture also completes under --dump-dom.
    for (let i = 0; i < count; i += 1) await wait(40);
  }

  async function remount(mode, theme) {
    if (mode) state.mode = mode;
    if (theme) state.theme = theme;
    unmountRoots();
    if (state.theme === 'dark') document.body.setAttribute('data-ds-dark-theme', '');
    else document.body.removeAttribute('data-ds-dark-theme');
    document.body.classList.toggle('blank', state.mode === 'blank');
    const conversation = document.getElementById('conversation-stage');
    conversation.innerHTML = cardHtml(state.mode === 'session');
    // Mirror the real Conversation DOM: the scrollport sits inside
    // [data-conversation-content], and ChatView exposes data-chat-following-tail
    // only while the user is following the latest message.
    const scrollerMarker = document.createElement('span');
    scrollerMarker.setAttribute('data-conversation-scroll', '');
    scrollerMarker.hidden = true;
    conversation.appendChild(scrollerMarker);
    if (!simulateScrolledAway) {
      const tailMarker = document.createElement('span');
      tailMarker.setAttribute('data-chat-following-tail', '');
      tailMarker.hidden = true;
      conversation.appendChild(tailMarker);
    }
    if (state.mode === 'session') {
      const anchor = conversation.querySelector('[data-composer-overlay]');
      const root = ReactDOM.createRoot(anchor);
      root.render(React.createElement(overlay.Component, { sessionId: 'fixture-session' }));
      roots.push(root);
    }
    const heroRoot = ReactDOM.createRoot(document.getElementById('hero-frame-root'));
    heroRoot.render(React.createElement(frame.Component, {
      hero: state.mode === 'blank',
      children: React.createElement('div', { 'data-harness-frame-child': '', hidden: true }, 'conversation body'),
    }));
    roots.push(heroRoot);
    await frames(3);
    await wait(320);
  }

  function alphaStats(canvas, dpr) {
    const g = canvas.getContext('2d');
    const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
    const bandRows = Math.min(canvas.height, Math.round(160 * dpr));
    let bandPixels = 0;
    let cardPixels = 0;
    let bandHighAlpha = 0;
    let bandSumAlpha = 0;
    let bandSumAlphaAll = 0;
    let bandTopY = bandRows;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const i = (y * canvas.width + x) * 4;
        const alpha = data[i + 3];
        if (y < bandRows) {
          bandSumAlphaAll += alpha;
          if (alpha > 8 && bandTopY === bandRows) bandTopY = y;
        }
        if (alpha > 8) {
          if (y < bandRows) {
            bandPixels += 1;
            bandSumAlpha += alpha;
            sumR += data[i];
            sumG += data[i + 1];
            sumB += data[i + 2];
            if (alpha > 160) bandHighAlpha += 1;
          } else {
            cardPixels += 1;
          }
        }
      }
    }
    return {
      bandPixels, cardPixels, width: canvas.width, height: canvas.height,
      bandHighAlpha,
      highAlphaFraction: bandPixels ? bandHighAlpha / bandPixels : 0,
      meanBandAlpha: bandPixels ? bandSumAlpha / bandPixels : 0,
      meanBandAlphaAll: bandPixels ? bandSumAlphaAll / Math.max(1, canvas.width * bandRows) : 0,
      paintedHeight: bandPixels ? (bandRows - bandTopY) / Math.max(1e-6, dpr) : 0,
      sumR, sumG, sumB,
      warm: sumR > sumB * 1.15,
    };
  }

  async function runChecks() {
    const lines = [];
    const fails = [];
    const check = (name, ok, detail) => {
      lines.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
      if (!ok) fails.push(name);
    };
    await remount('session', 'light');
    let card = document.querySelector('[data-composer-card]');
    let canvas = card && card.querySelector('[data-dcw-session]');
    check('session canvas mounted', !!canvas);
    check('weather style element present', document.querySelectorAll('#dsh-huawei-weather-styles').length === 1);
    check('two weather slot registrations active',
      registrations.some((e) => e.id === 'huawei-weather') && registrations.some((e) => e.id === 'huawei-weather-blank'));
    check('card isolation', getComputedStyle(card).isolation === 'isolate', getComputedStyle(card).isolation);
    if (canvas) {
      const r = card.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      const dpr = canvas.width / Math.max(1, cr.width);
      const s = alphaStats(canvas, dpr);
      check('canvas is above card and 160px band high', Math.abs(cr.bottom - r.bottom) < 2 && Math.abs(cr.height - (r.height + 160)) < 2,
        `card=${r.width}x${r.height}, canvas=${cr.width}x${cr.height}`);
      check('snow dust rendered in sky band', s.bandPixels > 20, 'alpha pixels=' + s.bandPixels);
      check('frost/ridge rendered inside card region', s.cardPixels > 20, 'alpha pixels=' + s.cardPixels);
      check('canvas style pointerEvents/zIndex', canvas.style.pointerEvents === 'none' && canvas.style.zIndex === '-1');
    }
    const lightBand = canvas ? alphaStats(canvas, canvas.width / Math.max(1, canvas.getBoundingClientRect().width)).bandPixels : 0;

    await remount('session', 'dark');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const r = card.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('dark theme canvas live', document.body.hasAttribute('data-ds-dark-theme') && s.bandPixels > 20 && s.cardPixels > 20,
        `band=${s.bandPixels}, card=${s.cardPixels}, lightBand=${lightBand}`);
    } else check('dark theme canvas live', false, 'no canvas');

    await remount('blank', 'light');
    card = document.querySelector('[data-composer-card]');
    const main = card && card.querySelector('[data-dcw-blank-session]');
    const sky = document.querySelector('[data-dcw-blank-sky]');
    check('blank hero main portal canvas mounted in card', !!main);
    check('blank hero sky canvas mounted', !!sky);
    check('blank hero weather frame + layout-neutral wrapper',
      !!document.querySelector('.dcw-hero-frame') && getComputedStyle(document.querySelector('.dcw-hero-frame')).display === 'contents');
    if (main) {
      const cr = main.getBoundingClientRect();
      const mr = main.parentElement.getBoundingClientRect();
      const s = alphaStats(main, main.width / Math.max(1, cr.width));
      check('blank main canvas clipped to card region', String(main.style.clipPath).replace(/\s/g, '').includes('inset(160px00)') || String(main.style.clipPath).includes('160px'),
        String(main.style.clipPath));
      check('blank main canvas spans card width and clipped region aligns with card',
        Math.abs(cr.width - mr.width) < 2 && Math.abs((cr.top + 160) - mr.top) < 2 && Math.abs(cr.height - (mr.height + 160)) < 2,
        `main=${cr.width}x${cr.height} top=${Math.round(cr.top)}, card=${mr.width}x${mr.height} top=${Math.round(mr.top)}`);
      check('blank main canvas draws frost/ridge inside card', s.cardPixels > 20, 'card alpha pixels=' + s.cardPixels);
    }
    if (sky) {
      const sr = sky.getBoundingClientRect();
      const s = alphaStats(sky, sky.width / Math.max(1, sr.width));
      check('blank sky canvas draws snow dust in 160px band', sr.height > 150 && sr.height < 170 && s.bandPixels > 20,
        `sky=${sr.width}x${sr.height}, band alpha=${s.bandPixels}`);
    }
    await remount('session', 'light');
    check('leaving blank removes placeholder canvases',
      !document.querySelector('[data-dcw-blank-session]') && !document.querySelector('[data-dcw-blank-sky]'));

    // ---- Session-state auto weather + manual picker + Wolf Warrior mode ----
    const locale = localeRegistrations.find((entry) => entry.ns === 'huawei-weather');
    check('config card registered for dsh-huawei-style', !!configEntry);
    check('weather locale exposes auto, warwolf and off in zh/en',
      !!(locale && locale.dict && locale.dict.zh.auto && locale.dict.en.auto
        && locale.dict.zh.warwolf && locale.dict.en.warwolf && locale.dict.zh.off && locale.dict.en.off));
    check('weather runtime exposes session-state hooks',
      typeof weatherApi.setSessionState === 'function' && typeof weatherApi.clearSessionState === 'function'
        && typeof weatherApi.getWeather === 'function' && typeof weatherApi.getWeatherPreference === 'function');
    const configRoot = document.getElementById('config-root');
    const configUi = ReactDOM.createRoot(configRoot);
    configUi.render(makeConfigComponent());
    await wait(140);
    const autoRadio = configRoot.querySelector('input[value="auto"]');
    const guardRadio = configRoot.querySelector('input[value="warwolf"]');
    const rainRadio = configRoot.querySelector('input[value="rain"]');
    const offRadio = configRoot.querySelector('input[value="off"]');
    check('config card offers auto, snow, rain, warwolf and off',
      configRoot.querySelectorAll('input[type="radio"]').length === 5
        && !!autoRadio && !!guardRadio && !!rainRadio && !!offRadio);
    check('auto is the default preference',
      localStorage.getItem(STORAGE_KEY) === 'auto' && weatherApi.getWeatherPreference() === 'auto' && !!autoRadio && autoRadio.checked);
    check('config footer resolves auto to snow while idle',
      configRoot.textContent.includes('自动') && configRoot.textContent.includes('细雪'),
      'footer=' + (configRoot.querySelector('.dcw-config-foot') || {}).textContent);

    // The eight states emitted by the mascot drive the auto weather resolver.
    const autoMap = [
      ['idle', 'snow'], ['thinking', 'rain'], ['working', 'warwolf'], ['conducting', 'warwolf'],
      ['notification', 'rain'], ['error', 'rain'], ['happy', 'warwolf'], ['sleeping', 'off'],
    ];
    let autoMapOk = true;
    const autoMapSeen = [];
    for (const [stateName, expected] of autoMap) {
      weatherApi.setSessionState(stateName);
      await wait(25);
      const got = weatherApi.getWeather();
      if (got !== expected) autoMapOk = false;
      autoMapSeen.push(stateName + '→' + got);
    }
    weatherApi.setSessionState('idle');
    await wait(150);
    check('auto maps all eight session states to expected weather', autoMapOk && weatherApi.getWeather() === 'snow',
      autoMapSeen.join(', '));

    // The live canvas must follow auto transitions, not just the API value.
    const liveStats = () => {
      const liveCard = document.querySelector('[data-composer-card]');
      const liveCanvas = liveCard && liveCard.querySelector('[data-dcw-session]');
      if (!liveCanvas) return null;
      const rect = liveCanvas.getBoundingClientRect();
      return alphaStats(liveCanvas, liveCanvas.width / Math.max(1, rect.width));
    };
    weatherApi.setSessionState('working');
    await wait(280);
    let autoStats = liveStats();
    check('auto live-switches to warm warwolf while working',
      weatherApi.getWeather() === 'warwolf' && !!autoStats && autoStats.bandPixels > 200 && autoStats.warm && autoStats.cardPixels === 0,
      autoStats ? `mode=${weatherApi.getWeather()}, band=${autoStats.bandPixels}, card=${autoStats.cardPixels}` : 'no canvas');
    weatherApi.setSessionState('thinking');
    await wait(280);
    autoStats = liveStats();
    check('auto live-switches to rain while thinking',
      weatherApi.getWeather() === 'rain' && !!autoStats && autoStats.bandPixels > 20 && !autoStats.warm,
      autoStats ? `mode=${weatherApi.getWeather()}, band=${autoStats.bandPixels}, warm=${autoStats.warm}` : 'no canvas');
    weatherApi.setSessionState('sleeping');
    await wait(280);
    autoStats = liveStats();
    check('auto clears the canvas while sleeping',
      weatherApi.getWeather() === 'off' && !!autoStats && autoStats.bandPixels === 0 && autoStats.cardPixels === 0,
      autoStats ? `mode=${weatherApi.getWeather()}, band=${autoStats.bandPixels}` : 'no canvas');
    weatherApi.setSessionState('idle');
    await wait(280);
    autoStats = liveStats();
    check('auto returns to cool snow after idle', weatherApi.getWeather() === 'snow' && !!autoStats && autoStats.bandPixels > 20 && !autoStats.warm,
      autoStats ? `mode=${weatherApi.getWeather()}, band=${autoStats.bandPixels}, warm=${autoStats.warm}` : 'no canvas');

    // Choosing a manual weather pins it regardless of later session state.
    if (guardRadio) guardRadio.click();
    await wait(180);
    check('warwolf selection persisted', localStorage.getItem(STORAGE_KEY) === 'warwolf', 'stored=' + localStorage.getItem(STORAGE_KEY));
    check('config footer names current mode', configRoot.textContent.includes('战狼'));
    weatherApi.setSessionState('sleeping');
    await wait(80);
    check('manual choice overrides session-state auto mapping',
      weatherApi.getWeatherPreference() === 'warwolf' && weatherApi.getWeather() === 'warwolf');
    weatherApi.setSessionState('idle');
    await wait(80);

    await remount('session', 'light');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    check('warwolf session canvas mounted', !!canvas);
    if (canvas) {
      const r = card.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('warwolf draws flames inside the weather band', s.bandPixels > 200 && s.warm,
        `band=${s.bandPixels}, R=${Math.round(s.sumR)}, B=${Math.round(s.sumB)}`);
      check('warwolf never paints inside the composer card', s.cardPixels === 0, 'card alpha pixels=' + s.cardPixels);
      check('warwolf flame alpha stays translucent', s.highAlphaFraction < 0.08 && s.meanBandAlpha < 90 && s.meanBandAlphaAll < 16,
        `high=${s.highAlphaFraction.toFixed(3)}, meanPainted=${s.meanBandAlpha.toFixed(1)}, meanAll=${s.meanBandAlphaAll.toFixed(2)}`);
      check('warwolf fire stays in a shallow strip above the card', s.paintedHeight > 20 && s.paintedHeight <= 58,
        `paintedHeight=${s.paintedHeight.toFixed(1)}px`);
      check('warwolf canvas remains click-through', canvas.style.pointerEvents === 'none' && canvas.style.zIndex === '-1');
      check('warwolf canvas keeps 160px band geometry', Math.abs(cr.height - (r.height + 160)) < 2);
    }
    simulateScrolledAway = true;
    await remount('session', 'light');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('warwolf hides when reading older messages', s.bandPixels === 0 && s.cardPixels === 0,
        `band=${s.bandPixels}, card=${s.cardPixels}`);
    } else check('warwolf hides when reading older messages', false, 'no canvas');
    simulateScrolledAway = false;
    await remount('session', 'dark');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('warwolf dark theme canvas live',
        document.body.hasAttribute('data-ds-dark-theme') && s.bandPixels > 200 && s.cardPixels === 0 && s.warm,
        `band=${s.bandPixels}, card=${s.cardPixels}`);
      check('warwolf dark theme alpha and strip stay compact',
        s.meanBandAlphaAll < 22 && s.highAlphaFraction < 0.10 && s.paintedHeight > 20 && s.paintedHeight <= 58,
        `meanAll=${s.meanBandAlphaAll.toFixed(2)}, high=${s.highAlphaFraction.toFixed(3)}, paintedHeight=${s.paintedHeight.toFixed(1)}px`);
    } else check('warwolf dark theme canvas live', false, 'no canvas');

    await remount('blank', 'light');
    card = document.querySelector('[data-composer-card]');
    const warMain = card && card.querySelector('[data-dcw-blank-session]');
    const warSky = document.querySelector('[data-dcw-blank-sky]');
    if (warMain && warSky) {
      const sr = warSky.getBoundingClientRect();
      const ms = alphaStats(warMain, warMain.width / Math.max(1, warMain.getBoundingClientRect().width));
      const ss = alphaStats(warSky, warSky.width / Math.max(1, sr.width));
      check('warwolf blank sky mirrors flames', ss.bandPixels > 200 && ss.warm && ss.paintedHeight <= 42,
        `sky band=${ss.bandPixels}, paintedHeight=${ss.paintedHeight.toFixed(1)}px`);
      check('warwolf blank card stays clear of paint', ms.cardPixels === 0, 'card alpha pixels=' + ms.cardPixels);
      check('warwolf blank effect stays compact and translucent',
        ss.paintedHeight > 16 && ss.meanBandAlphaAll < 12 && ms.paintedHeight <= 42,
        `skyHeight=${ss.paintedHeight.toFixed(1)}px, skyMeanAll=${ss.meanBandAlphaAll.toFixed(2)}, mainHeight=${ms.paintedHeight.toFixed(1)}px`);
    } else check('warwolf blank sky mirrors flames', false, 'missing warwolf blank canvases');

    // Rain must remain selectable and untouched.
    if (rainRadio) rainRadio.click();
    await wait(160);
    check('rain selection persisted', localStorage.getItem(STORAGE_KEY) === 'rain', 'stored=' + localStorage.getItem(STORAGE_KEY));
    await remount('session', 'light');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('rain still draws in the weather band', s.bandPixels > 20, 'band=' + s.bandPixels);
    } else check('rain still draws in the weather band', false, 'no canvas');

    const offRadioAgain = configRoot.querySelector('input[value="off"]');
    if (offRadioAgain) offRadioAgain.click();
    await wait(160);
    check('off selection persisted', localStorage.getItem(STORAGE_KEY) === 'off', 'stored=' + localStorage.getItem(STORAGE_KEY));
    check('config footer names off mode', configRoot.textContent.includes('关闭'));
    await remount('session', 'light');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('off clears weather canvas', s.bandPixels === 0 && s.cardPixels === 0,
        `band=${s.bandPixels}, card=${s.cardPixels}, paintedHeight=${s.paintedHeight.toFixed(1)}px`);
    } else check('off clears weather canvas', false, 'no canvas');

    // Return to Auto: idle resolves to snow, then a live session-state change
    // should switch the untouched Auto preference to Wolf Warrior.
    weatherApi.setSessionState('idle');
    await wait(80);
    const autoRadioAgain = configRoot.querySelector('input[value="auto"]');
    if (autoRadioAgain) autoRadioAgain.click();
    await wait(200);
    check('auto selection persisted', localStorage.getItem(STORAGE_KEY) === 'auto' && weatherApi.getWeatherPreference() === 'auto',
      'stored=' + localStorage.getItem(STORAGE_KEY));
    check('config footer resolves auto to snow at idle again',
      configRoot.textContent.includes('自动') && configRoot.textContent.includes('细雪'));
    await remount('session', 'light');
    card = document.querySelector('[data-composer-card]');
    canvas = card && card.querySelector('[data-dcw-session]');
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('auto idle renders the cool snow scene', s.bandPixels > 20 && !s.warm, `band=${s.bandPixels}, warm=${s.warm}`);
    } else check('auto idle renders the cool snow scene', false, 'no canvas');
    weatherApi.setSessionState('happy');
    await wait(300);
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('auto switches the live canvas to warwolf for happy', weatherApi.getWeather() === 'warwolf' && s.bandPixels > 200 && s.warm && s.cardPixels === 0,
        `mode=${weatherApi.getWeather()}, band=${s.bandPixels}, card=${s.cardPixels}`);
    } else check('auto switches the live canvas to warwolf for happy', false, 'no canvas');
    weatherApi.clearSessionState();
    await wait(300);
    if (canvas) {
      const cr = canvas.getBoundingClientRect();
      const s = alphaStats(canvas, canvas.width / Math.max(1, cr.width));
      check('clearing session state returns auto to idle snow', weatherApi.getWeather() === 'snow' && s.bandPixels > 20,
        `mode=${weatherApi.getWeather()}, band=${s.bandPixels}`);
    } else check('clearing session state returns auto to idle snow', false, 'no canvas');
    configUi.unmount();

    if (disposed) throw new Error('already disposed');
    disposed = true;
    for (const { dispose } of cleanups.splice(0).reverse()) {
      try { dispose(); } catch { /* cleanup */ }
    }
    unmountRoots();
    check('dispose removes weather style',
      document.querySelectorAll('#dsh-huawei-weather-styles').length === 0);

    const box = document.getElementById('test-results');
    box.hidden = false;
    box.textContent = 'WEATHER_FIXTURE ' + (fails.length ? 'FAIL ' + fails.length : 'PASS ALL') + '\n' + lines.join('\n');
    document.title = fails.length ? 'WEATHER_FIXTURE FAIL' : 'WEATHER_FIXTURE PASS';
  }

  remount(state.mode, state.theme)
    .then(() => {
      if (params.get('config') === '1') {
        document.body.classList.add('show-config');
        const configPreview = ReactDOM.createRoot(document.getElementById('config-root'));
        configPreview.render(makeConfigComponent());
      }
      if (params.get('test') === '1') return runChecks();
      return undefined;
    })
    .then(() => { window.__harnessReady = true; })
    .catch((error) => {
      const box = document.getElementById('test-results');
      box.hidden = false;
      box.textContent = 'WEATHER_FIXTURE ERROR\n' + (error && error.stack ? error.stack : error);
      document.title = 'WEATHER_FIXTURE ERROR';
    });
})();
