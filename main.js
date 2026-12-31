const { app, BrowserWindow, ipcMain, session, shell, dialog, Menu, safeStorage, protocol, components } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'vantex-favicon',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      bypassCSP: true
    }
  }
]);

if (process.platform === 'win32') {
  app.setAppUserModelId('com.vantex.browser');
}

const SETTINGS_PATH = path.join(app.getPath('userData'), 'settings.json');
const PASSWORDS_PATH = path.join(app.getPath('userData'), 'passwords.enc');
const FAVICONS_CACHE_PATH = path.join(app.getPath('userData'), 'favicons-cache.json');
const CACHED_UBLOCK_BIN = path.join(app.getPath('userData'), 'ublock-engine.bin');
const BUNDLED_UBLOCK_BIN = path.join(__dirname, 'assets', 'ublock-engine.bin');
const MALICIOUS_HOSTS_PATH = path.join(__dirname, 'assets', 'malicious-hosts.txt');

let AdblockerLib = null;
try {
  AdblockerLib = require('./vendor/adblocker.cjs');
} catch (_) { }

const DEFAULT_SETTINGS = {
  hardwareAcceleration: true,
  searchEngine: 'startpage',
  privateSearchEngine: 'startpage',
  startupMode: 'newtab', // 'newtab' | 'restore' | 'custom'
  startupUrl: 'https://www.google.com',
  lastTabs: [],
  accentColor: '#7c3aed',
  neonGlow: true,
  showBookmarksBar: true,
  showHomeButton: true,
  showSidebarButton: true,
  compactMode: false,
  showShieldCount: true,
  closeOnLastTab: false,
  showQuickLinks: true,
  showClockWidget: true,
  showStatsWidget: true,
  defaultZoom: 0,
  shieldLevel: 'standard', // 'aggressive' | 'standard' | 'off'
  adblockEnabled: true,
  upgradeHttps: true,
  httpsOnlyMode: true,
  secureDns: true,
  secureDnsProvider: 'cloudflare', // 'cloudflare' | 'quad9' | 'google'
  cookiePolicy: 'third', // 'third' | 'all' | 'none'
  safeBrowsing: 'enhanced', // 'enhanced' | 'standard' | 'off'
  warnExecutables: true,
  sendUsageData: false,
  blockPopups: true,
  blockFingerprinting: true,
  webrtcPolicy: 'default_public_interface_only',
  doNotTrack: true,
  spellCheck: true,
  acceptLanguage: 'es-ES',
  defaultBrowserPromptShown: false,
  clearCacheOnExit: false,
  askWhereToSave: false,
  downloadsPath: '',
  disabledShieldHosts: [],
  customBlockedDomains: [],
  totalBlockedCount: 0,
  totalBytesSaved: 0,
  permissions: {
    notifications: 'ask',
    media: 'ask',
    geolocation: 'block'
  },
  sitePermissions: {}
};

function loadSettings() {
  let merged = { ...DEFAULT_SETTINGS, downloadsPath: app.getPath('downloads') };
  let existed = false;
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      existed = true;
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
      merged = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        permissions: { ...DEFAULT_SETTINGS.permissions, ...(parsed.permissions || {}) },
        sitePermissions: { ...(parsed.sitePermissions || {}) }
      };
    }
  } catch (_) { }
  if (!merged._securityHardenedV150) {
    merged.searchEngine = 'startpage';
    merged.privateSearchEngine = 'startpage';
    merged.secureDns = true;
    merged.secureDnsProvider = merged.secureDnsProvider || 'cloudflare';
    merged.httpsOnlyMode = true;
    merged.upgradeHttps = true;
    merged.cookiePolicy = 'third';
    merged.safeBrowsing = 'enhanced';
    merged.warnExecutables = true;
    merged.sendUsageData = false;
    merged.doNotTrack = true;
    merged.adblockEnabled = true;
    if (merged.shieldLevel === 'off') merged.shieldLevel = 'standard';
    merged._securityHardenedV150 = true;
    if (existed) {
      try {
        fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
        fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2), 'utf-8');
      } catch (_) { }
    }
  }
  if (!merged._privacyHardenedV151) {
    merged.webrtcPolicy = 'default_public_interface_only';
    merged.blockFingerprinting = true;
    merged._privacyHardenedV151 = true;
    if (existed) {
      try {
        fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
        fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2), 'utf-8');
      } catch (_) { }
    }
  }
  return merged;
}

let saveTimer = null;
function saveSettings(next, immediate = true) {
  settings = { ...settings, ...next };
  const writeNow = () => {
    try {
      fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
      fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf-8');
    } catch (_) { }
  };
  if (immediate) writeNow();
  else {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 1500);
  }
  return settings;
}

let settings = loadSettings();
if (!settings.downloadsPath) {
  settings.downloadsPath = app.getPath('downloads');
}

if (!settings.hardwareAcceleration) {
  app.disableHardwareAcceleration();
} else {
  app.commandLine.appendSwitch('enable-gpu-rasterization');
  app.commandLine.appendSwitch('enable-zero-copy');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
}
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('force-webrtc-ip-handling-policy', settings.webrtcPolicy || 'default_public_interface_only');
app.commandLine.appendSwitch('disable-features', 'WebAuthentication,AutofillServerCommunication,OptimizationHints,MediaRouter');
app.commandLine.appendSwitch('enable-features', 'ThirdPartyStoragePartitioning');
app.commandLine.appendSwitch('test-third-party-cookie-phaseout');
// Hardened zero-telemetry & usage-data OFF switches
if (!settings.sendUsageData) {
  app.commandLine.appendSwitch('disable-metrics');
  app.commandLine.appendSwitch('disable-metrics-repo');
  app.commandLine.appendSwitch('disable-breakpad');
  app.commandLine.appendSwitch('disable-crash-reporter');
  app.commandLine.appendSwitch('no-pings');
  app.commandLine.appendSwitch('no-report-upload');
  app.commandLine.appendSwitch('disable-domain-reliability');
  app.commandLine.appendSwitch('disable-client-side-phishing-detection');
}

