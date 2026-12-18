// Headless state-machine test for the generated client.js (no DOM renderer).
// Runs the real client bundle through a tiny React-hook shim so the mascot's
// selectors, moment timers, and sleep timer are exercised deterministically.
import { readFileSync } from 'node:fs';

const clientPath = new URL('../client.js', import.meta.url);
const source = readFileSync(clientPath, 'utf8');

let pluginConfig = null;
globalThis.window = {
  __ModuleLoader__: {
    load(config) {
      pluginConfig = config;
    },
  },
  addEventListener() {},
  removeEventListener() {},
};
globalThis.document = {
  getElementById() {
    return null;
  },
  createElement(tag) {
    return { tagName: tag, id: '', textContent: '', remove() {} };
  },
  head: { appendChild() {} },
};

// Fake clock + timers.
let fakeNow = 1_000_000;
const realDateNow = Date.now;
Date.now = () => fakeNow;
const timers = new Map();
let nextTimerId = 1;
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
globalThis.setTimeout = (fn, ms) => {
  const id = nextTimerId++;
  timers.set(id, { fn, at: fakeNow + Math.max(0, Number(ms) || 0) });
  return id;
};
globalThis.clearTimeout = (id) => {
  timers.delete(id);
};

// Evaluate the generated bundle so it registers itself with the mock loader.
new Function(source)();

// Capture the module registration, then instantiate the plugin.
if (!pluginConfig) throw new Error('client.js did not call window.__ModuleLoader__.load');
let capturedPlugin = null;
let activeHooks = null;
const mockReact = {
  createElement: (...args) => activeHooks.h(...args),
  useState: (...args) => activeHooks.useState(...args),
  useRef: (...args) => activeHooks.useRef(...args),
  useCallback: (...args) => activeHooks.useCallback(...args),
  useEffect: (...args) => activeHooks.useEffect(...args),
};
function makeComponent() {
  return pluginConfig.factory((name) => {
    if (name !== 'react') throw new Error(`unexpected require(${name})`);
    return mockReact;
  });
}

