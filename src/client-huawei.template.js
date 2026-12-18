window.__ModuleLoader__.load({
  id: 'dsh-huawei-style',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

__MASCOT_ART__
__WEATHER_ART__

    const mascotRenderer = createHuaweiMascotRenderer();
    const huaweiWeather = createHuaweiComposerWeather(require);
    const MASCOT_LABELS = {
      idle: '华为战狼吉祥物：待机',
      thinking: '华为战狼吉祥物：思考中',
      working: '华为战狼吉祥物：工作中',
      conducting: '华为战狼吉祥物：指挥子代理中',
      notification: '华为战狼吉祥物：等待你的操作',
      error: '华为战狼吉祥物：遇到错误',
      happy: '华为战狼吉祥物：完成',
      sleeping: '华为战狼吉祥物：睡着了',
    };

    const CSS = `
/* dsh-huawei-style: Huawei-style red flower mark + HUAWEI wordmark */
.hw-mark:not(#dsh-huawei-style) {
  display: inline-block !important;
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 0 !important;
  position: static !important;
  transform: none !important;
  clip-path: none !important;
  filter: none !important;
  background-image: url("__MARK_DATA_URI__") !important;
  background-position: center center !important;
  background-repeat: no-repeat !important;
  background-size: contain !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-wordmark:not(#dsh-huawei-style) {
  display: inline-block !important;
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 0 !important;
  position: static !important;
  transform: none !important;
  clip-path: none !important;
  filter: none !important;
  background-color: currentColor !important;
  background-image: none !important;
  -webkit-mask-image: url("__WORDMARK_DATA_URI__") !important;
  mask-image: url("__WORDMARK_DATA_URI__") !important;
  -webkit-mask-repeat: no-repeat !important;
  mask-repeat: no-repeat !important;
  -webkit-mask-position: center center !important;
  mask-position: center center !important;
  -webkit-mask-size: contain !important;
  mask-size: contain !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-sidebar-mark:not(#dsh-huawei-style) {
  width: 24px !important;
  height: 24px !important;
  min-width: 24px !important;
}
.hw-sidebar-wordmark:not(#dsh-huawei-style) {
  width: 72px !important;
  height: 12.36px !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
}
.hw-hero-lockup:not(#dsh-huawei-style) {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 12px 10px !important;
  max-width: 100% !important;
  height: auto !important;
  line-height: 1 !important;
  user-select: none !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.hw-hero-brand:not(#dsh-huawei-style) {
  display: inline-flex !important;
  flex: none !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 12px !important;
  height: 68px !important;
  line-height: 1 !important;
}
.hw-hero-title-group:not(#dsh-huawei-style) {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: center !important;
  align-items: center !important;
  column-gap: 7px !important;
  row-gap: 4px !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
.hw-hero-slogan:not(#dsh-huawei-style) {
  display: inline-block !important;
  margin: 0 !important;
  padding: 0 !important;
  font-family: inherit !important;
  font-size: 26px !important;
  line-height: 32px !important;
  font-weight: 500 !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
  white-space: nowrap !important;
}
.hw-hero-badge:not(#dsh-huawei-style) {
  display: inline-block !important;
  align-self: flex-start !important;
  margin: 2px 0 0 0 !important;
  padding: 1px 7px 0 !important;
  border: 0.5px solid var(--dsw-alias-interactive-bg-hover, transparent) !important;
  border-radius: 999px !important;
  background: var(--dsw-alias-state-business-tertiary, transparent) !important;
  color: var(--dsw-alias-label-primary-bluish, currentColor) !important;
  font-family: var(--ds-font-family-code, ui-monospace, monospace) !important;
  font-size: 12px !important;
  line-height: 18px !important;
  font-weight: 500 !important;
  white-space: nowrap !important;
  text-transform: none !important;
  letter-spacing: normal !important;
}
.hw-hero-mark:not(#dsh-huawei-style) {
  width: 68px !important;
  height: 68px !important;
  min-width: 68px !important;
}
.hw-hero-wordmark:not(#dsh-huawei-style) {
  width: 146px !important;
  height: 25.06px !important;
  color: var(--dsw-alias-label-primary, currentColor) !important;
}
/* The slot outlet wraps our components in a display:contents [data-slot] anchor.
   Let its direct host wrapper (the hero fish hitbox) shrink inside the headline row so
   the lockup's brand/title groups can wrap on narrow panes. Do not restyle other host nodes. */
html body *:has(> [data-slot="conversation.hero.brand.mark"]):not(#dsh-huawei-style) {
  flex: 0 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
}
/* Clear decorative pseudo-elements on the stable slot anchors and their host wrappers, so
   another skin's ::before/::after art cannot overlap ours. Do not override host layout
   states such as the collapsed-rail hover (the host relies on them for its own mark). */
html body :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])::before,
html body :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])::after,
html body *:has(> :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::before,
html body *:has(> :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::after,
html body *:has(> * > :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::before,
html body *:has(> * > :is([data-slot="sidebar.brand.mark"], [data-slot="sidebar.brand.name"], [data-slot="conversation.hero.brand.mark"])):not(#dsh-huawei-style)::after {
  content: none !important;
  display: none !important;
}
/* The hero slot replaces the entire brand line (its slogan and badge are rendered inside
   .hw-hero-lockup), so hide the host's sibling title/preview-badge nodes. The renderer's
   stable [data-slot] anchor lets this work even across display:contents wrappers. */
html body *:has(> * > [data-slot="conversation.hero.brand.mark"]):not(#dsh-huawei-style) > :not(:has([data-slot="conversation.hero.brand.mark"])) {
  display: none !important;
}
@media (max-width: 440px) {
  .hw-hero-lockup:not(#dsh-huawei-style) {
    gap: 8px !important;
  }
  .hw-hero-brand:not(#dsh-huawei-style) {
    height: 52px !important;
    gap: 8px !important;
  }
  .hw-hero-mark:not(#dsh-huawei-style) {
    width: 52px !important;
    height: 52px !important;
    min-width: 52px !important;
  }
  .hw-hero-wordmark:not(#dsh-huawei-style) {
    width: 112px !important;
    height: 19.23px !important;
  }
  .hw-hero-title-group:not(#dsh-huawei-style) {
    column-gap: 5px !important;
  }
  .hw-hero-slogan:not(#dsh-huawei-style) {
    font-size: 20px !important;
    line-height: 28px !important;
    white-space: normal !important;
    text-align: center !important;
  }
}
/* Cartoon Wolf Warrior mascot standing on the composer card's top edge. The
   slot anchor is a zero-height, absolute overlay at the card's top-left, so
   anchor the mascot to its bottom-right and let it rise above the card. */
.hw-mascot-root:not(#dsh-huawei-style) {
  position: absolute !important;
  right: 132px !important;
  bottom: 0 !important;
  transform: translateY(5px) !important;
  width: 104px !important;
  height: 104px !important;
  z-index: 2 !important;
  margin: 0 !important;
  padding: 0 !important;
  pointer-events: none !important;
  user-select: none !important;
  line-height: 0 !important;
  visibility: visible !important;
  opacity: 1 !important;
  background: transparent !important;
  box-shadow: none !important;
  border: 0 !important;
  overflow: visible !important;
}
.hw-mascot-canvas:not(#dsh-huawei-style) {
  display: block !important;
  width: 104px !important;
  height: 104px !important;
  max-width: none !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  image-rendering: auto !important;
  filter: drop-shadow(0 3px 4px rgba(42, 20, 12, 0.22)) !important;
  pointer-events: none !important;
}
@media (max-width: 640px) {
  .hw-mascot-root:not(#dsh-huawei-style) {
    right: 114px !important;
    width: 72px !important;
    height: 72px !important;
  }
  .hw-mascot-canvas:not(#dsh-huawei-style) {
    width: 72px !important;
    height: 72px !important;
  }
}
`;

    function HuaweiSidebarMark() {
      return h('span', {
        className: 'hw-mark hw-sidebar-mark',
        role: 'img',
        'aria-label': 'HUAWEI',
      });
    }

    function HuaweiSidebarName() {
      return h('span', {
        className: 'hw-wordmark hw-sidebar-wordmark',
        'aria-hidden': 'true',
      });
    }

    function HuaweiHeroBrand() {
      return h(
        'span',
        { className: 'hw-hero-lockup' },
        h(
          'span',
          { className: 'hw-hero-brand', role: 'img', 'aria-label': 'HUAWEI' },
          h('span', { className: 'hw-mark hw-hero-mark', 'aria-hidden': 'true' }),
          h('span', { className: 'hw-wordmark hw-hero-wordmark', 'aria-hidden': 'true' }),
        ),
        h(
          'span',
          { className: 'hw-hero-title-group' },
          h('span', { className: 'hw-hero-slogan' }, '构建万物互联的智能世界'),
          h('span', { className: 'hw-hero-badge' }, '遥遥领先'),
        ),
      );
    }

    function HuaweiMascot(props) {
      const { useSessionStatus, useSessions, useSession, useChat, sessionId } = props;

      // One compact string selector keeps snapshot subscriptions cheap while the
      // stream updates: unrelated session-list fields do not re-render the mascot.
      const subagentEncoded = useSessions((snapshot) => {
        if (!snapshot || !snapshot.projectionsBySession) return '';
        const projection = snapshot.projectionsBySession[sessionId];
        const catalog = projection && projection.values && projection.values.subagentCatalog;
        if (!catalog || !catalog.length) return '';
        const entries = [];
        for (let i = 0; i < catalog.length; i++) {
          const entry = catalog[i];
          if (!entry || entry.id === undefined || entry.id === null) continue;
          const summary = snapshot.byId && snapshot.byId[entry.id];
          entries.push(String(entry.id) + '=' + (summary && summary.running === true ? '1' : '0'));
        }
        return entries.join('\u0001');
      });

      const statusCode = useSessionStatus((status) => {
        if (!status) return '0:0:0';
        let pending = false;
        let ownRunning = false;
        let subRunning = 0;
        const own = status.get(sessionId);
        if (own) {
          if (own.pendingInteraction) pending = true;
          if (own.running === true) ownRunning = true;
        }
        if (subagentEncoded) {
          const entries = subagentEncoded.split('\u0001');
          for (let i = 0; i < entries.length; i++) {
            const item = entries[i];
            const eq = item.lastIndexOf('=');
            const id = eq >= 0 ? item.slice(0, eq) : item;
            const fallbackRunning = eq >= 0 && item.charAt(eq + 1) === '1';
            const st = status.get(id);
            if (st) {
              if (st.pendingInteraction) pending = true;
              const isRunning = st.running === undefined ? fallbackRunning : st.running === true;
              if (isRunning) subRunning += 1;
            } else if (fallbackRunning) {
              subRunning += 1;
            }
          }
        }
        return (pending ? '1' : '0') + ':' + (ownRunning ? '1' : '0') + ':' + subRunning;
      });
      const statusParts = statusCode.split(':');
      const pending = statusParts[0] === '1';
      const statusOwnRunning = statusParts[1] === '1';
      const subagentsRunning = parseInt(statusParts[2], 10) || 0;

      const sessionRunning = useSession((session) => (session ? session.running === true : false));
      const running = statusOwnRunning || sessionRunning;

      const openTurn = useChat((chat) => {
        if (!chat || !chat.timeline) return -1;
        const order = chat.timeline.turnOrder;
        const turns = chat.timeline.turns;
        if (!order || !turns) return -1;
        for (let i = order.length - 1; i >= 0; i--) {
          const loc = turns.get(order[i]);
          if (loc && loc.status === 'open') return typeof loc.turn === 'number' ? loc.turn : order[i];
        }
        return -1;
      });

      const runningCallsCount = useChat((chat) => {
        const calls = chat && chat.legacy && chat.legacy.runningCalls;
        return calls ? calls.length : 0;
      });

      const partialKind = useChat((chat) => {
        const partial = chat && chat.legacy && chat.legacy.partial;
        const blocks = partial && partial.blocks;
        if (!blocks || !blocks.length) return '';
        let out = '';
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          const kind = block && block.kind;
          if (kind === 'text') out += 't';
          else if (kind === 'reasoning') out += 'r';
          else if (kind === 'tool-call') out += 'c';
          else if (kind === 'image') out += 'i';
          else out += 'o';
        }
        return out;
      });

      const lastEndedKey = useChat((chat) => {
        if (!chat || !chat.timeline) return '';
        const order = chat.timeline.turnOrder;
        const turns = chat.timeline.turns;
        if (!order || !turns) return '';
        for (let i = order.length - 1; i >= 0; i--) {
          const loc = turns.get(order[i]);
          if (!loc) continue;
          const end = loc.end;
          const reason = end && end.data && end.data.reason && end.data.reason.kind;
          if (reason) return String(loc.turn) + ':' + String(reason);
        }
        return '';
      });

      const lastErrorSeq = useChat((chat) => {
        const nodes = chat && chat.legacy && chat.legacy.nodes;
        if (!nodes || !nodes.length) return 0;
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node) continue;
          if (node.kind === 'turn-error') return Number(node.seq) || 0;
          if (
            node.kind === 'tool-result' &&
            node.isError === true &&
            !(node.error && node.error.name === 'AbortError')
          ) {
            return Number(node.seq) || 0;
          }
        }
        return 0;
      });

      const [moment, setMoment] = useState({ kind: null, until: 0, nonce: 0 });
      const triggerMoment = useCallback((kind) => {
        const hold = kind === 'error' ? 4800 : 5200;
        setMoment((prev) => ({ kind, until: Date.now() + hold, nonce: prev.nonce + 1 }));
      }, []);

      const seenRef = useRef({ sessionId: null, endKey: '', errSeq: 0 });
      useEffect(() => {
        const seen = seenRef.current;
        if (seen.sessionId !== sessionId) {
          seen.sessionId = sessionId;
          seen.endKey = lastEndedKey;
          seen.errSeq = lastErrorSeq;
          setMoment((prev) => (prev.kind ? { kind: null, until: 0, nonce: prev.nonce } : prev));
          return;
        }
        if (lastEndedKey !== seen.endKey) {
          seen.endKey = lastEndedKey;
          const idx = lastEndedKey.lastIndexOf(':');
          const reason = idx >= 0 ? lastEndedKey.slice(idx + 1) : '';
          if (reason === 'completed') triggerMoment('happy');
          else if (reason === 'error' || reason === 'blocked') triggerMoment('error');
        }
        if (lastErrorSeq > seen.errSeq) {
          seen.errSeq = lastErrorSeq;
          triggerMoment('error');
        } else if (lastErrorSeq < seen.errSeq) {
          seen.errSeq = lastErrorSeq;
        }
      }, [sessionId, lastEndedKey, lastErrorSeq, triggerMoment]);

      useEffect(() => {
        if (!moment.kind) return undefined;
        const wait = moment.until - Date.now();
        if (wait <= 0) {
          setMoment((prev) => (prev.nonce === moment.nonce ? { kind: null, until: 0, nonce: prev.nonce } : prev));
          return undefined;
        }
        const timer = setTimeout(() => {
          setMoment((prev) => (prev.nonce === moment.nonce ? { kind: null, until: 0, nonce: prev.nonce } : prev));
        }, wait + 40);
        return () => clearTimeout(timer);
      }, [moment]);
      const activeMoment = moment.kind && moment.until > Date.now() ? moment.kind : null;

      let derived = 'idle';
      if (activeMoment === 'error') derived = 'error';
      else if (pending) derived = 'notification';
      else if (activeMoment === 'happy') derived = 'happy';
      else if (subagentsRunning > 0) derived = 'conducting';
      else if (running || openTurn >= 0) {
        if (runningCallsCount > 0) derived = 'working';
        else if (partialKind) derived = partialKind.charAt(partialKind.length - 1) === 'r' ? 'thinking' : 'working';
        else derived = 'thinking';
      }

      const quietRef = useRef(Date.now());
      const wasActiveRef = useRef(false);
      const lastSessionRef = useRef(sessionId);
      const [sleepy, setSleepy] = useState(false);
      useEffect(() => {
        if (lastSessionRef.current === sessionId) return;
        lastSessionRef.current = sessionId;
        quietRef.current = Date.now();
        wasActiveRef.current = false;
        setSleepy(false);
      }, [sessionId]);
      useEffect(() => {
        if (derived !== 'idle') {
          wasActiveRef.current = true;
          quietRef.current = Date.now();
          if (sleepy) setSleepy(false);
          return undefined;
        }
        if (wasActiveRef.current) {
          wasActiveRef.current = false;
          quietRef.current = Date.now();
        }
        if (sleepy) return undefined;
        const remaining = 60000 - (Date.now() - quietRef.current);
        if (remaining <= 0) {
          setSleepy(true);
          return undefined;
        }
        const timer = setTimeout(() => setSleepy(true), remaining + 30);
        return () => clearTimeout(timer);
      }, [derived, sessionId, sleepy]);

      const displayState = derived === 'idle' && sleepy ? 'sleeping' : derived;
      const canvasRef = useRef(null);

      useEffect(() => {
        huaweiWeather.setSessionState(displayState);
      }, [displayState]);

      useEffect(
        () => () => {
          huaweiWeather.clearSessionState();
        },
        [],
      );

      // Always animate the mascot: the user explicitly requested animated
      // states, even when Windows/Chromium reports reduced motion.
      const reducedMotion = false;

      useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const startedAt = performance.now();
        const baseTime = 1.15;
        mascotRenderer.draw(canvas, displayState, baseTime, { reducedMotion });
        if (reducedMotion) return undefined;
        let raf = 0;
        let lastPaint = 0;
        let stopped = false;
        const frame = (now) => {
          if (stopped) return;
          if (!document.hidden && now - lastPaint >= 50) {
            lastPaint = now;
            const t = baseTime + (now - startedAt) / 1000;
            mascotRenderer.draw(canvas, displayState, t, { reducedMotion: false });
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => {
          stopped = true;
          cancelAnimationFrame(raf);
        };
      }, [displayState, reducedMotion]);

      return h(
        'span',
        { className: 'hw-mascot-root', 'data-state': displayState },
        h('canvas', {
          ref: canvasRef,
          className: 'hw-mascot-canvas',
          width: mascotRenderer.W,
          height: mascotRenderer.H,
          role: 'img',
          'aria-label': MASCOT_LABELS[displayState] || MASCOT_LABELS.idle,
          lang: 'zh-CN',
        }),
      );
    }

    const plugin = {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const previous = document.getElementById('dsh-huawei-style');
          if (previous) previous.remove();
          const style = document.createElement('style');
          style.id = 'dsh-huawei-style';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => {
            style.remove();
          };
        }, 'dsh-huawei-style: brand stylesheet');

        const register = (name, component) =>
          ctx.slots.inject(name, () =>
            ctx.slots.register({ name, priority: -1000 }, component),
          );

        register('sidebar.brand.mark', HuaweiSidebarMark);
        register('sidebar.brand.name', HuaweiSidebarName);
        register('conversation.hero.brand.mark', HuaweiHeroBrand);
        ctx.slots.inject('conversation.input.overlay', () =>
          ctx.slots.register(
            { name: 'conversation.input.overlay', id: 'huawei-pixel-mascot', order: -10, label: '华为战狼吉祥物' },
            HuaweiMascot,
          ),
        );
        huaweiWeather.applyWeather(ctx);
      },
    };
    /* Cordis validates an apply() return as a disposable effect; keep the
     * runtime API on the plugin object for tests instead of returning it. */
    Object.defineProperty(plugin, 'weather', { value: huaweiWeather });
    return plugin;
  },
});