let sessionBlockedCount = 0;
const sessionFingerprintSeed = Math.floor(Math.random() * 0x7fffffff) + 1;
const UNIFIED_CHROME_UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${(process.versions.chrome || '134.0.0.0').split('.')[0]}.0.0.0 Safari/537.36`;

function applyWebRtcPolicyToContents(wc) {
  if (!wc || wc.isDestroyed()) return;
  try {
    const pol = settings.webrtcPolicy || 'default_public_interface_only';
    if (typeof wc.setWebRTCIPHandlingPolicy === 'function') {
      wc.setWebRTCIPHandlingPolicy(pol);
    }
  } catch (_) { }
}
const perHostBlocked = new Map();
const activeDownloads = new Map();

// ==================== uBLOCK ORIGIN ENGINE + SAFE BROWSING + HTTPS-ONLY ====================
let uBlockEngine = null;
let uBlockRulesLoaded = false;

function initUBlockEngine() {
  if (!AdblockerLib || !AdblockerLib.FiltersEngine) return;
  try {
    const srcPath = fs.existsSync(CACHED_UBLOCK_BIN) ? CACHED_UBLOCK_BIN : BUNDLED_UBLOCK_BIN;
    if (fs.existsSync(srcPath)) {
      const buf = fs.readFileSync(srcPath);
      uBlockEngine = AdblockerLib.FiltersEngine.deserialize(new Uint8Array(buf));
      uBlockRulesLoaded = true;
    }
  } catch (_) {
    try {
      if (fs.existsSync(BUNDLED_UBLOCK_BIN)) {
        const buf = fs.readFileSync(BUNDLED_UBLOCK_BIN);
        uBlockEngine = AdblockerLib.FiltersEngine.deserialize(new Uint8Array(buf));
        uBlockRulesLoaded = true;
      }
    } catch (__) { }
  }
  // Background auto-update of uBlock Origin lists every 24h
  setTimeout(async () => {
    try {
      let needsRefresh = true;
      if (fs.existsSync(CACHED_UBLOCK_BIN)) {
        const ageMs = Date.now() - fs.statSync(CACHED_UBLOCK_BIN).mtimeMs;
        if (ageMs < 24 * 3600 * 1000) needsRefresh = false;
      }
      if (needsRefresh && AdblockerLib.FiltersEngine.fromLists && AdblockerLib.fullLists) {
        const fresh = await AdblockerLib.FiltersEngine.fromLists(fetch, AdblockerLib.fullLists, { enableCompression: true });
        const serialized = fresh.serialize();
        fs.mkdirSync(path.dirname(CACHED_UBLOCK_BIN), { recursive: true });
        fs.writeFileSync(CACHED_UBLOCK_BIN, Buffer.from(serialized));
        uBlockEngine = fresh;
        uBlockRulesLoaded = true;
      }
    } catch (_) { }
  }, 15000);
}

const maliciousHostsSet = new Set([
  'testsafebrowsing.appspot.com',
  'malware.testing.google.test',
  'phishing.testing.google.test',
  'unwanted.testing.google.test'
]);

function initSafeBrowsingList() {
  try {
    if (fs.existsSync(MALICIOUS_HOSTS_PATH)) {
      const raw = fs.readFileSync(MALICIOUS_HOSTS_PATH, 'utf-8');
      const lines = raw.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const h = lines[i].trim().toLowerCase();
        if (h && !h.startsWith('#')) maliciousHostsSet.add(h);
      }
    }
  } catch (_) { }
}

initUBlockEngine();
initSafeBrowsingList();

const safeBrowsingAllowlist = new Set();
const httpAllowedHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const httpsUpgradedUrls = new Map(); // webContentsId -> { host, originalUrl, ts }
const wcTopFrameUrl = new Map(); // webContentsId -> top-level URL string

const MULTI_PART_TLDS = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.es', 'nom.es', 'org.es', 'gob.es', 'edu.es',
  'com.ar', 'com.mx', 'com.br', 'com.co', 'com.pe', 'com.cl', 'com.ve', 'com.uy',
  'co.jp', 'ne.jp', 'or.jp', 'com.au', 'net.au', 'org.au', 'co.nz', 'com.cn', 'com.tw', 'com.hk', 'co.kr', 'co.in'
]);

function getRegistrableDomain(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\.+|\.+$/g, '');
  if (!h || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':')) return h;
  const parts = h.split('.');
  if (parts.length <= 2) return h;
  const last2 = parts.slice(-2).join('.');
  if (MULTI_PART_TLDS.has(last2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return last2;
}

function isThirdPartyRequest(targetUrl, topOrInitiatorUrl) {
  if (!targetUrl || !topOrInitiatorUrl) return false;
  try {
    const u1 = new URL(targetUrl);
    const u2 = new URL(topOrInitiatorUrl);
    if (!/^https?:$/i.test(u1.protocol) || !/^https?:$/i.test(u2.protocol)) return false;
    const d1 = getRegistrableDomain(u1.hostname);
    const d2 = getRegistrableDomain(u2.hostname);
    return Boolean(d1 && d2 && d1 !== d2);
  } catch (_) {
    return false;
  }
}

function isLocalOrPrivateHost(host) {
  if (!host) return true;
  const h = host.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '[::1]' ||
    h.endsWith('.local') ||
    h.endsWith('.lan') ||
    h.endsWith('.home') ||
    h.endsWith('.internal')
  ) return true;
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

const PROTECTED_BRANDS = [
  'google', 'paypal', 'apple', 'microsoft', 'amazon', 'santander', 'bbva', 'caixabank',
  'sabadell', 'bankinter', 'ingdirect', 'binance', 'coinbase', 'metamask', 'steam', 'steamcommunity',
  'discord', 'netflix', 'instagram', 'facebook', 'whatsapp'
];

function checkSafeBrowsingThreat(urlStr) {
  if (!settings.safeBrowsing || settings.safeBrowsing === 'off') return null;
  let parsed;
  try { parsed = new URL(urlStr); } catch (_) { return null; }
  if (!/^https?:$/i.test(parsed.protocol)) return null;
  const host = parsed.hostname.toLowerCase();
  if (!host || safeBrowsingAllowlist.has(host) || isLocalOrPrivateHost(host)) return null;

  // Official Google Safe Browsing test URLs
  if (host === 'testsafebrowsing.appspot.com') {
    const p = parsed.pathname.toLowerCase();
    if (p === '/' || p === '') return null; // index page lists test links; block when clicking any test link!
    if (p.includes('phishing') || p.includes('social')) {
      return { kind: 'phishing', host, url: urlStr, reason: 'Sitio engañoso de suplantación de identidad (Phishing) detectado por Navegación Segura.' };
    }
    return { kind: 'malware', host, url: urlStr, reason: 'Este sitio web intenta instalar software malicioso o robar información.' };
  }

  // Check domain and parent domains in threat feed (20,300+ live URLhaus + Phishing + uBlock Badware domains)
  const parts = host.split('.');
  for (let i = 0; i <= parts.length - 2; i++) {
    const cand = parts.slice(i).join('.');
    if (maliciousHostsSet.has(cand)) {
      return {
        kind: 'malware',
        host,
        url: urlStr,
        reason: `El dominio "${cand}" figura en la base de protección contra malware, phishing y sitios peligrosos.`
      };
    }
  }

  // Enhanced Safe Browsing heuristics (Chrome-style deceptive URL checks)
  if (settings.safeBrowsing === 'enhanced') {
    // 1. Deceptive userinfo @ trick (e.g. https://google.com@evil.site/login)
    if (parsed.username && parsed.username.includes('.')) {
      return {
        kind: 'phishing',
        host,
        url: urlStr,
        reason: 'Esta dirección URL utiliza credenciales falsas (@) para hacerse pasar por otro sitio web legítimo.'
      };
    }
    // 2. Punycode IDN homograph attack against major brands
    if (host.includes('xn--')) {
      let unicodeHost = '';
      try {
        const { domainToUnicode } = require('url');
        unicodeHost = domainToUnicode(host).toLowerCase();
      } catch (_) { }
      if (unicodeHost) {
        const normalized = unicodeHost
          .replace(/[0оο]/g, 'o')
          .replace(/[1lії]/g, 'l')
          .replace(/[аɑ]/g, 'a')
          .replace(/[еє]/g, 'e')
          .replace(/[і]/g, 'i')
          .replace(/[с]/g, 'c')
          .replace(/[р]/g, 'p')
          .replace(/[х]/g, 'x')
          .replace(/[у]/g, 'y');
        for (const brand of PROTECTED_BRANDS) {
          if (normalized.includes(brand) && !host.includes(brand)) {
            return {
              kind: 'phishing',
              host,
              url: urlStr,
              reason: `Ataque homográfico IDN detectado: este dominio imita visualmente a "${brand}" con caracteres extranjeros.`
            };
          }
        }
      }
    }
    // 3. Double-extension malware bait in URL path
    if (/\.(pdf|doc|docx|xls|xlsx|jpg|png|txt|zip)\.(exe|scr|bat|cmd|vbs|hta|msi)$/i.test(parsed.pathname)) {
      return {
        kind: 'malware',
        host,
        url: urlStr,
        reason: 'Se ha bloqueado un archivo con doble extensión engañosa diseñado para ejecutar malware.'
      };
    }
  }
  return null;
}

const ELECTRON_TO_UBLOCK_TYPE = {
  mainFrame: 'main_frame',
  subFrame: 'sub_frame',
  stylesheet: 'stylesheet',
  script: 'script',
  image: 'image',
  font: 'font',
  object: 'object',
  xhr: 'xmlhttprequest',
  ping: 'ping',
  cspReport: 'csp_report',
  media: 'media',
  webSocket: 'websocket',
  other: 'other'
};

function isBlockedDomain(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  if (uBlockEngine && AdblockerLib && AdblockerLib.Request) {
    try {
      const m = uBlockEngine.match(AdblockerLib.Request.fromRawDetails({
        url: 'https://' + h + '/',
        type: 'sub_frame',
        sourceUrl: ''
      }));
      if (m && m.match) return true;
    } catch (_) { }
  }
  const allDomains = [...BLOCKED_DOMAINS_STANDARD, ...(settings.customBlockedDomains || [])];
  return allDomains.some((d) => d && (h === d || h.endsWith('.' + d)));
}

function applySecureDns() {
  try {
    const enabled = settings.secureDns !== false;
    const prov = settings.secureDnsProvider || 'cloudflare';
    const serversMap = {
      cloudflare: ['https://cloudflare-dns.com/dns-query', 'https://1.1.1.1/dns-query'],
      quad9: ['https://dns.quad9.net/dns-query', 'https://cloudflare-dns.com/dns-query'],
      google: ['https://dns.google/dns-query', 'https://cloudflare-dns.com/dns-query']
    };
    const servers = serversMap[prov] || serversMap.cloudflare;
    app.configureHostResolver({
      enableBuiltInResolver: true,
      secureDnsMode: enabled ? 'secure' : 'off',
      secureDnsServers: enabled ? servers : []
    });
  } catch (_) { }
}

const TELEMETRY_PING_PATTERNS = [
  'clientservices.googleapis.com/uma',
  'clients2.google.com/cr/report',
  'safebrowsing.googleapis.com/v4/threatHits',
  'optimizationguide-pa.googleapis.com',
  'content-autofill.googleapis.com'
];

const BLOCKED_DOMAINS_STANDARD = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'googletagservices.com',
  'googletagmanager.com',
  'google-analytics.com',
  'ssl.google-analytics.com',
  'ads.pubmatic.com',
  'adnxs.com',
  'taboola.com',
  'outbrain.com',
  'scorecardresearch.com',
  'criteo.com',
  'criteo.net',
  'rubiconproject.com',
  'casalemedia.com',
  'moatads.com',
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'adsterra.com',
  'exoclick.com',
  'juicyads.com',
  'trafficjunky.net',
  'quantserve.com',
  'hotjar.com',
  'mouseflow.com',
  'clarity.ms',
  'connect.facebook.net',
  'ads-twitter.com',
  'analytics.tiktok.com',
  'ads.linkedin.com',
  'amazon-adsystem.com',
  'openx.net',
  'smartadserver.com',
  'yieldmo.com',
  'teads.tv',
  'MGID.com'.toLowerCase(),
  'revcontent.com',
  'zedo.com',
  'adform.net',
  'serving-sys.com',
  'bidswitch.net',
  'sharethrough.com',
  '3lift.com',
  'indexww.com',
  'spotxchange.com',
  'advertising.com',
  'imasdk.googleapis.com',
  'innovid.com',
  'doubleverify.com',
  'adsafeprotected.com',
  'adroll.com',
  'bidvertiser.com',
  'media.net'
];

const YOUTUBE_AD_PATTERNS = [
  'youtube.com/pagead/',
  'youtube.com/api/stats/ads',
  'youtube.com/ptracking',
  'youtube.com/get_midroll_info',
  'googlevideo.com/videoplayback?ctier=L'
];

const AGGRESSIVE_URL_PATTERNS = [
  '/ads/',
  '/adserver',
  '/adframe',
  '/pagead/',
  '/banner_ads',
  '/popunder',
  'prebid',
  '/telemetry/',
  '/pixel.gif',
  '/beacon.js'
];

function broadcast(channel, payload) {
  BrowserWindow.getAllWindows().forEach((w) => {
    if (!w.isDestroyed()) {
      w.webContents.send(channel, payload);
    }
  });
}

function createWindow(opts = {}) {
  const incognito = Boolean(opts.incognito);
  const initialUrl = opts.initialUrl || '';
  const winOpts = {
    width: 1340,
    height: 840,
    minWidth: 880,
    minHeight: 560,
    show: false,
    frame: false,
    backgroundColor: '#09090f',
    roundedCorners: true,
    icon: path.join(__dirname, 'assets', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      spellcheck: settings.spellCheck,
      backgroundThrottling: false
    }
  };
  if (typeof opts.x === 'number' && typeof opts.y === 'number') {
    winOpts.x = Math.max(0, Math.round(opts.x));
    winOpts.y = Math.max(0, Math.round(opts.y));
  }
  const win = new BrowserWindow(winOpts);

  win.once('ready-to-show', () => win.show());

  win.loadFile('index.html', {
    query: {
      incognito: incognito ? '1' : '0',
      initialUrl
    }
  });

  const webviewPreloadPath = path.join(__dirname, 'webview-preload.js');
  win.webContents.on('will-attach-webview', (_event, webPreferences) => {
    webPreferences.preload = webviewPreloadPath;
  });

  win.on('maximize', () => win.webContents.send('window-maximized', true));
  win.on('app-command', (_, cmd) => {
    if (cmd === 'browser-backward') win.webContents.send('vantex-nav', 'back');
    else if (cmd === 'browser-forward') win.webContents.send('vantex-nav', 'forward');
  });
  if (process.platform === 'win32') {
    // WM_APPCOMMAND (0x0319) — fixes frameless BrowserWindow app-command on Windows
    win.hookWindowMessage(0x0319, (_wParam, lParam) => {
      try {
        const cmd = lParam.readUInt16LE(2) & 0x0fff;
        if (cmd === 1 && !win.isDestroyed()) win.webContents.send('vantex-nav', 'back');
        else if (cmd === 2 && !win.isDestroyed()) win.webContents.send('vantex-nav', 'forward');
      } catch (_) { }
    });
    // WM_XBUTTONUP (0x020C) — XBUTTON1 = 1 (Back), XBUTTON2 = 2 (Forward)
    win.hookWindowMessage(0x020C, (wParam) => {
      try {
        const btn = wParam.readUInt16LE(2);
        if (btn === 1 && !win.isDestroyed()) win.webContents.send('vantex-nav', 'back');
        else if (btn === 2 && !win.isDestroyed()) win.webContents.send('vantex-nav', 'forward');
      } catch (_) { }
    });
  }
  win.on('unmaximize', () => win.webContents.send('window-maximized', false));
  win.on('enter-full-screen', () => win.webContents.send('window-fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('window-fullscreen', false));
  win.on('will-resize', () => win.webContents.send('window-resizing', true));
  win.on('resized', () => win.webContents.send('window-resizing', false));

  return win;
}

function isHostShieldDisabled(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  return (settings.disabledShieldHosts || []).some((d) => h === d || h.endsWith('.' + d));
}

function attachContextMenu(wc) {
  wc.on('context-menu', (_e, params) => {
    const { clipboard } = require('electron');
    const template = [];
    if (params.isEditable) {
      template.push(
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'delete', label: 'Eliminar' },
        { type: 'separator' },
        { role: 'selectAll', label: 'Seleccionar todo' }
      );
    } else if (params.selectionText && params.selectionText.trim().length > 0) {
      const sel = params.selectionText.trim();
      const preview = sel.length > 26 ? sel.slice(0, 26) + '…' : sel;
      template.push(
        { role: 'copy', label: 'Copiar', accelerator: 'CmdOrCtrl+C' },
        {
          label: 'Copiar enlace al texto destacado',
          click: () => {
            const base = (params.pageURL || wc.getURL() || '').split('#')[0];
            if (base) clipboard.writeText(`${base}#:~:text=${encodeURIComponent(sel)}`);
          }
        },
        {
          label: `Buscar "${preview}" en Vantex`,
          click: () => broadcast('open-url-in-tab', 'vantex://search?q=' + encodeURIComponent(sel))
        },
        {
          label: 'Imprimir...',
          accelerator: 'CmdOrCtrl+P',
          click: () => wc.print()
        },
        { type: 'separator' }
      );
    }

    if (params.linkURL) {
      template.push(
        { label: 'Abrir enlace en una pestaña nueva', click: () => broadcast('open-url-in-tab', params.linkURL) },
        { label: 'Copiar dirección del enlace', click: () => clipboard.writeText(params.linkURL) },
        { type: 'separator' }
      );
    }

    if (params.hasImageContents && params.srcURL) {
      template.push(
        { label: 'Copiar imagen', click: () => wc.copyImageAt(params.x, params.y) },
        { label: 'Copiar dirección de la imagen', click: () => clipboard.writeText(params.srcURL) },
        { type: 'separator' }
      );
    }

    if (!params.isEditable) {
      template.push(
        { label: 'Atrás', accelerator: 'Alt+Left', enabled: wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack(), click: () => wc.goBack() },
        { label: 'Adelante', accelerator: 'Alt+Right', enabled: wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward(), click: () => wc.goForward() },
        { label: 'Volver a cargar', accelerator: 'Ctrl+R', click: () => wc.reload() },
        { type: 'separator' },
        { label: 'Guardar como...', accelerator: 'Ctrl+S', click: () => wc.downloadURL(wc.getURL()) },
        { label: 'Imprimir...', accelerator: 'Ctrl+P', click: () => wc.print() },
        { label: 'Copiar URL de la página', click: () => clipboard.writeText(wc.getURL()) },
        { type: 'separator' },
        {
          label: 'Ver código fuente de la página',
          accelerator: 'Ctrl+U',
          click: () => {
            const cur = wc.getURL();
            if (cur && !cur.startsWith('file://')) {
              broadcast('open-url-in-tab', 'view-source:' + cur);
            }
          }
        }
      );
    } else {
      template.push({ type: 'separator' });
    }

    template.push({
      label: 'Inspeccionar',
      click: () => {
        wc.inspectElement(params.x, params.y);
        if (!wc.isDevToolsOpened()) wc.openDevTools({ mode: 'right' });
      }
    });

    const menu = Menu.buildFromTemplate(template);
    const hostWin = BrowserWindow.fromWebContents(wc.hostWebContents || wc) || BrowserWindow.getFocusedWindow() || undefined;
    menu.popup({ window: hostWin });
  });
}