// DOM-independent hook harness.
function createHarness(component, world) {
  const slots = [];
  const cleanups = new Map();
  let cursor = 0;
  let dirty = false;
  let rendered = null;
  let renderCount = 0;
  let pendingEffects = [];

  function h(type, props, ...children) {
    return { type, props: props || {}, children };
  }
  function depsChanged(prev, next) {
    if (!prev || !next) return true;
    if (prev.length !== next.length) return true;
    for (let i = 0; i < prev.length; i++) if (!Object.is(prev[i], next[i])) return true;
    return false;
  }
  function useState(init) {
    const idx = cursor++;
    if (!(idx in slots)) slots[idx] = typeof init === 'function' ? init() : init;
    const set = (value) => {
      const prev = slots[idx];
      const next = typeof value === 'function' ? value(prev) : value;
      if (!Object.is(prev, next)) {
        slots[idx] = next;
        dirty = true;
      }
    };
    return [slots[idx], set];
  }
  function useRef(init) {
    const idx = cursor++;
    if (!(idx in slots)) slots[idx] = { current: init };
    return slots[idx];
  }
  function useCallback(fn) {
    return fn;
  }
  function useEffect(fn, deps) {
    const idx = cursor++;
    const slot = slots[idx] || { deps: undefined, mounted: false };
    slots[idx] = slot;
    if (!slot.mounted || depsChanged(slot.deps, deps)) {
      slot.deps = deps;
      slot.mounted = true;
      pendingEffects.push({ idx, fn });
    }
  }
  const hooks = { h, useState, useRef, useCallback, useEffect };

  function renderOnce() {
    cursor = 0;
    pendingEffects = [];
    dirty = false;
    activeHooks = hooks;
    rendered = component(makeProps());
    renderCount += 1;
    return rendered;
  }
  function flushEffects() {
    let guard = 0;
    while (guard++ < 20) {
      const effects = pendingEffects;
      pendingEffects = [];
      for (const effect of effects) {
        if (cleanups.has(effect.idx)) {
          try {
            cleanups.get(effect.idx)();
          } catch (e) {
            throw new Error(`effect cleanup failed: ${e.stack || e}`);
          }
          cleanups.delete(effect.idx);
        }
        const cleanup = effect.fn();
        if (typeof cleanup === 'function') cleanups.set(effect.idx, cleanup);
      }
      if (!dirty) break;
      renderOnce();
    }
    if (!rendered) throw new Error('component did not render');
    return rendered;
  }
  function flush() {
    while (dirty || pendingEffects.length || !rendered) {
      renderOnce();
      flushEffects();
      if (!dirty && !pendingEffects.length) break;
    }
    return rendered;
  }

  // Build snapshot data from the mutable world on each call.
  function makeProps() {
    const sid = world.sessionId || 's1';
    const status = new Map();
    const ownStatus = { completionUnread: false };
    if (world.ownStatusRunning !== undefined) ownStatus.running = world.ownStatusRunning;
    if (world.pending) ownStatus.pendingInteraction = { id: 'ask-1' };
    status.set(sid, ownStatus);
    for (const subId of world.subagents || []) {
      const st = { completionUnread: false };
      const sr = world.subRunning && world.subRunning[subId];
      if (sr !== undefined) st.running = sr;
      if (world.subPending && world.subPending[subId]) st.pendingInteraction = { id: 'ask-sub' };
      status.set(subId, st);
    }
    const byId = {};
    byId[sid] = { id: sid, running: world.sessionRunning === true };
    const catalog = [];
    for (const subId of world.subagents || []) {
      const sum = { id: subId, running: !!((world.subSummary || {})[subId]) };
      byId[subId] = sum;
      catalog.push({ id: subId, createdAt: 1, mode: 'one-shot' });
    }
    const projectionsBySession = {};
    if (catalog.length) projectionsBySession[sid] = { values: { subagentCatalog: catalog } };
    const sessionsSnapshot = { ids: [sid, ...(world.subagents || [])], byId, phase: 'ready', projectionsBySession };
    const sessionSnapshot = { sessionId: sid, running: world.sessionRunning === true, subagent: null };

    const blocks = Array.from(world.partial || '').map((ch) => ({
      kind:
        ch === 'r' ? 'reasoning' :
        ch === 't' ? 'text' :
        ch === 'c' ? 'tool-call' :
        ch === 'i' ? 'image' : 'other',
    }));
    const tlTurns = new Map();
    const tlOrder = [];
    if (world.openTurn) {
      tlOrder.push(1);
      tlTurns.set(1, { turn: 1, status: 'open' });
    } else if (world.endReason) {
      tlOrder.push(1);
      tlTurns.set(1, { turn: 1, status: 'closed', end: { data: { reason: { kind: world.endReason } } } });
    }
    const nodes = [];
    if (world.errorSeq) nodes.push({ kind: 'turn-error', seq: world.errorSeq, message: 'simulated' });
    const runningCalls = new Array(world.runningCalls || 0).fill(0).map((_, i) => ({ callId: `c${i}` }));
    const chatSnapshot = {
      order: [],
      nodes: {},
      locations: {},
      navigation: {},
      timeline: { turnOrder: tlOrder, turns: tlTurns },
      legacy: {
        nodes,
        turnTimings: {},
        turnEnds: new Map(),
        partial: world.partial ? { turn: 1, step: 1, blocks } : null,
        runningCalls,
      },
    };
    return {
      sessionId: sid,
      useSessionStatus: (selector) => selector(status),
      useSessions: (selector) => selector(sessionsSnapshot),
      useSession: (selector) => selector(sessionSnapshot),
      useChat: (selector) => selector(chatSnapshot),
    };
  }

  function advance(ms) {
    const target = fakeNow + ms;
    let guard = 0;
    while (guard++ < 200) {
      let next = null;
      for (const [id, t] of timers.entries()) {
        if (t.at <= target && (!next || t.at < next.t.at)) next = { id, t };
      }
      if (!next) break;
      timers.delete(next.id);
      fakeNow = next.t.at;
      next.t.fn();
      flush();
    }
    fakeNow = target;
    flush();
  }

  function state() {
    if (!rendered) flush();
    return rendered.props['data-state'];
  }
  function label() {
    if (!rendered) flush();
    const canvas = rendered.children && rendered.children[0];
    return canvas && canvas.props ? canvas.props['aria-label'] : undefined;
  }
  function update(fields) {
    Object.assign(world, fields);
    dirty = true;
    flush();
    return state();
  }
  return { flush, advance, state, label, update, get renderCount() { return renderCount; }, world };
}

