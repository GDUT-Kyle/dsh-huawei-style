import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_NAME = 'dsh-huawei-style';
const ROUTE_PREFIX = '/dsh-huawei-style/assets';
const ASSET_PATH_PREFIX = `${ROUTE_PREFIX}/`;
const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = join(PLUGIN_ROOT, 'assets');
const SOURCE_ICON = join(ASSETS_DIR, 'huawei-mark.png');
const SOURCE_TRAY = join(ASSETS_DIR, 'huawei.ico');
const PUBLIC_ASSETS = new Set([
  'huawei-mark.png',
  'huawei-mark.webp',
  'huawei-wordmark.png',
  'huawei-lockup.png',
  'huawei.ico',
]);
const MIME_BY_EXTENSION = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function harnessPath(ctx, ...segments) {
  try {
    const resolvePath = ctx.get('dshHomePath');
    if (typeof resolvePath === 'function') return resolvePath(...segments);
  } catch {
    // Fall back to the documented DSH_HOME/home location.
  }
  return join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), ...segments);
}

function hashFile(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function writeAtomic(path, data) {
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, data);
  renameSync(temporary, path);
}

function reportInfo(ctx, message) {
  try {
    ctx.logger?.info?.(`${PLUGIN_NAME}: ${message}`);
  } catch {
    // Logging must never break activation.
  }
}

function reportWarn(ctx, message, error) {
  try {
    const detail = error === undefined ? '' : `: ${error?.message ?? String(error)}`;
    ctx.logger?.warn?.(`${PLUGIN_NAME}: ${message}${detail}`);
  } catch {
    // Logging must never break activation.
  }
}

function locateResourcesDirectory() {
  const candidates = [];
  if (process.env.DSH_DESKTOP_RESOURCES_DIR) candidates.push(process.env.DSH_DESKTOP_RESOURCES_DIR);
  if (typeof process.resourcesPath === 'string' && process.resourcesPath !== '') {
    candidates.push(process.resourcesPath);
  }
  candidates.push(join(dirname(process.execPath), 'resources'));
  for (const candidate of candidates) {
    if (existsSync(join(candidate, 'app.asar'))) return candidate;
  }
  return null;
}

function readBackupState(statePath) {
  try {
    if (!existsSync(statePath)) return { version: 1, files: {} };
    const parsed = JSON.parse(readFileSync(statePath, 'utf8'));
    if (parsed && typeof parsed === 'object') {
      parsed.version = 1;
      if (!parsed.files || typeof parsed.files !== 'object') parsed.files = {};
      return parsed;
    }
  } catch {
    // A damaged state file must not prevent re-creating a backup from the current files.
  }
  return { version: 1, files: {} };
}

/**
 * Replace the desktop app/tray icon files, keeping a restorable copy of the originals.
 * The Desktop shell reads these files at startup, so this part becomes visible on the next launch.
 */
function installResourceIcons(ctx) {
  const resourcesDir = locateResourcesDirectory();
  if (!resourcesDir) return { installed: false, reason: 'desktop resources directory not found' };

  const backupDir = harnessPath(ctx, PLUGIN_NAME, 'backup');
  mkdirSync(backupDir, { recursive: true });
  const statePath = join(backupDir, 'state.json');
  const state = readBackupState(statePath);
  state.resourcesDir = resourcesDir;

  const pairs = [
    ['icon.png', SOURCE_ICON],
    ['tray.ico', SOURCE_TRAY],
  ];

  for (const [name, ourFile] of pairs) {
    const target = join(resourcesDir, name);
    const backup = join(backupDir, `${name}.orig`);
    const ourHash = hashFile(ourFile);
    const currentHash = existsSync(target) ? hashFile(target) : null;
    let meta = state.files[name];

    if (!meta) {
      if (currentHash !== null && currentHash !== ourHash) {
        if (!existsSync(backup)) copyFileSync(target, backup);
        meta = {
          hadOriginal: true,
          originalSha256: hashFile(backup),
          installedSha256: ourHash,
        };
      } else {
        meta = { hadOriginal: false, installedSha256: ourHash };
      }
      state.files[name] = meta;
    } else {
      if (
        currentHash !== null &&
        currentHash !== meta.installedSha256 &&
        currentHash !== meta.originalSha256
      ) {
        // The app was updated or the resource was replaced while the plugin was inactive.
        // Keep that newer file as the restore target instead of restoring an older backup.
        copyFileSync(target, backup);
        meta.hadOriginal = true;
        meta.originalSha256 = currentHash;
      }
      meta.installedSha256 = ourHash;
    }

    writeAtomic(statePath, `${JSON.stringify(state, null, 2)}\n`);
    if (currentHash !== ourHash) copyFileSync(ourFile, target);
  }

  reportInfo(ctx, `app/tray icon resources replaced (backup: ${backupDir})`);
  return { installed: true, resourcesDir, backupDir };
}