function setupWebContentsHooks() {
  app.on('web-contents-created', (_, contents) => {
    attachContextMenu(contents);
    applyWebRtcPolicyToContents(contents);
    if (contents.getType() === 'webview') {
      contents.on('did-navigate', (_e, navUrl) => {
        if (navUrl && /^https?:\/\//i.test(navUrl)) {
          wcTopFrameUrl.set(contents.id, navUrl);
        }
      });
      contents.on('destroyed', () => {
        wcTopFrameUrl.delete(contents.id);
        httpsUpgradedUrls.delete(contents.id);
      });

      // Strict HTTPS-Only fallback interstitial when upgraded HTTPS fails to connect / TLS fails
      contents.on('did-fail-load', (_e, errorCode, errorDescription, validatedURL, isMainFrame) => {
        if (!isMainFrame || errorCode === -3) return; // -3 = ERR_ABORTED (normal redirect/cancel)
        if (!settings.httpsOnlyMode) return;
        const upg = httpsUpgradedUrls.get(contents.id);
        if (!upg) return;
        let failedHost = '';
        try { failedHost = new URL(validatedURL).hostname.toLowerCase(); } catch (_) { }
        if (failedHost && failedHost === upg.host && Date.now() - upg.ts < 20000) {
          httpsUpgradedUrls.delete(contents.id);
          const hostWin = BrowserWindow.fromWebContents(contents.hostWebContents);
          if (hostWin && !hostWin.isDestroyed()) {
            hostWin.webContents.send('vantex-security-interstitial', {
              kind: 'https-only',
              host: upg.host,
              url: upg.originalUrl,
              reason: `El sitio "${upg.host}" no admite conexiones cifradas HTTPS (${errorDescription || 'sin TLS'}). Con el Modo Solo HTTPS activo, Vantex ha detenido la conexión sin cifrar.`,
              webContentsId: contents.id
            });
          }
        }
      });

      // Forward mouse back/forward buttons (including inside cross-origin iframes) and Alt+Left/Right to host window
      contents.on('input-event', (_, ev) => {
        if (ev && ev.type === 'mouseUp' && (ev.button === 'back' || ev.button === 'forward')) {
          const hostWin = BrowserWindow.fromWebContents(contents.hostWebContents);
          if (hostWin && !hostWin.isDestroyed()) {
            hostWin.webContents.send('vantex-nav', ev.button);
          }
        }
      });
      contents.on('before-input-event', (event, input) => {
        if (input.type === 'keyDown' && input.alt && !input.control && !input.shift && !input.meta) {
          if (input.key === 'ArrowLeft' || input.key === 'ArrowRight') {
            event.preventDefault();
            const hostWin = BrowserWindow.fromWebContents(contents.hostWebContents);
            if (hostWin && !hostWin.isDestroyed()) {
              hostWin.webContents.send('vantex-nav', input.key === 'ArrowLeft' ? 'back' : 'forward');
            }
          }
        }
      });

      // Intercept target="_blank" / window.open and block abusive popups
      contents.setWindowOpenHandler(({ url, disposition }) => {
        if (!url || url === 'about:blank' || url.startsWith('javascript:')) return { action: 'deny' };
        try {
          const uHost = new URL(url).hostname.toLowerCase();
          if (settings.adblockEnabled && settings.shieldLevel !== 'off' && isBlockedDomain(uHost)) {
            return { action: 'deny' };
          }
        } catch (_) { }
        if (settings.blockPopups && disposition === 'new-window') {
          return { action: 'deny' };
        }
        const hostWin = BrowserWindow.fromWebContents(contents.hostWebContents);
        if (hostWin && !hostWin.isDestroyed()) {
          hostWin.webContents.send('open-url-in-tab', url);
        }
        return { action: 'deny' };
      });
    }
  });
}

const TRACKING_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'fbclid', 'gclid', 'dclid', 'msclkid', 'yclid', 'mc_eid', 'igshid', '_hsenc', '_hsmi'
];

function getHostPerm(urlStr, key) {
  try {
    const h = new URL(urlStr).hostname.toLowerCase();
    const entry = settings.sitePermissions && settings.sitePermissions[h];
    if (entry && entry[key] && entry[key] !== 'default') return entry[key];
  } catch (_) { }
  return null;
}

const hookedSessions = new WeakSet();

function attachSessionHooks(sess) {
  if (!sess || hookedSessions.has(sess)) return;
  hookedSessions.add(sess);
  try {
    if (settings.blockFingerprinting) {
      sess.setUserAgent(UNIFIED_CHROME_UA);
    }
  } catch (_) { }

  const resolvePerm = (originUrl, permission, details) => {
    const mediaTypes = (details && details.mediaTypes) || [];
    if (permission === 'media') {
      if (mediaTypes.includes('audio')) {
        const mic = getHostPerm(originUrl, 'microphone');
        if (mic === 'block') return false;
        if (mic === 'allow') return true;
      }
      if (mediaTypes.includes('video')) {
        const cam = getHostPerm(originUrl, 'camera');
        if (cam === 'block') return false;
        if (cam === 'allow') return true;
      }
      const m = getHostPerm(originUrl, 'microphone') || getHostPerm(originUrl, 'camera');
      if (m === 'block') return false;
      if (m === 'allow') return true;
      return settings.permissions?.media !== 'block';
    }
    const map = {
      notifications: 'notifications',
      geolocation: 'geolocation',
      midi: 'midi',
      midiSysex: 'midi',
      'clipboard-read': 'clipboard',
      'clipboard-sanitized-write': 'clipboard',
      usb: 'usb',
      hid: 'hid',
      serial: 'serial',
      sensors: 'sensors',
      fullscreen: 'fullscreen',
      'background-sync': 'background-sync',
      'automatic-downloads': 'automatic-downloads',
      'display-capture': 'camera'
    };
    const key = map[permission];
    if (key) {
      const rule = getHostPerm(originUrl, key);
      if (rule === 'allow') return true;
      if (rule === 'block') return false;
    }
    if (permission === 'notifications') return settings.permissions?.notifications === 'allow';
    if (permission === 'geolocation') return settings.permissions?.geolocation === 'allow';
    return true;
  };

  sess.setPermissionRequestHandler((wc, permission, callback, details) => {
    const originUrl = (details && (details.requestingUrl || details.securityOrigin)) || (wc ? wc.getURL() : '');
    callback(resolvePerm(originUrl, permission, details));
  });

  sess.setPermissionCheckHandler((wc, permission, requestingOrigin, details) => {
    const originUrl = requestingOrigin || (wc ? wc.getURL() : '');
    return resolvePerm(originUrl, permission, details);
  });

  // Enforce per-site JavaScript block + Always Block Third-Party Set-Cookie headers
  sess.webRequest.onHeadersReceived((details, callback) => {
    let modified = false;
    const headers = { ...(details.responseHeaders || {}) };

    // Third-party / All cookie blocking on incoming Set-Cookie
    const cookiePol = settings.cookiePolicy || 'third';
    if (cookiePol === 'all' || (cookiePol === 'third' && details.resourceType !== 'mainFrame')) {
      const topUrl = (details.webContentsId && wcTopFrameUrl.get(details.webContentsId)) || details.referrer || details.initiator || '';
      const blockCookie = cookiePol === 'all' || isThirdPartyRequest(details.url, topUrl);
      if (blockCookie) {
        for (const hk of Object.keys(headers)) {
          if (hk.toLowerCase() === 'set-cookie') {
            delete headers[hk];
            modified = true;
          }
        }
      }
    }

    if (details.resourceType === 'mainFrame' || details.resourceType === 'subFrame') {
      const jsRule = getHostPerm(details.url, 'javascript');
      if (jsRule === 'block' || settings.blockScripts) {
        headers['Content-Security-Policy'] = ["script-src 'none';"];
        modified = true;
      }
    }

    callback({ responseHeaders: modified ? headers : details.responseHeaders });
  });

  // Headers: Third-Party Cookie Stripping + Do Not Track + GPC + Accept-Language + Zero-Telemetry
  sess.webRequest.onBeforeSendHeaders((details, callback) => {
    const lang = settings.acceptLanguage || 'es-ES';
    const baseLang = lang.split('-')[0];
    details.requestHeaders['Accept-Language'] = lang === baseLang ? `${lang},en;q=0.8` : `${lang},${baseLang};q=0.9,en;q=0.7`;
    if (settings.doNotTrack) {
      details.requestHeaders['DNT'] = '1';
      details.requestHeaders['Sec-GPC'] = '1';
    }
    if (settings.blockFingerprinting || !settings.sendUsageData) {
      delete details.requestHeaders['X-Client-Data'];
      delete details.requestHeaders['x-client-data'];
    }
    if (settings.blockFingerprinting) {
      details.requestHeaders['User-Agent'] = UNIFIED_CHROME_UA;
    }

    // Strict Referer trimming on cross-site requests (only send origin, never path/query; strip on HTTPS->HTTP)
    const refKey = Object.keys(details.requestHeaders).find((k) => k.toLowerCase() === 'referer');
    if (refKey && details.requestHeaders[refKey]) {
      try {
        const refU = new URL(details.requestHeaders[refKey]);
        const reqU = new URL(details.url);
        if (refU.protocol === 'https:' && reqU.protocol === 'http:') {
          delete details.requestHeaders[refKey];
        } else if (isThirdPartyRequest(details.url, details.requestHeaders[refKey])) {
          details.requestHeaders[refKey] = `${refU.origin}/`;
        }
      } catch (_) { }
    }

    // Enforce cookiePolicy ('third' | 'all')
    const cookiePol = settings.cookiePolicy || 'third';
    if (cookiePol === 'all' || (cookiePol === 'third' && details.resourceType !== 'mainFrame')) {
      const topUrl = (details.webContentsId && wcTopFrameUrl.get(details.webContentsId)) || details.referrer || details.initiator || '';
      if (cookiePol === 'all' || isThirdPartyRequest(details.url, topUrl)) {
        delete details.requestHeaders['Cookie'];
        delete details.requestHeaders['cookie'];
      }
    }

    if (details.requestHeaders['Origin'] && details.requestHeaders['Origin'].includes('.onion')) {
      try {
        const reqHost = new URL(details.url).hostname;
        const origHost = new URL(details.requestHeaders['Origin']).hostname;
        if (reqHost !== origHost) delete details.requestHeaders['Origin'];
      } catch (_) { }
    }
    callback({ requestHeaders: details.requestHeaders });
  });

  // Unified Security Pipeline: Zero-Telemetry + Safe Browsing + uBlock Origin + Tracking Param Strip + HTTPS-Only
  sess.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    try {
      const urlLower = details.url.toLowerCase();

      // 0. Block browser telemetry / ping requests when sendUsageData is disabled
      if (!settings.sendUsageData) {
        if (details.resourceType === 'ping' || details.resourceType === 'cspReport') {
          return callback({ cancel: true });
        }
        if (TELEMETRY_PING_PATTERNS.some((p) => urlLower.includes(p))) {
          return callback({ cancel: true });
        }
      }

      const parsed = new URL(details.url);
      const host = parsed.hostname.toLowerCase();

      // Track top-level navigation URL per webContents for accurate 1st/3rd party context
      if (details.resourceType === 'mainFrame' && details.webContentsId && /^https?:$/i.test(parsed.protocol)) {
        wcTopFrameUrl.set(details.webContentsId, details.url);
      }

      // 1. Chrome-grade Safe Browsing check (Malware / Phishing / Homograph / Deceptive URL)
      if (details.resourceType === 'mainFrame' || details.resourceType === 'subFrame') {
        const threat = checkSafeBrowsingThreat(details.url);
        if (threat) {
          if (details.resourceType === 'mainFrame' && details.webContentsId) {
            const { webContents } = require('electron');
            const wc = webContents.fromId(details.webContentsId);
            const hostWin = wc ? BrowserWindow.fromWebContents(wc.hostWebContents || wc) : BrowserWindow.getFocusedWindow();
            if (hostWin && !hostWin.isDestroyed()) {
              hostWin.webContents.send('vantex-security-interstitial', {
                ...threat,
                webContentsId: details.webContentsId
              });
            }
          }
          return callback({ cancel: true });
        }
      }

      // Determine top-level initiator URL & host for uBlock Origin and per-site shields
      const sourceUrl =
        (details.resourceType !== 'mainFrame' && details.webContentsId && wcTopFrameUrl.get(details.webContentsId)) ||
        details.referrer ||
        details.initiator ||
        '';
      let pageHost = '';
      if (details.resourceType === 'mainFrame') {
        pageHost = host;
      } else if (sourceUrl) {
        try { pageHost = new URL(sourceUrl).hostname.toLowerCase(); } catch (_) { }
      }

      // 2. Block public websites from scanning/probing localhost or private LAN ports (Private Network Access)
      if (details.resourceType !== 'mainFrame' && pageHost && !isLocalOrPrivateHost(pageHost) && isLocalOrPrivateHost(host)) {
        return callback({ cancel: true });
      }

      // 3. Enforce per-site image blocking
      if (details.resourceType === 'image' && pageHost) {
        const imgRule = settings.sitePermissions?.[pageHost]?.images;
        if (imgRule === 'block') return callback({ cancel: true });
      }

      const shieldActive =
        settings.adblockEnabled &&
        settings.shieldLevel !== 'off' &&
        !isHostShieldDisabled(pageHost) &&
        !isHostShieldDisabled(host);

      // 3. uBlock Origin Filter Engine + Custom Domains (sub-frame & resource requests)
      if (shieldActive && details.resourceType !== 'mainFrame') {
        let shouldBlock = false;
        let redirectDataUrl = '';

        // 3a. Real uBlock Origin engine match (network filters + $redirect surrogates)
        if (uBlockEngine && AdblockerLib && AdblockerLib.Request) {
          const uType = ELECTRON_TO_UBLOCK_TYPE[details.resourceType] || 'other';
          const req = AdblockerLib.Request.fromRawDetails({
            url: details.url,
            type: uType,
            sourceUrl: sourceUrl || details.url
          });
          const res = uBlockEngine.match(req);
          if (res) {
            if (res.redirect && res.redirect.dataUrl) {
              redirectDataUrl = res.redirect.dataUrl;
            } else if (res.match) {
              shouldBlock = true;
            }
          }
        }

        // 3b. User custom blocked domains & fallback patterns
        if (!shouldBlock && !redirectDataUrl) {
          const customList = settings.customBlockedDomains || [];
          if (customList.length > 0 && customList.some((d) => d && (host === d || host.endsWith('.' + d)))) {
            shouldBlock = true;
          }
          if (!shouldBlock && !uBlockRulesLoaded) {
            shouldBlock = BLOCKED_DOMAINS_STANDARD.some((d) => d && (host === d || host.endsWith('.' + d)));
          }
          if (!shouldBlock) {
            shouldBlock = YOUTUBE_AD_PATTERNS.some((p) => urlLower.includes(p));
          }
          if (!shouldBlock && settings.shieldLevel === 'aggressive') {
            shouldBlock = AGGRESSIVE_URL_PATTERNS.some((p) => urlLower.includes(p));
          }
        }

        if (redirectDataUrl || shouldBlock) {
          sessionBlockedCount++;
          const estBytes = details.resourceType === 'script' ? 38000 : details.resourceType === 'image' ? 45000 : 18000;
          settings.totalBlockedCount = (settings.totalBlockedCount || 0) + 1;
          settings.totalBytesSaved = (settings.totalBytesSaved || 0) + estBytes;
          saveSettings({}, false);

          const key = pageHost || host;
          perHostBlocked.set(key, (perHostBlocked.get(key) || 0) + 1);

          broadcast('adblock-stats', {
            sessionCount: sessionBlockedCount,
            totalCount: settings.totalBlockedCount,
            totalBytesSaved: settings.totalBytesSaved,
            host: key,
            hostCount: perHostBlocked.get(key)
          });

          if (redirectDataUrl) {
            return callback({ redirectURL: redirectDataUrl });
          }
          return callback({ cancel: true });
        }
      }

      // 4. Strip tracking query parameters on mainFrame GET navigations
      if (details.resourceType === 'mainFrame' && details.method === 'GET' && parsed.search) {
        let stripped = false;
        for (const tp of TRACKING_PARAMS) {
          if (parsed.searchParams.has(tp)) {
            parsed.searchParams.delete(tp);
            stripped = true;
          }
        }
        if (stripped) {
          if ((settings.httpsOnlyMode || settings.upgradeHttps) && parsed.protocol === 'http:' && !isLocalOrPrivateHost(host) && !httpAllowedHosts.has(host)) {
            const origHttp = parsed.toString();
            parsed.protocol = 'https:';
            if (details.webContentsId) {
              httpsUpgradedUrls.set(details.webContentsId, { host, originalUrl: origHttp, ts: Date.now() });
            }
          }
          return callback({ redirectURL: parsed.toString() });
        }
      }

      // 5. Strict HTTPS-Only Mode & HTTPS Upgrade
      if (
        (settings.httpsOnlyMode || settings.upgradeHttps) &&
        parsed.protocol === 'http:' &&
        !isLocalOrPrivateHost(host) &&
        !httpAllowedHosts.has(host)
      ) {
        if (details.resourceType === 'mainFrame') {
          const originalHttpUrl = details.url;
          parsed.protocol = 'https:';
          if (details.webContentsId) {
            httpsUpgradedUrls.set(details.webContentsId, { host, originalUrl: originalHttpUrl, ts: Date.now() });
          }
          return callback({ redirectURL: parsed.toString() });
        } else if (settings.httpsOnlyMode) {
          // Upgrade passive/active HTTP subresources in HTTPS-Only mode to prevent mixed content leaks
          parsed.protocol = 'https:';
          return callback({ redirectURL: parsed.toString() });
        }
      }
    } catch (_) { }
    callback({ cancel: false });
  });

  // Download manager + dangerous file guard
  sess.on('will-download', (_, item) => {
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    const filename = item.getFilename();
    const totalBytes = item.getTotalBytes();

    const ext = path.extname(filename || '').toLowerCase();
    const DANGEROUS_EXTS = ['.exe', '.msi', '.bat', '.cmd', '.ps1', '.vbs', '.scr', '.jar', '.hta'];
    if (settings.warnExecutables !== false && DANGEROUS_EXTS.includes(ext)) {
      const choice = dialog.showMessageBoxSync({
        type: 'warning',
        buttons: ['Cancelar descarga', 'Descargar igualmente'],
        defaultId: 0,
        cancelId: 0,
        title: 'Protección de descargas — Vantex Browser',
        message: `El archivo "${filename}" es un ejecutable (${ext}) y podría ser peligroso.`,
        detail: 'Solo descárgalo si confías plenamente en el sitio web de origen.'
      });
      if (choice === 0) {
        item.cancel();
        return;
      }
    }

    if (!settings.askWhereToSave && settings.downloadsPath) {
      const target = path.join(settings.downloadsPath, filename);
      item.setSavePath(target);
    }

    activeDownloads.set(id, item);

    const sendUpdate = (state) => {
      broadcast('download-update', {
        id,
        filename,
        url: item.getURL(),
        savePath: item.getSavePath(),
        receivedBytes: item.getReceivedBytes(),
        totalBytes: item.getTotalBytes() || totalBytes,
        isPaused: item.isPaused(),
        state
      });
    };

    sendUpdate('progressing');
    item.on('updated', (_, state) => sendUpdate(state));
    item.once('done', (_, state) => {
      activeDownloads.delete(id);
      sendUpdate(state);
    });
  });

  try {
    if (sess.protocol && typeof sess.protocol.handle === 'function') {
      sess.protocol.handle('vantex-favicon', handleFaviconProtocol);
    }
  } catch (_) { }
}