function assert(condition, message) {
  if (!condition) throw new Error('ASSERT FAILED: ' + message);
}

// Instantiate the plugin and capture the mascot component from its overlay registration.
let overlay = null;
const applyPlugin = makeComponent();
const ctx = {
  effect(fn) { fn(); },
  locale: { register() { return () => {}; } },
  slots: {
    inject(name, fn) { fn(); },
    register(meta, component) {
      if (meta.name === 'conversation.input.overlay' && meta.id === 'huawei-pixel-mascot') overlay = { meta, component };
      return () => {};
    },
  },
};
applyPlugin.apply(ctx);
assert(overlay, 'mascot overlay registration missing');
assert(overlay.meta.id === 'huawei-pixel-mascot', 'mascot overlay id mismatch: ' + overlay.meta.id);
assert(Array.isArray(applyPlugin.inject) && applyPlugin.inject.includes('slots'), 'plugin inject missing slots');
console.log('apply(): registered', overlay.meta.name, 'id=' + overlay.meta.id, 'order=' + overlay.meta.order, 'label=' + overlay.meta.label);

// Scenario tests.
const results = [];
function scenario(name, setup, steps) {
  const world = Object.assign(
    {
      sessionId: 's1',
      ownStatusRunning: false,
      sessionRunning: false,
      pending: false,
      subagents: [],
      subRunning: {},
      subSummary: {},
      subPending: {},
      runningCalls: 0,
      partial: '',
      openTurn: false,
      endReason: '',
      errorSeq: 0,
    },
    setup || {},
  );
  const harness = createHarness(overlay.component, world);
  harness.flush();
  try {
    steps(harness);
    results.push({ name, ok: true });
    console.log('PASS', name);
  } catch (e) {
    results.push({ name, ok: false });
    console.log('FAIL', name, '\n  ' + (e.stack || e));
  }
}

scenario('idle on mount', {}, (h) => {
  assert(h.state() === 'idle', 'expected idle, got ' + h.state());
  assert(h.label().includes('待机'), 'label ' + h.label());
});

scenario('session running + no output -> thinking', { sessionRunning: true, ownStatusRunning: true, openTurn: true }, (h) => {
  assert(h.state() === 'thinking', 'expected thinking, got ' + h.state());
});

scenario('session running via session snapshot fallback -> thinking', { sessionRunning: true, ownStatusRunning: undefined }, (h) => {
  assert(h.state() === 'thinking', 'expected thinking, got ' + h.state());
});

scenario('running tool call -> working', { sessionRunning: true, openTurn: true, runningCalls: 2, partial: 'r' }, (h) => {
  assert(h.state() === 'working', 'expected working, got ' + h.state());
});

scenario('reasoning-only partial -> thinking', { sessionRunning: true, openTurn: true, partial: 'rrr' }, (h) => {
  assert(h.state() === 'thinking', 'expected thinking, got ' + h.state());
});

scenario('text partial -> working', { sessionRunning: true, openTurn: true, partial: 'tt' }, (h) => {
  assert(h.state() === 'working', 'expected working, got ' + h.state());
});

scenario('newest reasoning after text -> thinking', { sessionRunning: true, openTurn: true, partial: 'tr' }, (h) => {
  assert(h.state() === 'thinking', 'expected thinking, got ' + h.state());
});

scenario('tool-call partial -> working', { sessionRunning: true, openTurn: true, partial: 'rc' }, (h) => {
  assert(h.state() === 'working', 'expected working, got ' + h.state());
});

scenario('pendingInteraction on own session -> notification', { pending: true }, (h) => {
  assert(h.state() === 'notification', 'expected notification, got ' + h.state());
});

scenario('running subagent -> conducting', { subagents: ['sub1'], subRunning: { sub1: true }, openTurn: true, sessionRunning: false }, (h) => {
  assert(h.state() === 'conducting', 'expected conducting, got ' + h.state());
});

scenario('subagent summary fallback -> conducting', { subagents: ['sub1'], subRunning: { sub1: undefined }, subSummary: { sub1: true } }, (h) => {
  assert(h.state() === 'conducting', 'expected conducting, got ' + h.state());
});

scenario('subagent pending -> notification over conducting', { subagents: ['sub1'], subRunning: { sub1: true }, subPending: { sub1: true } }, (h) => {
  assert(h.state() === 'notification', 'expected notification, got ' + h.state());
});