/** Restore what we replaced, but never overwrite a file that was changed by someone else meanwhile. */
function restoreResourceIcons(ctx) {
  const resourcesDir = locateResourcesDirectory();
  if (!resourcesDir) return;

  const backupDir = harnessPath(ctx, PLUGIN_NAME, 'backup');
  const statePath = join(backupDir, 'state.json');
  if (!existsSync(statePath)) return;
  const state = readBackupState(statePath);

  for (const [name] of [
    ['icon.png'],
    ['tray.ico'],
  ]) {
    const meta = state.files[name];
    if (!meta) continue;
    const target = join(resourcesDir, name);
    const backup = join(backupDir, `${name}.orig`);
    const currentHash = existsSync(target) ? hashFile(target) : null;

    if (meta.hadOriginal && existsSync(backup)) {
      if (currentHash === null || currentHash === meta.installedSha256) copyFileSync(backup, target);
    } else if (!meta.hadOriginal) {
      if (currentHash === meta.installedSha256) unlinkSync(target);
    }
  }
  reportInfo(ctx, 'app/tray icon resources restored');
}

function loadUser32(ctx) {
  const resourcesDir = locateResourcesDirectory();
  const anchors = [];
  if (resourcesDir) {
    anchors.push(join(resourcesDir, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh-desktop-host', 'package.json'));
    anchors.push(join(resourcesDir, 'app.asar.unpacked', 'dsh', 'node_modules', '@deepseek-ai', 'dsh-desktop-host', 'package.json'));
  }
  anchors.push(import.meta.url);

  let koffi;
  for (const anchor of anchors) {
    try {
      koffi = createRequire(anchor)('koffi');
      if (koffi) break;
    } catch {
      // Try the next resolution anchor.
    }
  }
  if (!koffi) throw new Error('koffi is not resolvable from this DSH installation');

  const user32 = koffi.load('user32.dll');
  return {
    koffi,
    FindWindowExW: user32.func(
      'uintptr_t __stdcall FindWindowExW(uintptr_t hWndParent, uintptr_t hWndChildAfter, str16 lpszClass, str16 lpszWindow)',
    ),
    GetWindowThreadProcessId: user32.func(
      'uint32_t __stdcall GetWindowThreadProcessId(uintptr_t hWnd, _Out_ uint32_t *lpdwProcessId)',
    ),
    IsWindow: user32.func('bool __stdcall IsWindow(uintptr_t hWnd)'),
    IsWindowVisible: user32.func('bool __stdcall IsWindowVisible(uintptr_t hWnd)'),
    LoadImageW: user32.func(
      'uintptr_t __stdcall LoadImageW(uintptr_t hInst, str16 name, uint32_t type, int32_t cx, int32_t cy, uint32_t fuLoad)',
    ),
    SendMessageW: user32.func(
      'intptr_t __stdcall SendMessageW(uintptr_t hWnd, uint32_t Msg, uintptr_t wParam, intptr_t lParam)',
    ),
    DestroyIcon: user32.func('bool __stdcall DestroyIcon(uintptr_t hIcon)'),
    GetSystemMetrics: user32.func('int32_t __stdcall GetSystemMetrics(int32_t nIndex)'),
  };
}

/**
 * Set the live taskbar / window icon on the Electron main process windows with WM_SETICON.
 * The host process is a child of the Electron main process, so process.ppid identifies those windows.
 */
function startWindowsIconWorker(ctx) {
  if (process.platform !== 'win32') return () => {};
  const icoPath = join(ASSETS_DIR, 'huawei.ico');
  if (!existsSync(icoPath)) {
    reportWarn(ctx, 'assets/huawei.ico is missing; taskbar icon unchanged');
    return () => {};
  }

  let api;
  try {
    api = loadUser32(ctx);
  } catch (error) {
    reportWarn(ctx, 'Win32 user32 setup failed; taskbar icon unchanged', error);
    return () => {};
  }

  const WM_GETICON = 0x007f;
  const WM_SETICON = 0x0080;
  const ICON_SMALL = 0;
  const ICON_BIG = 1;
  const ICON_SMALL2 = 2;
  const IMAGE_ICON = 1;
  const LR_LOADFROMFILE = 0x0010;

  const smallW = api.GetSystemMetrics(49) || 16;
  const smallH = api.GetSystemMetrics(50) || 16;
  const smallIcon = Number(api.LoadImageW(0, icoPath, IMAGE_ICON, smallW, smallH, LR_LOADFROMFILE)) || 0;
  // The ICO carries a 256px frame; using it for ICON_BIG keeps the taskbar sharp at every DPI.
  // Windows scales this single handle down as needed.
  const bigIcon = Number(api.LoadImageW(0, icoPath, IMAGE_ICON, 256, 256, LR_LOADFROMFILE)) || 0;
  if (!smallIcon || !bigIcon) {
    if (smallIcon) api.DestroyIcon(smallIcon);
    if (bigIcon) api.DestroyIcon(bigIcon);
    reportWarn(ctx, `LoadImageW failed for ${icoPath}`);
    return () => {};
  }

  const mainPid = process.ppid;
  const applied = new Map();

  function findTargetWindows() {
    const windows = [];
    let previous = 0;
    for (let index = 0; index < 512; index += 1) {
      const hwnd = Number(api.FindWindowExW(0, previous, 'Chrome_WidgetWin_1', null));
      if (!hwnd) break;
      previous = hwnd;
      const pid = [0];
      try {
        api.GetWindowThreadProcessId(hwnd, pid);
      } catch {
        continue;
      }
      if (pid[0] === mainPid && api.IsWindowVisible(hwnd)) windows.push(hwnd);
    }
    return windows;
  }

  function applyToWindow(hwnd) {
    const originalSmall = Number(api.SendMessageW(hwnd, WM_GETICON, ICON_SMALL, 0));
    const originalBig = Number(api.SendMessageW(hwnd, WM_GETICON, ICON_BIG, 0));
    const originalSmall2 = Number(api.SendMessageW(hwnd, WM_GETICON, ICON_SMALL2, 0));
    // Order matters: writing ICON_SMALL2 resets ICON_BIG on Chromium windows, so write ICON_BIG last.
    api.SendMessageW(hwnd, WM_SETICON, ICON_SMALL, smallIcon);
    api.SendMessageW(hwnd, WM_SETICON, ICON_SMALL2, smallIcon);
    api.SendMessageW(hwnd, WM_SETICON, ICON_BIG, bigIcon);
    applied.set(hwnd, { originalSmall, originalBig, originalSmall2 });
  }

  let refreshWarned = false;
  function refresh() {
    try {
      for (const hwnd of applied.keys()) {
        if (!api.IsWindow(hwnd)) applied.delete(hwnd);
      }
      for (const hwnd of findTargetWindows()) {
        if (!applied.has(hwnd)) applyToWindow(hwnd);
      }
    } catch (error) {
      if (!refreshWarned) {
        refreshWarned = true;
        reportWarn(ctx, 'taskbar icon refresh failed', error);
      }
    }
  }

  refresh();
  const timer = setInterval(refresh, 2000);
  timer.unref?.();

  let disposed = false;
  reportInfo(ctx, `taskbar icon worker watching pid ${mainPid} (${applied.size} window(s))`);
  return () => {
    if (disposed) return;
    disposed = true;
    clearInterval(timer);
    try {
      for (const [hwnd, original] of applied) {
        if (!api.IsWindow(hwnd)) continue;
        api.SendMessageW(hwnd, WM_SETICON, ICON_SMALL, original.originalSmall);
        api.SendMessageW(hwnd, WM_SETICON, ICON_SMALL2, original.originalSmall2);
        api.SendMessageW(hwnd, WM_SETICON, ICON_BIG, original.originalBig);
      }
    } catch (error) {
      reportWarn(ctx, 'restoring taskbar icon failed', error);
    }
    applied.clear();
    try {
      api.DestroyIcon(smallIcon);
      api.DestroyIcon(bigIcon);
    } catch {
      // The host process is exiting or the icon handles are already gone.
    }
  };
}

function registerAssetRoutes(ctx) {
  try {
    ctx.inject(['webServer'], (scope) => {
      scope.effect(() => {
        const server = scope.webServer;
        if (!server || typeof server.register !== 'function') return () => {};

        const dispose = server.register({
          kind: 'prefix',
          path: ROUTE_PREFIX,
          auth: 'anonymous',
          handler: (req, res) => {
            const method = (req.method ?? 'GET').toUpperCase();
            if (method !== 'GET' && method !== 'HEAD') {
              res.writeHead(405, { allow: 'GET, HEAD' });
              res.end();
              return;
            }

            let pathname;
            try {
              pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname);
            } catch {
              res.writeHead(400);
              res.end();
              return;
            }

            if (!pathname.startsWith(ASSET_PATH_PREFIX)) {
              res.writeHead(404);
              res.end();
              return;
            }
            const name = pathname.slice(ASSET_PATH_PREFIX.length);
            if (!PUBLIC_ASSETS.has(name)) {
              res.writeHead(404);
              res.end();
              return;
            }

            try {
              const body = readFileSync(join(ASSETS_DIR, name));
              res.writeHead(200, {
                'content-type': MIME_BY_EXTENSION[extname(name)] ?? 'application/octet-stream',
                'content-length': String(body.byteLength),
                'cache-control': 'public, max-age=3600',
              });
              res.end(method === 'HEAD' ? undefined : body);
            } catch {
              res.writeHead(404);
              res.end();
            }
          },
        });
        return () => {
          try {
            dispose?.();
          } catch {
            // The server is already shutting down.
          }
        };
      }, 'dsh-huawei-style: asset routes');
    });
  } catch (error) {
    reportWarn(ctx, 'asset route registration failed', error);
  }
}

export function apply(ctx) {
  registerAssetRoutes(ctx);

  ctx.effect(() => {
    try {
      installResourceIcons(ctx);
    } catch (error) {
      reportWarn(ctx, 'app/tray icon replacement failed', error);
    }
    return () => {
      try {
        restoreResourceIcons(ctx);
      } catch (error) {
        reportWarn(ctx, 'app/tray icon restore failed', error);
      }
    };
  }, 'dsh-huawei-style: app and tray icons');

  ctx.effect(() => {
    let cleanup = () => {};
    try {
      cleanup = startWindowsIconWorker(ctx);
    } catch (error) {
      reportWarn(ctx, 'taskbar icon worker failed', error);
    }
    return () => {
      try {
        cleanup();
      } catch (error) {
        reportWarn(ctx, 'taskbar icon cleanup failed', error);
      }
    };
  }, 'dsh-huawei-style: taskbar icon');
}