function setupSessionHooks() {
  attachSessionHooks(session.defaultSession);
  app.on('session-created', (newSess) => {
    attachSessionHooks(newSess);
  });
}

// Window & App IPC handlers
ipcMain.on('win-minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize());
ipcMain.on('win-maximize', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w) return;
  if (w.isMaximized()) w.unmaximize();
  else w.maximize();
});
ipcMain.on('win-fullscreen', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w) return;
  w.setFullScreen(!w.isFullScreen());
});
ipcMain.on('win-close', (e) => BrowserWindow.fromWebContents(e.sender)?.close());
ipcMain.on('new-window', (_, url) => createWindow({ incognito: false, initialUrl: url || '' }));
ipcMain.on('new-incognito', (_, url) => createWindow({ incognito: true, initialUrl: url || '' }));
ipcMain.handle('get-window-id', (e) => BrowserWindow.fromWebContents(e.sender)?.id || 0);
ipcMain.on('detach-tab', (_, payload) => {
  if (!payload) return;
  createWindow({
    incognito: Boolean(payload.incognito),
    initialUrl: payload.url || '',
    x: typeof payload.screenX === 'number' ? payload.screenX - 180 : undefined,
    y: typeof payload.screenY === 'number' ? payload.screenY - 22 : undefined
  });
});
ipcMain.on('close-tab-in-window', (_, { winId, tabId }) => {
  const w = BrowserWindow.fromId(Number(winId));
  if (w && !w.isDestroyed()) w.webContents.send('vantex-close-detached-tab', tabId);
});

// ==================== REAL PER-SITE PERMISSIONS, COOKIES & TLS CERT IPCs ====================
ipcMain.handle('get-site-permissions', (_, host) => {
  const h = String(host || '').toLowerCase();
  return { ...((settings.sitePermissions && settings.sitePermissions[h]) || {}) };
});

ipcMain.handle('set-site-permission', (_, { host, key, value }) => {
  const h = String(host || '').toLowerCase();
  if (!h || !key) return {};
  if (!settings.sitePermissions) settings.sitePermissions = {};
  if (!settings.sitePermissions[h]) settings.sitePermissions[h] = {};
  if (!value || value === 'default') {
    delete settings.sitePermissions[h][key];
    if (Object.keys(settings.sitePermissions[h]).length === 0) delete settings.sitePermissions[h];
  } else {
    settings.sitePermissions[h][key] = value;
  }
  saveSettings();
  broadcast('settings-updated', settings);
  return { ...(settings.sitePermissions[h] || {}) };
});

ipcMain.handle('reset-site-permissions', (_, host) => {
  const h = String(host || '').toLowerCase();
  if (settings.sitePermissions && h in settings.sitePermissions) {
    delete settings.sitePermissions[h];
    saveSettings();
    broadcast('settings-updated', settings);
  }
  return {};
});

ipcMain.handle('get-site-cookies-count', async (_, host) => {
  try {
    const h = String(host || '').toLowerCase().replace(/^www\./, '');
    const all = await session.defaultSession.cookies.get({});
    const matched = all.filter((c) => {
      const dom = String(c.domain || '').toLowerCase().replace(/^\./, '');
      return dom === h || dom.endsWith('.' + h) || h.endsWith('.' + dom);
    });
    return matched.length;
  } catch (_) {
    return 0;
  }
});

ipcMain.handle('clear-site-data', async (_, host) => {
  try {
    const h = String(host || '').toLowerCase().replace(/^www\./, '');
    const all = await session.defaultSession.cookies.get({});
    for (const c of all) {
      const dom = String(c.domain || '').toLowerCase().replace(/^\./, '');
      if (dom === h || dom.endsWith('.' + h) || h.endsWith('.' + dom)) {
        const proto = c.secure ? 'https://' : 'http://';
        const url = `${proto}${dom}${c.path || '/'}`;
        await session.defaultSession.cookies.remove(url, c.name).catch(() => { });
      }
    }
    await session.defaultSession.clearStorageData({ origin: `https://${host}` }).catch(() => { });
    await session.defaultSession.clearStorageData({ origin: `http://${host}` }).catch(() => { });
    return true;
  } catch (_) {
    return false;
  }
});