scenario('completed turn -> happy for 5.2s, then idle, then sleeping after 60s', { openTurn: true, sessionRunning: true, ownStatusRunning: true }, (h) => {
  assert(h.state() === 'thinking', 'pre-completion expected thinking, got ' + h.state());
  h.update({ openTurn: false, sessionRunning: false, ownStatusRunning: false, endReason: 'completed' });
  assert(h.state() === 'happy', 'expected happy, got ' + h.state());
  assert(h.label().includes('完成'), 'happy label ' + h.label());
  h.advance(5100);
  assert(h.state() === 'happy', 'happy should still hold at 5.1s, got ' + h.state());
  h.advance(200);
  assert(h.state() === 'idle', 'after hold expected idle, got ' + h.state());
  h.advance(30000);
  assert(h.state() === 'idle', 'still awake before 60s, got ' + h.state());
  h.advance(30300);
  assert(h.state() === 'sleeping', 'expected sleeping after 60s quiet, got ' + h.state());
  assert(h.label().includes('睡着'), 'sleep label ' + h.label());
  h.update({ pending: true });
  assert(h.state() === 'notification', 'pending should wake mascot -> notification, got ' + h.state());
});

scenario('turn error -> error for 4.8s, then idle', {}, (h) => {
  h.update({ openTurn: true, sessionRunning: true, ownStatusRunning: true });
  assert(h.state() === 'thinking', 'expected thinking, got ' + h.state());
  h.update({ openTurn: false, sessionRunning: false, ownStatusRunning: false, endReason: 'error' });
  assert(h.state() === 'error', 'expected error, got ' + h.state());
  assert(h.label().includes('错误'), 'error label ' + h.label());
  h.advance(4700);
  assert(h.state() === 'error', 'error should still hold at 4.7s, got ' + h.state());
  h.advance(200);
  assert(h.state() === 'idle', 'after error hold expected idle, got ' + h.state());
});

scenario('tool error during running -> error moment, then back to working', { openTurn: true, sessionRunning: true, ownStatusRunning: true, partial: 't', runningCalls: 1 }, (h) => {
  assert(h.state() === 'working', 'expected working before tool error, got ' + h.state());
  h.update({ errorSeq: 7 });
  assert(h.state() === 'error', 'expected error on new tool error, got ' + h.state());
  h.advance(4800 + 100);
  assert(h.state() === 'working', 'expected working after error hold, got ' + h.state());
});

scenario('error outranks notification; expired error reveals notification', { pending: true }, (h) => {
  assert(h.state() === 'notification', 'expected notification, got ' + h.state());
  h.update({ openTurn: true, sessionRunning: true, ownStatusRunning: true });
  h.update({ errorSeq: 3 });
  assert(h.state() === 'error', 'expected error over notification, got ' + h.state());
  h.advance(4800 + 100);
  assert(h.state() === 'notification', 'expected notification after error hold, got ' + h.state());
});

scenario('max-tokens does not count as happy completion', { openTurn: true, sessionRunning: true, ownStatusRunning: true }, (h) => {
  h.update({ openTurn: false, sessionRunning: false, ownStatusRunning: false, endReason: 'max-tokens' });
  assert(h.state() === 'idle', 'expected idle for max-tokens, got ' + h.state());
});

scenario('switching sessions clears an active moment', { openTurn: true, sessionRunning: true, ownStatusRunning: true }, (h) => {
  h.update({ openTurn: false, sessionRunning: false, ownStatusRunning: false, endReason: 'error' });
  assert(h.state() === 'error', 'expected error moment, got ' + h.state());
  h.update({ sessionId: 's2', endReason: 'completed' });
  assert(h.state() === 'idle', 'old error moment must clear on session switch, got ' + h.state());
});

scenario('historical completed turn on mount does not trigger happy', { endReason: 'completed', sessionRunning: false }, (h) => {
  assert(h.state() === 'idle', 'expected idle on historical completion, got ' + h.state());
  h.advance(6000);
  assert(h.state() === 'idle', 'expected idle after 6s, got ' + h.state());
});

const failed = results.filter((r) => !r.ok);
console.log(`\nMascot component scenarios: ${results.length - failed.length}/${results.length} passed`);
Date.now = realDateNow;
globalThis.setTimeout = realSetTimeout;
globalThis.clearTimeout = realClearTimeout;
if (failed.length) process.exitCode = 1;