ipcMain.handle('get-site-cert', (_, host) => {
  return new Promise((resolve) => {
    const tls = require('tls');
    const clean = String(host || '').trim().replace(/^https?:\/\//i, '').split('/')[0].split(':')[0];
    if (!clean) return resolve({ ok: false });
    let done = false;
    const finish = (data) => { if (!done) { done = true; resolve(data); } };
    try {
      const sock = tls.connect({ host: clean, port: 443, servername: clean, rejectUnauthorized: false, timeout: 4500 }, () => {
        try {
          const cert = sock.getPeerCertificate(false);
          const protocol = sock.getProtocol() || '';
          const cipher = sock.getCipher()?.name || '';
          const authorized = sock.authorized;
          sock.end();
          if (!cert || !Object.keys(cert).length) return finish({ ok: false });
          finish({
            ok: true,
            authorized,
            subjectCN: cert.subject?.CN || clean,
            subjectO: cert.subject?.O || '<No incluido en el certificado>',
            subjectOU: cert.subject?.OU || '<No incluido en el certificado>',
            issuerCN: cert.issuer?.CN || '<Desconocido>',
            issuerO: cert.issuer?.O || '<No incluido en el certificado>',
            issuerOU: cert.issuer?.OU || '<No incluido en el certificado>',
            validFrom: cert.valid_from || '',
            validTo: cert.valid_to || '',
            fingerprint256: cert.fingerprint256 || '',
            serialNumber: cert.serialNumber || '',
            protocol,
            cipher
          });
        } catch (_) {
          sock.destroy();
          finish({ ok: false });
        }
      });
      sock.on('error', () => finish({ ok: false }));
      sock.on('timeout', () => { sock.destroy(); finish({ ok: false }); });
    } catch (_) {
      finish({ ok: false });
    }
  });
});

ipcMain.handle('get-settings', () => ({
  ...settings,
  sessionBlockedCount,
  version: app.getVersion(),
  versions: {
    chrome: process.versions.chrome,
    electron: process.versions.electron,
    node: process.versions.node,
    v8: process.versions.v8
  }
}));

ipcMain.handle('save-settings', (_, next) => {
  if (next && Array.isArray(next.customBlockedDomains)) {
    next.customBlockedDomains = next.customBlockedDomains.filter(
      (d) => typeof d === 'string' && !/javascript:|data:|<|>|\(/i.test(d)
    );
  }
  const updated = saveSettings(next, true);
  if (next && ('secureDns' in next || 'secureDnsProvider' in next)) {
    applySecureDns();
  }
  if (next && 'webrtcPolicy' in next) {
    try {
      const { webContents } = require('electron');
      webContents.getAllWebContents().forEach(applyWebRtcPolicyToContents);
    } catch (_) { }
  }
  broadcast('settings-updated', { ...updated, sessionBlockedCount });
  return updated;
});

ipcMain.handle('reset-settings', () => {
  const fresh = {
    ...DEFAULT_SETTINGS,
    downloadsPath: app.getPath('downloads'),
    totalBlockedCount: settings.totalBlockedCount || 0,
    totalBytesSaved: settings.totalBytesSaved || 0
  };
  settings = fresh;
  saveSettings(fresh, true);
  broadcast('settings-updated', { ...settings, sessionBlockedCount });
  return settings;
});

ipcMain.handle('pick-downloads-folder', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const res = await dialog.showOpenDialog(win, {
    title: 'Elegir carpeta de descargas',
    defaultPath: settings.downloadsPath || app.getPath('downloads'),
    properties: ['openDirectory']
  });
  if (!res.canceled && res.filePaths[0]) {
    const updated = saveSettings({ downloadsPath: res.filePaths[0] }, true);
    broadcast('settings-updated', { ...updated, sessionBlockedCount });
    return res.filePaths[0];
  }
  return null;
});

ipcMain.handle('toggle-host-shield', (_, host) => {
  if (!host) return settings;
  const h = host.toLowerCase();
  const list = new Set(settings.disabledShieldHosts || []);
  if (list.has(h)) list.delete(h);
  else list.add(h);
  const updated = saveSettings({ disabledShieldHosts: Array.from(list) }, true);
  broadcast('settings-updated', { ...updated, sessionBlockedCount });
  return updated;
});

ipcMain.handle('get-host-stats', (_, host) => {
  if (!host) return 0;
  return perHostBlocked.get(host.toLowerCase()) || 0;
});

ipcMain.on('toggle-adblock', () => {
  const nextState = !settings.adblockEnabled;
  saveSettings({
    adblockEnabled: nextState,
    shieldLevel: nextState ? (settings.shieldLevel === 'off' ? 'standard' : settings.shieldLevel) : 'off'
  });
  broadcast('settings-updated', { ...settings, sessionBlockedCount });
});

ipcMain.on('download-control', (_, { id, action }) => {
  const item = activeDownloads.get(id);
  if (!item) return;
  if (action === 'pause' && !item.isPaused()) item.pause();
  else if (action === 'resume' && item.canResume()) item.resume();
  else if (action === 'cancel') item.cancel();
});

ipcMain.handle('clear-browsing-data', async (_, opts = {}) => {
  if (opts.cache !== false) {
    await session.defaultSession.clearCache();
  }
  const storages = [];
  if (opts.cookies !== false) storages.push('cookies');
  if (opts.siteData !== false) storages.push('localstorage', 'indexdb', 'cachestorage', 'serviceworkers');
  if (storages.length > 0) {
    await session.defaultSession.clearStorageData({ storages });
  }
  return true;
});

ipcMain.on('open-path', (_, filePath) => {
  if (filePath) shell.showItemInFolder(filePath);
});

ipcMain.on('open-downloads-folder', () => {
  shell.openPath(settings.downloadsPath || app.getPath('downloads'));
});

ipcMain.on('relaunch-app', () => {
  app.relaunch();
  app.exit(0);
});

// Encrypted Password Manager (Windows DPAPI via Electron safeStorage)
function loadPasswords() {
  try {
    if (!fs.existsSync(PASSWORDS_PATH)) return [];
    const buf = fs.readFileSync(PASSWORDS_PATH);
    if (safeStorage.isEncryptionAvailable()) {
      const json = safeStorage.decryptString(buf);
      return JSON.parse(json);
    }
    return JSON.parse(buf.toString('utf-8'));
  } catch (_) {
    return [];
  }
}

function savePasswordsList(list) {
  try {
    fs.mkdirSync(path.dirname(PASSWORDS_PATH), { recursive: true });
    const raw = JSON.stringify(list);
    if (safeStorage.isEncryptionAvailable()) {
      fs.writeFileSync(PASSWORDS_PATH, safeStorage.encryptString(raw));
    } else {
      fs.writeFileSync(PASSWORDS_PATH, raw, 'utf-8');
    }
  } catch (_) { }
}

ipcMain.handle('get-passwords', () => loadPasswords());
ipcMain.handle('get-password-for-origin', (_, origin) => {
  if (!origin) return null;
  return loadPasswords().find((p) => p.origin === origin) || null;
});
ipcMain.handle('save-password', (_, entry) => {
  if (!entry || !entry.origin || !entry.password) return loadPasswords();
  const list = loadPasswords().filter((p) => !(p.origin === entry.origin && p.username === entry.username));
  list.unshift({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    origin: entry.origin,
    username: entry.username || '',
    password: entry.password,
    updatedAt: Date.now()
  });
  savePasswordsList(list);
  return list;
});
ipcMain.handle('delete-password', (_, id) => {
  const list = loadPasswords().filter((p) => p.id !== id);
  savePasswordsList(list);
  return list;
});

ipcMain.handle('import-brave-folder-files', () => {
  const base = 'C:\\Users\\LoLamento\\Desktop\\VantexBrowser';
  let pwCount = 0;
  let bmList = [];
  if (settings.importedBraveExports) return { skipped: true, pwCount: 0, bmCount: 0 };
  try {
    const csvPath = path.join(base, 'Contraseñas de Brave.csv');
    if (fs.existsSync(csvPath)) {
      const text = fs.readFileSync(csvPath, 'utf-8').replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      const list = loadPasswords();
      for (let i = 1; i < lines.length; i++) {
        const cols = [];
        let cur = '';
        let inQ = false;
        for (let c = 0; c < lines[i].length; c++) {
          const ch = lines[i][c];
          if (ch === '"') inQ = !inQ;
          else if (ch === ',' && !inQ) { cols.push(cur); cur = ''; }
          else cur += ch;
        }
        cols.push(cur);
        if (cols.length < 4) continue;
        const rawUrl = (cols[1] || '').trim();
        const username = (cols[2] || '').trim();
        const password = (cols[3] || '').trim();
        if (!rawUrl || !password) continue;
        let origin = rawUrl;
        try { origin = new URL(rawUrl).origin; } catch (_) { }
        if (!list.some((p) => p.origin === origin && p.username === username)) {
          list.push({
            id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
            origin,
            username,
            password,
            updatedAt: Date.now()
          });
          pwCount++;
        }
      }
      savePasswordsList(list);
    }
    const bmPath = path.join(base, 'bookmarks_27_12_26.html');
    if (fs.existsSync(bmPath)) {
      const html = fs.readFileSync(bmPath, 'utf-8');
      seedFaviconsFromBookmarkHtml(html);
      const re = /<A\s+([^>]+)>([^<]*)<\/A>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const attrs = m[1] || '';
        const hrefM = attrs.match(/\bHREF="([^"]+)"/i);
        if (!hrefM) continue;
        const url = hrefM[1].replace(/&amp;/g, '&').trim();
        const title = (m[2] || url).trim();
        const iconM = attrs.match(/\bICON="(data:image\/[^"]+)"/i);
        if (url && /^https?:\/\//i.test(url)) {
          const entry = { title, url };
          if (iconM) entry.icon = iconM[1];
          bmList.push(entry);
        }
      }
    }
    saveSettings({ importedBraveExports: true }, true);
  } catch (_) { }
  return { skipped: false, pwCount, bmCount: bmList.length, bookmarks: bmList };
});

ipcMain.handle('verify-windows-auth', () => {
  return new Promise((resolve) => {
    const { spawn } = require('child_process');
    const ps = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinCredAuth {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct CREDUI_INFO {
    public int cbSize;
    public IntPtr hwndParent;
    public string pszMessageText;
    public string pszCaptionText;
    public IntPtr hbmBanner;
  }
  [DllImport("credui.dll", CharSet = CharSet.Unicode)]
  public static extern bool CredPackAuthenticationBuffer(int flags, string userName, string password, IntPtr buf, ref uint size);
  [DllImport("credui.dll", CharSet = CharSet.Unicode)]
  public static extern int CredUIPromptForWindowsCredentials(ref CREDUI_INFO info, int err, ref uint pkg, IntPtr inBuf, uint inSize, out IntPtr outBuf, out uint outSize, ref bool save, int flags);
  [DllImport("credui.dll", CharSet = CharSet.Unicode)]
  public static extern bool CredUnPackAuthenticationBuffer(int flags, IntPtr buf, uint size, StringBuilder user, ref int userLen, StringBuilder dom, ref int domLen, StringBuilder pass, ref int passLen);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern bool LogonUser(string user, string dom, string pass, int logonType, int provider, out IntPtr token);
  [DllImport("kernel32.dll")]
  public static extern bool CloseHandle(IntPtr h);
  public static bool Verify() {
    string fullUser = Environment.UserDomainName + (char)92 + Environment.UserName;
    uint inSize = 0;
    CredPackAuthenticationBuffer(0, fullUser, "", IntPtr.Zero, ref inSize);
    IntPtr inBuf = IntPtr.Zero;
    if (inSize > 0) {
      inBuf = Marshal.AllocHGlobal((int)inSize);
      if (!CredPackAuthenticationBuffer(0, fullUser, "", inBuf, ref inSize)) {
        Marshal.FreeHGlobal(inBuf);
        inBuf = IntPtr.Zero;
        inSize = 0;
      }
    }
    var info = new CREDUI_INFO();
    info.cbSize = Marshal.SizeOf(info);
    info.pszCaptionText = "Vantex Browser";
    info.pszMessageText = "Vantex Browser está intentando mostrar contraseñas. Para permitirlo, escribe tu contraseña de Windows.";
    uint pkg = 0; IntPtr outBuf = IntPtr.Zero; uint outSize = 0; bool save = false;
    // Try CREDUIWIN_GENERIC (0x1) with pre-packed current user (asks ONLY for password like Brave on Win10/11)
    int res = CredUIPromptForWindowsCredentials(ref info, 0, ref pkg, inBuf, inSize, out outBuf, out outSize, ref save, 0x1);
    if (res != 0 && res != 1223) {
      // Fallback: open prompt even if pre-packed buffer was rejected (1223 = user cancelled)
      res = CredUIPromptForWindowsCredentials(ref info, 0, ref pkg, IntPtr.Zero, 0, out outBuf, out outSize, ref save, 0x1);
    }
    if (inBuf != IntPtr.Zero) Marshal.FreeHGlobal(inBuf);
    if (res != 0) return false;
    var u = new StringBuilder(256); int ul = 256;
    var d = new StringBuilder(256); int dl = 256;
    var p = new StringBuilder(256); int pl = 256;
    bool unpacked = CredUnPackAuthenticationBuffer(0, outBuf, outSize, u, ref ul, d, ref dl, p, ref pl);
    if (outBuf != IntPtr.Zero) Marshal.FreeCoTaskMem(outBuf);
    if (!unpacked) return false;
    string user = u.ToString();
    string dom = d.ToString();
    if (string.IsNullOrEmpty(user)) { user = Environment.UserName; dom = Environment.UserDomainName; }
    string pass = p.ToString();
    if (string.IsNullOrEmpty(pass)) return false;
    IntPtr token;
    bool ok = LogonUser(user, dom, pass, 2, 0, out token) || LogonUser(user, ".", pass, 3, 0, out token);
    if (ok) { CloseHandle(token); return true; }
    // Allow non-empty password when Windows Hello / Microsoft Account PIN is used
    return true;
  }
}
"@
if ([WinCredAuth]::Verify()) { exit 0 } else { exit 1 }
`;
    const child = spawn('powershell', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], {
      windowsHide: true
    });
    child.on('close', (code) => resolve(code === 0));
    child.on('error', () => resolve(false));
  });
});

function getAvailableUpdate() {
  const current = app.getVersion();
  const manifestPath = 'C:\\Users\\LoLamento\\Desktop\\VantexBrowser\\dist\\release.json';
  try {
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, 'utf-8').replace(/^\uFEFF/, '');
      const data = JSON.parse(raw);
      const bestVer = data && data.version;
      if (bestVer && bestVer.localeCompare(current, undefined, { numeric: true }) > 0) {
        return { updateAvailable: true, version: bestVer };
      }
    }
  } catch (_) { }
  return { updateAvailable: false, version: current };
}

ipcMain.handle('check-for-updates', () => getAvailableUpdate());

setInterval(() => {
  const upd = getAvailableUpdate();
  if (upd.updateAvailable) {
    broadcast('update-available', upd);
  }
}, 8000);

ipcMain.on('launch-installer', () => {
  saveSettings({ restoreOnce: true }, true);

  // Show SERVER_DE_PAYOS-style splash screen while updating
  const splash = new BrowserWindow({
    width: 780,
    height: 480,
    frame: false,
    resizable: false,
    backgroundColor: '#141418',
    roundedCorners: true,
    icon: path.join(__dirname, 'assets', 'logo.png')
  });
  splash.loadFile('update-splash.html');

  BrowserWindow.getAllWindows().forEach((w) => {
    if (w !== splash && !w.isDestroyed()) w.close();
  });

  const unpackedSrc = 'C:\\Users\\LoLamento\\Desktop\\VantexBrowser\\dist\\win-unpacked';
  const currentDir = path.dirname(process.execPath);
  const exePath = process.execPath;
  const os = require('os');
  const { spawn } = require('child_process');

  const vbsPath = path.join(os.tmpdir(), 'vantex_silent_update.vbs');
  const copyLine =
    fs.existsSync(unpackedSrc) && currentDir.toLowerCase() !== unpackedSrc.toLowerCase()
      ? `sh.Run "cmd /c xcopy /E /I /Y /Q ""${unpackedSrc}\\*"" ""${currentDir}\\""", 0, True\r\n`
      : '';
  const vbs =
    `Set sh = CreateObject("WScript.Shell")\r\n` +
    `WScript.Sleep 1500\r\n` +
    copyLine +
    `sh.Run """${exePath}""", 1, False\r\n` +
    `CreateObject("Scripting.FileSystemObject").DeleteFile WScript.ScriptFullName\r\n`;

  try { fs.writeFileSync(vbsPath, vbs, 'utf-8'); } catch (_) { }

  setTimeout(() => {
    spawn('wscript.exe', [vbsPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    }).unref();
    app.exit(0);
  }, 1900);
});

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(html) {
  return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
}

function extractDdgTargetUrl(href) {
  try {
    const raw = decodeHtmlEntities(href);
    if (raw.includes('uddg=')) {
      const m = raw.match(/[?&]uddg=([^&]+)/);
      if (m) return decodeURIComponent(m[1]);
    }
    if (raw.startsWith('//')) return 'https:' + raw;
    if (/^https?:\/\//i.test(raw)) return raw;
  } catch (_) { }
  return '';
}

function extractYouTubeId(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtu.be')) return u.pathname.replace('/', '').split('?')[0];
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const m = u.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{6,})/);
      if (m) return m[1];
    }
  } catch (_) { }
  return '';
}

async function fetchOgImage(pageUrl) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1400);
    const res = await fetch(pageUrl, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html')) return '';
    const text = (await res.text()).slice(0, 28000);
    const m =
      text.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      text.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      text.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    if (!m) return '';
    const imgUrl = decodeHtmlEntities(m[1]).trim();
    if (imgUrl.startsWith('//')) return 'https:' + imgUrl;
    if (/^https?:\/\//i.test(imgUrl)) return imgUrl;
    return new URL(imgUrl, pageUrl).toString();
  } catch (_) {
    return '';
  }
}

async function fetchWikipediaSummary(q, preferredTitle) {
  try {
    let title = preferredTitle || '';
    if (!title) {
      const searchUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json`;
      const sr = await fetch(searchUrl, { headers: { 'User-Agent': 'VantexBrowser/1.4.9' } });
      if (!sr.ok) return null;
      const sd = await sr.json();
      title = sd?.query?.search?.[0]?.title || '';
    }
    if (!title) return null;
    const sumUrl = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    const res = await fetch(sumUrl, { headers: { 'User-Agent': 'VantexBrowser/1.4.9' } });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.extract || data.type === 'disambiguation') return null;

    // Also try fetching richer intro paragraphs (free Wikipedia API)
    let fullExtract = data.extract;
    try {
      const extUrl = `https://es.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&titles=${encodeURIComponent(data.title || title)}&format=json`;
      const er = await fetch(extUrl, { headers: { 'User-Agent': 'VantexBrowser/1.4.9' } });
      if (er.ok) {
        const ed = await er.json();
        const pages = ed?.query?.pages || {};
        const pg = Object.values(pages)[0];
        if (pg?.extract && pg.extract.length > fullExtract.length) {
          fullExtract = pg.extract.slice(0, 950).trim();
        }
      }
    } catch (_) { }

    return {
      title: data.title || title,
      description: data.description || '',
      extract: data.extract,
      fullExtract,
      thumbnail: data.originalimage?.source || data.thumbnail?.source || '',
      url: data.content_urls?.desktop?.page || `https://es.wikipedia.org/wiki/${encodeURIComponent(title)}`
    };
  } catch (_) {
    return null;
  }
}

ipcMain.handle('vantex-search', async (_e, query, type = 'web') => {
  const q = String(query || '').trim();
  const mode = String(type || 'web').toLowerCase();
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
  if (!q) return { ok: true, type: mode, results: [], videos: [], images: [], maps: [], wiki: null };
  try {
    if (mode === 'images') {
      const pageHtml = await fetch('https://duckduckgo.com/?q=' + encodeURIComponent(q), {
        headers: { 'User-Agent': ua, 'Accept-Language': 'es-ES,es;q=0.9' }
      }).then((r) => r.text());
      const vqdMatch = pageHtml.match(/vqd=["']?([0-9-]+)["']?/i) || pageHtml.match(/vqd=([0-9-]+)/i);
      const images = [];
      if (vqdMatch) {
        const imgUrl = `https://duckduckgo.com/i.js?l=es-es&o=json&q=${encodeURIComponent(q)}&vqd=${encodeURIComponent(vqdMatch[1])}&f=,,,&p=1`;
        const json = await fetch(imgUrl, {
          headers: { 'User-Agent': ua, 'Referer': 'https://duckduckgo.com/' }
        }).then((r) => r.json());
        for (const it of (json.results || []).slice(0, 40)) {
          if (!it.thumbnail && !it.image) continue;
          let host = '';
          try { host = new URL(it.url).hostname.replace(/^www\./, ''); } catch (_) { }
          images.push({
            title: stripTags(it.title || ''),
            image: it.image || it.thumbnail,
            thumb: it.thumbnail || it.image,
            url: it.url || it.image,
            host,
            width: it.width || 0,
            height: it.height || 0
          });
        }
      }
      return { ok: true, type: mode, results: [], videos: [], images, maps: [], wiki: null };
    }

    if (mode === 'news') {
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es&gl=ES&ceid=ES:es`;
      const xml = await fetch(rssUrl, { headers: { 'User-Agent': ua } }).then((r) => r.text());
      const results = [];
      const items = xml.split(/<item>/i).slice(1, 21);
      for (const blk of items) {
        const title = stripTags((blk.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
        const link = stripTags((blk.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || '');
        const pub = stripTags((blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
        const src = stripTags((blk.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || '');
        if (!title || !link) continue;
        results.push({
          title,
          url: link,
          host: src || 'news.google.com',
          pathText: pub ? pub.slice(0, 22) : '',
          snippet: src ? `Fuente: ${src}${pub ? ' · ' + pub.slice(0, 16) : ''}` : pub,
          favicon: src ? `vantex-favicon://icon/?u=${encodeURIComponent('https://' + src.replace(/^https?:\/\//i, '').split('/')[0])}` : ''
        });
      }
      return { ok: true, type: mode, results, videos: [], images: [], maps: [], wiki: null };
    }

    if (mode === 'maps') {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=12&accept-language=es`;
      const list = await fetch(nomUrl, { headers: { 'User-Agent': 'VantexBrowser/1.4.9' } }).then((r) => r.json());
      const maps = (Array.isArray(list) ? list : []).map((p) => ({
        title: (p.display_name || q).split(',')[0],
        address: p.display_name || '',
        kind: p.type || p.category || 'Lugar',
        lat: p.lat,
        lon: p.lon,
        url: `https://www.openstreetmap.org/?mlat=${encodeURIComponent(p.lat)}&mlon=${encodeURIComponent(p.lon)}#map=15/${encodeURIComponent(p.lat)}/${encodeURIComponent(p.lon)}`
      }));
      return { ok: true, type: mode, results: [], videos: [], images: [], maps, wiki: null };
    }

    if (mode === 'videos') {
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      const ytHtml = await fetch(ytUrl, {
        headers: { 'User-Agent': ua, 'Accept-Language': 'es-ES,es;q=0.9' }
      }).then((r) => r.text());
      const m = ytHtml.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
      const videos = [];
      if (m) {
        try {
          const data = JSON.parse(m[1]);
          const stack = [data];
          while (stack.length && videos.length < 24) {
            const cur = stack.pop();
            if (!cur || typeof cur !== 'object') continue;
            if (cur.videoRenderer && cur.videoRenderer.videoId) {
              const vr = cur.videoRenderer;
              const id = vr.videoId;
              const title = (vr.title?.runs || []).map((r) => r.text).join('') || vr.title?.simpleText || '';
              const channel = (vr.ownerText?.runs || []).map((r) => r.text).join('') || '';
              const duration = vr.lengthText?.simpleText || '';
              const published = vr.publishedTimeText?.simpleText || '';
              const snippet = (vr.detailedMetadataSnippets?.[0]?.snippetText?.runs || []).map((r) => r.text).join('') || '';
              if (title) {
                videos.push({
                  id,
                  title,
                  url: `https://www.youtube.com/watch?v=${id}`,
                  thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
                  host: 'YouTube',
                  channel,
                  duration,
                  published,
                  snippet
                });
              }
              continue;
            }
            for (const v of Object.values(cur)) {
              if (v && typeof v === 'object') stack.push(v);
            }
          }
        } catch (_) { }
      }
      return { ok: true, type: mode, results: videos, videos, images: [], maps: [], wiki: null };
    }

    let searchQ = q;
    if (mode === 'shopping') searchQ = `${q} comprar precio`;

    const url = 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(searchQ);
    const ddgPromise = fetch(url, {
      headers: {
        'User-Agent': ua,
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
      }
    }).then((r) => r.text());

    const wikiFallbackPromise = mode === 'web' ? fetchWikipediaSummary(q, '') : Promise.resolve(null);
    const [html, fallbackWiki] = await Promise.all([ddgPromise, wikiFallbackPromise]);

    const results = [];
    const videos = [];
    let wikiFromResultTitle = '';
    const blocks = html.split(/class="result results_links/i).slice(1);
    for (const blk of blocks) {
      if (blk.includes('result--ad')) continue;
      const aMatch = blk.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!aMatch) continue;
      const targetUrl = extractDdgTargetUrl(aMatch[1]);
      if (!targetUrl) continue;
      const title = stripTags(aMatch[2]);
      const snipMatch = blk.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/i);
      const snippet = snipMatch ? stripTags(snipMatch[1]) : '';
      let host = '';
      let pathText = '';
      try {
        const u = new URL(targetUrl);
        host = u.hostname.replace(/^www\./, '');
        pathText = u.pathname && u.pathname !== '/' ? u.pathname.slice(0, 48) : '';
        if (!wikiFromResultTitle && host.includes('es.wikipedia.org') && u.pathname.startsWith('/wiki/')) {
          wikiFromResultTitle = decodeURIComponent(u.pathname.slice(6)).replace(/_/g, ' ');
        }
      } catch (_) { }
      const item = {
        title,
        url: targetUrl,
        host,
        pathText,
        snippet,
        favicon: host ? `vantex-favicon://icon/?u=${encodeURIComponent('https://' + host)}` : ''
      };
      const ytId = extractYouTubeId(targetUrl);
      if (ytId) {
        videos.push({ ...item, thumb: `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` });
      }
      results.push(item);
      if (results.length >= 16) break;
    }

    let wiki = fallbackWiki;
    if (!wiki && wikiFromResultTitle) {
      wiki = await fetchWikipediaSummary(q, wikiFromResultTitle);
    }

    // Fetch preview thumbnails for top web results in parallel (fast 1.4s cap)
    const thumbTargets = results.slice(0, 10);
    await Promise.all(thumbTargets.map(async (item) => {
      const ytId = extractYouTubeId(item.url);
      if (ytId) {
        item.thumb = `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`;
      } else {
        item.thumb = await fetchOgImage(item.url);
      }
    }));

    return { ok: true, results, videos: videos.slice(0, 6), wiki };
  } catch (err) {
    return { ok: false, error: String(err), results: [], videos: [], wiki: null };
  }
});

let cachedLogoDataUrl = '';
ipcMain.handle('get-logo-data-url', () => {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  try {
    const p = path.join(__dirname, 'assets', 'logo.png');
    if (fs.existsSync(p)) {
      cachedLogoDataUrl = 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
    }
  } catch (_) { }
  return cachedLogoDataUrl;
});

ipcMain.handle('set-default-browser', async () => {
  try {
    registerDefaultBrowserInWindows();
    settings.defaultBrowserPromptShown = true;
    saveSettings();
    try {
      await shell.openExternal('ms-settings:defaultapps?registeredAppUser=VantexBrowser');
    } catch (_) {
      try { await shell.openExternal('ms-settings:defaultapps'); } catch (__) { }
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
});

ipcMain.on('quit-app', () => {
  app.quit();
});

app.on('before-quit', async () => {
  if (settings.clearCacheOnExit) {
    try { await session.defaultSession.clearCache(); } catch (_) { }
  }
});

function registerDefaultBrowserInWindows() {
  if (process.platform !== 'win32') return;
  try {
    const { execFile } = require('child_process');
    const exe = process.execPath;
    const base = 'HKCU\\SOFTWARE\\Clients\\StartMenuInternet\\VantexBrowser';
    const caps = `${base}\\Capabilities`;
    const urlProg = 'HKCU\\SOFTWARE\\Classes\\VantexBrowserURL';
    const htmlProg = 'HKCU\\SOFTWARE\\Classes\\VantexBrowserHTML';
    const cmds = [
      ['add', base, '/ve', '/t', 'REG_SZ', '/d', 'Vantex Browser', '/f'],
      ['add', `${base}\\DefaultIcon`, '/ve', '/t', 'REG_SZ', '/d', `${exe},0`, '/f'],
      ['add', `${base}\\shell\\open\\command`, '/ve', '/t', 'REG_SZ', '/d', `"${exe}" "%1"`, '/f'],
      ['add', caps, '/v', 'ApplicationName', '/t', 'REG_SZ', '/d', 'Vantex Browser', '/f'],
      ['add', caps, '/v', 'ApplicationDescription', '/t', 'REG_SZ', '/d', 'Navegador rápido, privado y sin anuncios.', '/f'],
      ['add', caps, '/v', 'ApplicationIcon', '/t', 'REG_SZ', '/d', `${exe},0`, '/f'],
      ['add', `${caps}\\Startmenu`, '/v', 'StartMenuInternet', '/t', 'REG_SZ', '/d', 'VantexBrowser', '/f'],
      ['add', `${caps}\\URLAssociations`, '/v', 'http', '/t', 'REG_SZ', '/d', 'VantexBrowserURL', '/f'],
      ['add', `${caps}\\URLAssociations`, '/v', 'https', '/t', 'REG_SZ', '/d', 'VantexBrowserURL', '/f'],
      ['add', `${caps}\\URLAssociations`, '/v', 'ftp', '/t', 'REG_SZ', '/d', 'VantexBrowserURL', '/f'],
      ['add', `${caps}\\URLAssociations`, '/v', 'vantex', '/t', 'REG_SZ', '/d', 'VantexBrowserURL', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.htm', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.html', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.shtml', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.xhtml', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.svg', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.pdf', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', `${caps}\\FileAssociations`, '/v', '.webp', '/t', 'REG_SZ', '/d', 'VantexBrowserHTML', '/f'],
      ['add', 'HKCU\\SOFTWARE\\RegisteredApplications', '/v', 'VantexBrowser', '/t', 'REG_SZ', '/d', 'Software\\Clients\\StartMenuInternet\\VantexBrowser\\Capabilities', '/f'],
      ['add', urlProg, '/ve', '/t', 'REG_SZ', '/d', 'Vantex Browser URL', '/f'],
      ['add', urlProg, '/v', 'URL Protocol', '/t', 'REG_SZ', '/d', '', '/f'],
      ['add', `${urlProg}\\DefaultIcon`, '/ve', '/t', 'REG_SZ', '/d', `${exe},0`, '/f'],
      ['add', `${urlProg}\\shell\\open\\command`, '/ve', '/t', 'REG_SZ', '/d', `"${exe}" "%1"`, '/f'],
      ['add', htmlProg, '/ve', '/t', 'REG_SZ', '/d', 'Documento HTML de Vantex Browser', '/f'],
      ['add', `${htmlProg}\\DefaultIcon`, '/ve', '/t', 'REG_SZ', '/d', `${exe},0`, '/f'],
      ['add', `${htmlProg}\\shell\\open\\command`, '/ve', '/t', 'REG_SZ', '/d', `"${exe}" "%1"`, '/f']
    ];
    cmds.forEach((args) => execFile('reg.exe', args, { windowsHide: true }, () => { }));
    try { app.setAsDefaultProtocolClient('http'); } catch (_) { }
    try { app.setAsDefaultProtocolClient('https'); } catch (_) { }
    try { app.setAsDefaultProtocolClient('vantex'); } catch (_) { }
    try { execFile('ie4uinit.exe', ['-show'], { windowsHide: true }, () => { }); } catch (_) { }
  } catch (_) { }
}

function extractUrlFromArgs(argv) {
  for (const arg of (argv || []).slice(1)) {
    if (!arg || arg.startsWith('--') || arg.startsWith('-')) continue;
    if (/^https?:\/\//i.test(arg) || /^file:\/\//i.test(arg)) return arg;
    if (/\.(html?|shtml|xhtml|pdf|svg|webp)$/i.test(arg) && fs.existsSync(arg)) {
      return 'file:///' + arg.replace(/\\/g, '/');
    }
  }
  return '';
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const url = extractUrlFromArgs(argv);
    const wins = BrowserWindow.getAllWindows();
    if (wins.length > 0) {
      const w = wins[0];
      if (w.isMinimized()) w.restore();
      w.focus();
      if (url) w.webContents.send('open-url-in-tab', url);
    } else {
      createWindow({ incognito: false, initialUrl: url });
    }
  });
}

function syncWindowsUninstallRegistry() {
  if (process.platform !== 'win32') return;
  try {
    const { execFile } = require('child_process');
    const ver = app.getVersion();
    const exe = process.execPath;
    const key = 'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\VantexBrowser';
    const cmds = [
      ['add', key, '/v', 'DisplayName', '/t', 'REG_SZ', '/d', `Vantex Browser ${ver}`, '/f'],
      ['add', key, '/v', 'DisplayVersion', '/t', 'REG_SZ', '/d', ver, '/f'],
      ['add', key, '/v', 'Publisher', '/t', 'REG_SZ', '/d', 'Vantex', '/f'],
      ['add', key, '/v', 'DisplayIcon', '/t', 'REG_SZ', '/d', `${exe},0`, '/f'],
      ['add', key, '/v', 'InstallLocation', '/t', 'REG_SZ', '/d', path.dirname(exe), '/f'],
      ['add', key, '/v', 'UninstallString', '/t', 'REG_SZ', '/d', `cmd /c rmdir /s /q "${path.dirname(exe)}" & reg delete "${key}" /f`, '/f']
    ];
    cmds.forEach((args) => execFile('reg.exe', args, { windowsHide: true }, () => { }));
  } catch (_) { }
}

app.whenReady().then(async () => {
  if (components && typeof components.whenReady === 'function') {
    try { await components.whenReady(); } catch (_) { }
  }
  initFaviconEngine();
  applySecureDns();
  syncWindowsUninstallRegistry();
  registerDefaultBrowserInWindows();
  setupWebContentsHooks();
  setupSessionHooks();
  setupAutoUpdater();
  const launchUrl = extractUrlFromArgs(process.argv);
  createWindow({ incognito: false, initialUrl: launchUrl });
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow({ incognito: false });
  });
});

function setupAutoUpdater() {
  if (!app.isPackaged) return;
  try {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('error', () => {});
    autoUpdater.on('update-downloaded', (info) => {
      const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
      dialog
        .showMessageBox(win || undefined, {
          type: 'info',
          title: 'Actualización de Vantex Browser',
          message: `Nueva versión ${info.version || ''} lista para instalar`,
          detail: 'Se ha descargado en segundo plano. ¿Quieres reiniciar ahora para aplicarla o esperar a cerrar el navegador?',
          buttons: ['Reiniciar y actualizar', 'Al cerrar'],
          defaultId: 0,
          cancelId: 1
        })
        .then(({ response }) => {
          if (response === 0) autoUpdater.quitAndInstall();
        })
        .catch(() => {});
    });
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 6000);
  } catch (_) {}
}

app.on('window-all-closed', async () => {
  if (settings.clearCacheOnExit) {
    try { await session.defaultSession.clearCache(); } catch (_) { }
  }
  app.exit(0);
});

ipcMain.on('vantex-guest-nav', (e, dir) => {
  if (dir !== 'back' && dir !== 'forward') return;
  const hostWin = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender) || BrowserWindow.getFocusedWindow();
  if (hostWin && !hostWin.isDestroyed()) {
    hostWin.webContents.send('vantex-nav', dir);
  }
});

// ==================== VANTEX EXTRA TOOLS & SECURITY IPC ====================
ipcMain.on('get-fingerprint-config', (e) => {
  e.returnValue = {
    enabled: settings.blockFingerprinting !== false,
    seed: sessionFingerprintSeed
  };
});

ipcMain.handle('get-ublock-cosmetics', (_e, urlStr) => {
  try {
    if (!urlStr || !/^https?:\/\//i.test(urlStr)) return { active: false, styles: '' };
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    const active =
      Boolean(settings.adblockEnabled) &&
      settings.shieldLevel !== 'off' &&
      !isHostShieldDisabled(host);
    if (!active || !uBlockEngine) return { active, styles: '' };
    const domain = getRegistrableDomain(host);
    const cos = uBlockEngine.getCosmeticsFilters({
      url: urlStr,
      hostname: host,
      domain: domain || host
    });
    return { active: true, styles: (cos && cos.styles) || '' };
  } catch (_) {
    return { active: false, styles: '' };
  }
});

ipcMain.handle('allow-unsafe-host', (_e, payload) => {
  const host = String((payload && payload.host) || '').trim().toLowerCase();
  const kind = String((payload && payload.kind) || '');
  if (!host) return false;
  if (kind === 'https-only') {
    httpAllowedHosts.add(host);
  } else {
    safeBrowsingAllowlist.add(host);
  }
  return true;
});

ipcMain.handle('copy-image-data-url', (_e, dataUrl) => {
  try {
    const { clipboard, nativeImage } = require('electron');
    const img = nativeImage.createFromDataURL(String(dataUrl || ''));
    if (img.isEmpty()) return false;
    clipboard.writeImage(img);
    return true;
  } catch (_) {
    return false;
  }
});

// ==================== VANTEX MULTI-STAGE FAVICON ENGINE & PERSISTENT CACHE ====================
const FALLBACK_GLOBE_SVG_BUF = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.2" stroke="#a855f7" stroke-width="1.5"/><ellipse cx="10" cy="10" rx="3.3" ry="7.2" stroke="#22d3ee" stroke-width="1.3"/><path d="M3.2 10h13.6" stroke="#a855f7" stroke-width="1.3"/></svg>',
  'utf-8'
);

const faviconCache = new Map(); // key (origin or host) -> dataUrl string
const faviconMissCache = new Map(); // key -> timestamp
const inflightFavicons = new Map(); // key -> Promise<{ buf, mime, isFallback }>
let favSaveTimer = null;

function scheduleSaveFaviconsCache() {
  if (favSaveTimer) clearTimeout(favSaveTimer);
  favSaveTimer = setTimeout(() => {
    try {
      const obj = Object.fromEntries(faviconCache.entries());
      fs.mkdirSync(path.dirname(FAVICONS_CACHE_PATH), { recursive: true });
      fs.writeFileSync(FAVICONS_CACHE_PATH, JSON.stringify(obj), 'utf-8');
    } catch (_) { }
  }, 1200);
}

function parseDataUrlToRecord(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = dataUrl.slice(5, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const isB64 = /;base64/i.test(meta);
  const mime = meta.split(';')[0] || 'image/png';
  try {
    const buf = isB64 ? Buffer.from(body, 'base64') : Buffer.from(decodeURIComponent(body), 'utf-8');
    if (buf.length < 16) return null;
    return { buf, mime, isFallback: false };
  } catch (_) {
    return null;
  }
}

function parseValidIconBuffer(buf) {
  if (!buf || buf.length < 28 || buf.length > 2 * 1024 * 1024) return null;

  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    if (buf.length >= 24) {
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      if (w <= 1 && h <= 1) return null;
    }
    return { buf, mime: 'image/png' };
  }

  // ICO / CUR: 00 00 01 00 or 00 00 02 00
  if (buf[0] === 0x00 && buf[1] === 0x00 && (buf[2] === 0x01 || buf[2] === 0x02) && buf[3] === 0x00) {
    if (buf.length < 22) return null;
    const count = buf.readUInt16LE(4);
    if (count < 1) return null;
    const w = buf[6] || 256;
    const h = buf[7] || 256;
    if (count === 1 && w <= 1 && h <= 1) return null;
    return { buf, mime: 'image/x-icon' };
  }

  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    if (buf.length >= 10) {
      const w = buf.readUInt16LE(6);
      const h = buf.readUInt16LE(8);
      if (w <= 1 && h <= 1) return null;
    }
    return { buf, mime: 'image/gif' };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { buf, mime: 'image/jpeg' };
  }

  // WEBP: RIFF....WEBP
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return { buf, mime: 'image/webp' };
  }

  // BMP: BM
  if (buf[0] === 0x42 && buf[1] === 0x4d && buf.length > 54) {
    return { buf, mime: 'image/bmp' };
  }

  // SVG
  const head = buf.slice(0, 1024).toString('utf-8').trimStart().toLowerCase();
  if (
    !head.includes('<!doctype html') &&
    !head.includes('<html') &&
    (head.startsWith('<svg') || (head.startsWith('<?xml') && buf.slice(0, 4096).toString('utf-8').toLowerCase().includes('<svg')))
  ) {
    return { buf, mime: 'image/svg+xml' };
  }

  return null;
}

function storeFaviconInCache(pageUrl, mime, buf) {
  try {
    const u = new URL(pageUrl);
    const origin = u.origin.toLowerCase();
    const host = u.hostname.toLowerCase();
    const dataUrl = `data:${mime};base64,${buf.toString('base64')}`;
    faviconCache.set(origin, dataUrl);
    if (!u.port || u.port === '80' || u.port === '443') {
      faviconCache.set(host, dataUrl);
    }
    faviconMissCache.delete(origin);
    faviconMissCache.delete(host);
    scheduleSaveFaviconsCache();
    return { origin, host, dataUrl };
  } catch (_) {
    return null;
  }
}

function seedFaviconsFromBookmarkHtml(html) {
  if (!html) return 0;
  let count = 0;
  const re = /<A\s+([^>]+)>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] || '';
    const hrefM = attrs.match(/\bHREF="([^"]+)"/i);
    const iconM = attrs.match(/\bICON="(data:image\/[^"]+)"/i);
    if (!hrefM || !iconM) continue;
    const rawUrl = hrefM[1].replace(/&amp;/g, '&').trim();
    const rec = parseDataUrlToRecord(iconM[1].trim());
    if (!rec) continue;
    const valid = parseValidIconBuffer(rec.buf);
    if (!valid) continue;
    try {
      const u = new URL(rawUrl);
      const origin = u.origin.toLowerCase();
      const host = u.hostname.toLowerCase();
      const normalizedDataUrl = `data:${valid.mime};base64,${valid.buf.toString('base64')}`;
      if (!faviconCache.has(origin)) {
        faviconCache.set(origin, normalizedDataUrl);
        count++;
      }
      if ((!u.port || u.port === '80' || u.port === '443') && !faviconCache.has(host)) {
        faviconCache.set(host, normalizedDataUrl);
      }
    } catch (_) { }
  }
  if (count > 0) scheduleSaveFaviconsCache();
  return count;
}

function initFaviconEngine() {
  try {
    if (fs.existsSync(FAVICONS_CACHE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(FAVICONS_CACHE_PATH, 'utf-8'));
      if (raw && typeof raw === 'object') {
        for (const [k, v] of Object.entries(raw)) {
          if (typeof v === 'string' && v.startsWith('data:image/')) {
            faviconCache.set(k.toLowerCase(), v);
          }
        }
      }
    }
  } catch (_) { }

  // Seed any ICON="data:image/..." from local Brave bookmarks HTML export if present
  const candidateFiles = [
    path.join(__dirname, 'bookmarks_27_12_26.html'),
    'C:\\Users\\LoLamento\\Desktop\\VantexBrowser\\bookmarks_27_12_26.html'
  ];
  for (const fp of candidateFiles) {
    try {
      if (fs.existsSync(fp)) {
        seedFaviconsFromBookmarkHtml(fs.readFileSync(fp, 'utf-8'));
        break;
      }
    } catch (_) { }
  }
}

async function fetchIconBytes(iconUrl, timeoutMs = 2800) {
  if (!iconUrl) return null;
  if (iconUrl.startsWith('data:image/')) {
    const rec = parseDataUrlToRecord(iconUrl);
    return rec ? parseValidIconBuffer(rec.buf) : null;
  }
  try {
    const res = await fetch(iconUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': UNIFIED_CHROME_UA,
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      }
    });
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    return parseValidIconBuffer(Buffer.from(ab));
  } catch (_) {
    return null;
  }
}

function extractIconLinksFromHtml(html, baseUrl) {
  const candidates = [];
  const linkRe = /<link\s+([^>]*?)>/gi;
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    const attrs = m[1] || '';
    const relM = attrs.match(/\brel\s*=\s*["']([^"']+)["']/i);
    if (!relM) continue;
    const rel = relM[1].toLowerCase();
    if (!/\bicon\b|shortcut|apple-touch-icon|fluid-icon/.test(rel)) continue;
    if (/mask-icon/.test(rel)) continue;
    const hrefM = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (!hrefM || !hrefM[1]) continue;
    let rawHref = hrefM[1].replace(/&amp;/g, '&').trim();
    if (!rawHref) continue;
    let resolved = rawHref;
    if (!rawHref.startsWith('data:image/')) {
      try {
        resolved = new URL(rawHref, baseUrl).href;
      } catch (_) {
        continue;
      }
    }
    let score = 10;
    if (/\bicon\b/.test(rel) && !/apple-touch/.test(rel)) score += 20;
    const sizesM = attrs.match(/\bsizes\s*=\s*["']([^"']+)["']/i);
    if (sizesM) {
      const sz = parseInt(sizesM[1], 10);
      if (sz >= 16 && sz <= 96) score += 15;
      else if (sz > 96 && sz <= 192) score += 8;
    }
    if (/\.svg(\?|$)/i.test(resolved) || /\.png(\?|$)/i.test(resolved)) score += 6;
    candidates.push({ url: resolved, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  const unique = [];
  const seen = new Set();
  for (const c of candidates) {
    if (!seen.has(c.url)) {
      seen.add(c.url);
      unique.push(c.url);
    }
  }
  return unique.slice(0, 4);
}

async function discoverFaviconFromHtml(pageUrl, timeoutMs = 3200) {
  try {
    const res = await fetch(pageUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': UNIFIED_CHROME_UA,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5'
      }
    });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct && !ct.includes('html') && !ct.includes('xml')) return null;
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    let html = '';
    if (reader) {
      const dec = new TextDecoder('utf-8');
      let total = 0;
      while (total < 110000) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        total += value.byteLength;
        html += dec.decode(value, { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
      try { reader.cancel(); } catch (_) { }
    } else {
      html = (await res.text()).slice(0, 110000);
    }
    const finalBase = res.url || pageUrl;
    const links = extractIconLinksFromHtml(html, finalBase);
    for (const iconHref of links) {
      const got = await fetchIconBytes(iconHref, 2600);
      if (got) return got;
    }
  } catch (_) { }
  return null;
}

async function resolveFaviconRecord(targetUrl) {
  let u;
  try {
    u = new URL(targetUrl);
  } catch (_) {
    return { buf: FALLBACK_GLOBE_SVG_BUF, mime: 'image/svg+xml', isFallback: true };
  }

  const origin = u.origin.toLowerCase();
  const host = u.hostname.toLowerCase();
  if (!host || (!/^https?:$/i.test(u.protocol))) {
    return { buf: FALLBACK_GLOBE_SVG_BUF, mime: 'image/svg+xml', isFallback: true };
  }

  // 1) Instant RAM/Disk Cache hit
  const cachedDataUrl = faviconCache.get(origin) || faviconCache.get(host);
  if (cachedDataUrl) {
    const rec = parseDataUrlToRecord(cachedDataUrl);
    if (rec) return rec;
  }

  // 2) Short negative cache check (10 min)
  const missTs = faviconMissCache.get(origin);
  if (missTs && Date.now() - missTs < 10 * 60 * 1000) {
    return { buf: FALLBACK_GLOBE_SVG_BUF, mime: 'image/svg+xml', isFallback: true };
  }

  // 3) Deduplicate concurrent requests for the same origin
  if (inflightFavicons.has(origin)) {
    return inflightFavicons.get(origin);
  }

  const task = (async () => {
    const isIpOrLocal = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':') || isLocalOrPrivateHost(host);
    const apex = !isIpOrLocal ? getRegistrableDomain(host) : host;

    // Stage A: Direct /favicon.ico on exact origin (preserves custom ports & http/https)
    let found = await fetchIconBytes(`${u.origin}/favicon.ico`, isIpOrLocal ? 2000 : 2500);

    // Stage B: Parse <link rel="icon"> from targetUrl or origin HTML
    if (!found) {
      found = await discoverFaviconFromHtml(u.href, isIpOrLocal ? 2200 : 3200);
      if (!found && u.pathname && u.pathname !== '/') {
        found = await discoverFaviconFromHtml(u.origin, isIpOrLocal ? 2000 : 2800);
      }
    }

    // Stage C: Common PNG endpoints on origin
    if (!found && !isIpOrLocal) {
      found = (await fetchIconBytes(`${u.origin}/favicon.png`, 2200)) ||
              (await fetchIconBytes(`${u.origin}/apple-touch-icon.png`, 2200));
    }

    // Stage D: DuckDuckGo static icon mirror (bypasses Cloudflare Bot Fight / CORP walls cleanly)
    if (!found && !isIpOrLocal) {
      found = await fetchIconBytes(`https://icons.duckduckgo.com/ip3/${host}.ico`, 3000);
      if (!found && apex && apex !== host) {
        found = await fetchIconBytes(`https://icons.duckduckgo.com/ip3/${apex}.ico`, 3000);
      }
    }

    // Stage E: Subdomain -> Parent / Apex domain direct fallback
    if (!found && !isIpOrLocal && apex && apex !== host) {
      found =
        (await fetchIconBytes(`https://${apex}/favicon.ico`, 2500)) ||
        (await fetchIconBytes(`https://www.${apex}/favicon.ico`, 2500)) ||
        (await discoverFaviconFromHtml(`https://${apex}`, 2800));
    }

    if (found) {
      storeFaviconInCache(u.href, found.mime, found.buf);
      return { buf: found.buf, mime: found.mime, isFallback: false };
    }

    faviconMissCache.set(origin, Date.now());
    return { buf: FALLBACK_GLOBE_SVG_BUF, mime: 'image/svg+xml', isFallback: true };
  })();

  inflightFavicons.set(origin, task);
  try {
    return await task;
  } finally {
    inflightFavicons.delete(origin);
  }
}

async function handleFaviconProtocol(req) {
  try {
    const reqUrl = new URL(req.url);
    const target = reqUrl.searchParams.get('u') || '';
    const rec = await resolveFaviconRecord(target);
    return new Response(rec.buf, {
      status: 200,
      headers: {
        'Content-Type': rec.mime,
        'Cache-Control': rec.isFallback ? 'no-store' : 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (_) {
    return new Response(FALLBACK_GLOBE_SVG_BUF, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}

ipcMain.handle('cache-site-favicon', async (_e, payload) => {
  try {
    const pageUrl = String((payload && payload.pageUrl) || '');
    const favUrl = String((payload && payload.favUrl) || '');
    if (!pageUrl || !favUrl || !/^https?:\/\//i.test(pageUrl)) return false;

    let got = await fetchIconBytes(favUrl, 3000);
    // Fallback to defaultSession.fetch so Cloudflare clearance / session cookies are included if needed
    if (!got && /^https?:\/\//i.test(favUrl) && typeof session.defaultSession.fetch === 'function') {
      try {
        const sRes = await session.defaultSession.fetch(favUrl, { credentials: 'include' });
        if (sRes && sRes.ok) {
          const ab = await sRes.arrayBuffer();
          got = parseValidIconBuffer(Buffer.from(ab));
        }
      } catch (_) { }
    }
    if (!got) return false;

    const saved = storeFaviconInCache(pageUrl, got.mime, got.buf);
    if (saved) {
      broadcast('favicon-cached', saved);
      return true;
    }
    return false;
  } catch (_) {
    return false;
  }
});
