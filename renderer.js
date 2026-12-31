const NEWTAB_URL = 'vantex://newtab';
const SEARCH_PREFIX = 'vantex://search?q=';
const params = new URLSearchParams(window.location.search);
const isIncognito = params.get('incognito') === '1';
const initialQueryUrl = params.get('initialUrl') || '';

const FALLBACK_GLOBE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.2" stroke="#a855f7" stroke-width="1.5"/><ellipse cx="10" cy="10" rx="3.3" ry="7.2" stroke="#22d3ee" stroke-width="1.3"/><path d="M3.2 10h13.6" stroke="#a855f7" stroke-width="1.3"/></svg>'
  );

const SEARCH_ENGINES = {
  vantex: { name: 'Vantex Search', url: SEARCH_PREFIX },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/do/search?q=' }
};

const BRAND_SVGS = {
  'youtube.com': `<svg viewBox="0 0 28 28" fill="none"><rect x="2" y="5.5" width="24" height="17" rx="5" fill="#FF0033"/><path d="M11.5 10.2L18 14l-6.5 3.8v-7.6Z" fill="#fff"/></svg>`,
  'google.com': `<svg viewBox="0 0 28 28"><path fill="#4285F4" d="M24.5 14.3c0-.8-.1-1.6-.2-2.3H14v4.5h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.8 3.3-8.2Z"/><path fill="#34A853" d="M14 25c3 0 5.5-1 7.3-2.6l-3.5-2.7c-1 .7-2.2 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H4.1v2.8A11 11 0 0 0 14 25Z"/><path fill="#FBBC05" d="M7.7 16.2a6.6 6.6 0 0 1 0-4.4V9H4.1a11 11 0 0 0 0 10l3.6-2.8Z"/><path fill="#EA4335" d="M14 7.3c1.6 0 3.1.6 4.2 1.7l3.1-3.1A10.9 10.9 0 0 0 14 3 11 11 0 0 0 4.1 9l3.6 2.8c.9-2.7 3.4-4.5 6.3-4.5Z"/></svg>`,
  'github.com': `<svg viewBox="0 0 28 28" fill="#ffffff"><path fill-rule="evenodd" clip-rule="evenodd" d="M14 3a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-1.86c-3.06.66-3.7-1.47-3.7-1.47-.5-1.27-1.22-1.6-1.22-1.6-1-.68.07-.67.07-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.2 3.2.91.1-.7.38-1.2.7-1.47-2.44-.28-5-1.22-5-5.43 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.22-2.57 5.15-5.02 5.42.4.34.75 1.01.75 2.04v3.02c0 .3.2.64.76.53A11 11 0 0 0 14 3Z"/></svg>`,
  'discord.com': `<svg viewBox="0 0 28 28" fill="none"><rect x="2" y="3" width="24" height="22" rx="6" fill="#5865F2"/><path d="M19.7 9.3a13 13 0 0 0-3.2-1l-.4.8a12 12 0 0 0-4.2 0l-.4-.8a13 13 0 0 0-3.2 1C6.3 12.3 5.7 15.2 6 18.1a13.2 13.2 0 0 0 4 2l.8-1.3c-.5-.2-.9-.4-1.3-.7l.3-.2a9.4 9.4 0 0 0 8.4 0l.3.2c-.4.3-.8.5-1.3.7l.8 1.3a13.2 13.2 0 0 0 4-2c.4-3.3-.5-6.2-2.3-8.8ZM11.3 16.3c-.8 0-1.4-.7-1.4-1.6 0-.9.6-1.6 1.4-1.6.8 0 1.4.7 1.4 1.6 0 .9-.6 1.6-1.4 1.6Zm5.4 0c-.8 0-1.4-.7-1.4-1.6 0-.9.6-1.6 1.4-1.6.8 0 1.4.7 1.4 1.6 0 .9-.6 1.6-1.4 1.6Z" fill="#fff"/></svg>`
};

const DEFAULT_QUICK_LINKS = [
  { name: 'YouTube', url: 'https://www.youtube.com' },
  { name: 'Google', url: 'https://www.google.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'Discord', url: 'https://discord.com/app' }
];

const DEFAULT_BOOKMARKS = [
  { title: 'YouTube', url: 'https://www.youtube.com' },
  { title: 'GitHub', url: 'https://github.com' },
  { title: 'ChatGPT', url: 'https://chatgpt.com' },
  { title: 'Discord', url: 'https://discord.com/app' },
  { title: 'VirusTotal', url: 'https://www.virustotal.com' }
];

let appSettings = {
  hardwareAcceleration: true,
  searchEngine: 'startpage',
  httpsOnlyMode: true,
  secureDns: true,
  cookiePolicy: 'third',
  safeBrowsing: 'enhanced',
  sendUsageData: false,
  startupMode: 'newtab',
  startupUrl: 'https://www.google.com',
  lastTabs: [],
  accentColor: '#7c3aed',
  neonGlow: true,
  showBookmarksBar: true,
  showHomeButton: true,
  showSidebarButton: true,
  showQuickLinks: true,
  showClockWidget: true,
  showStatsWidget: true,
  defaultZoom: 0,
  shieldLevel: 'standard',
  adblockEnabled: true,
  upgradeHttps: true,
  blockFingerprinting: true,
  doNotTrack: true,
  spellCheck: true,
  askWhereToSave: false,
  downloadsPath: '',
  disabledShieldHosts: [],
  customBlockedDomains: [],
  totalBlockedCount: 0,
  totalBytesSaved: 0,
  permissions: { notifications: 'block', media: 'ask', geolocation: 'block' }
};

let initialHwAccel = true;
let initialSpellCheck = true;
const tabs = [];
const closedTabs = [];
let activeTabId = null;
let drawerMode = null;
let ctxTabId = null;
let draggedTabId = null;

const downloads = new Map();
let quickLinks = JSON.parse(localStorage.getItem('vantex_quicklinks') || 'null') || DEFAULT_QUICK_LINKS;
let bookmarks = JSON.parse(localStorage.getItem('vantex_bookmarks') || 'null');
if (!bookmarks) {
  bookmarks = DEFAULT_BOOKMARKS;
  localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
}
let historyList = JSON.parse(localStorage.getItem('vantex_history') || '[]');

// Elements
const appShell = document.getElementById('appShell');
const tabsStrip = document.getElementById('tabsStrip');
const webviewsEl = document.getElementById('webviews');
const newTabPage = document.getElementById('newTabPage');
const quickLinksEl = document.getElementById('quickLinks');
const urlInput = document.getElementById('urlInput');
const siteInfoBtn = document.getElementById('siteInfoBtn');
const sslIcon = document.getElementById('sslIcon');
const omniProgress = document.getElementById('omniProgress');
const omniSuggestions = document.getElementById('omniSuggestions');
const zoomPill = document.getElementById('zoomPill');
const bookmarkBtn = document.getElementById('bookmarkBtn');
const bookmarksBar = document.getElementById('bookmarksBar');
const bmItems = document.getElementById('bmItems');
const braveSidebar = document.getElementById('braveSidebar');
const bsPinned = document.getElementById('bsPinned');
const shieldBtn = document.getElementById('shieldBtn');
const shieldCount = document.getElementById('shieldCount');
const shieldPopover = document.getElementById('shieldPopover');
const sitePopover = document.getElementById('sitePopover');
const bmPopover = document.getElementById('bmPopover');
const tabSearchPopover = document.getElementById('tabSearchPopover');
const appMenu = document.getElementById('appMenu');
const tabCtxMenu = document.getElementById('tabCtxMenu');
const drawer = document.getElementById('drawer');
const drawerTitle = document.getElementById('drawerTitle');
const drawerActionBtn = document.getElementById('drawerActionBtn');
const drawerSearchInput = document.getElementById('drawerSearchInput');
const drawerBody = document.getElementById('drawerBody');
const findBar = document.getElementById('findBar');
const findInput = document.getElementById('findInput');
const settingsOverlay = document.getElementById('settingsOverlay');
const restartBanner = document.getElementById('restartBanner');
const toastEl = document.getElementById('toast');

if (isIncognito) {
  document.title = 'Vantex Browser — Privado';
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function getFaviconForUrl(url, customFav) {
  if (customFav && typeof customFav === 'string') {
    if (
      customFav.startsWith('data:image/') ||
      customFav.startsWith('vantex-favicon://') ||
      customFav.startsWith('assets/')
    ) {
      return customFav;
    }
  }
  if (!url || url === NEWTAB_URL || url.startsWith('vantex://')) return 'assets/logo.png';
  try {
    const u = new URL(url);
    if (!u.hostname) return FALLBACK_GLOBE_SVG;
    return `vantex-favicon://icon/?u=${encodeURIComponent(u.href)}`;
  } catch (_) {
    return FALLBACK_GLOBE_SVG;
  }
}

function getHostname(url) {
  if (!url || url === NEWTAB_URL || url.startsWith('vantex://')) return '';
  try { return new URL(url).hostname.toLowerCase(); } catch (_) { return ''; }
}

function isShieldUpForHost(host) {
  if (!appSettings.adblockEnabled || appSettings.shieldLevel === 'off') return false;
  if (!host) return true;
  return !(appSettings.disabledShieldHosts || []).some((d) => host === d || host.endsWith('.' + d));
}

function hexToRgba(hex, alpha) {
  const clean = (hex || '#7c3aed').replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 124;
  const g = parseInt(clean.substring(2, 4), 16) || 58;
  const b = parseInt(clean.substring(4, 6), 16) || 237;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatBytes(n) {
  if (!n || n <= 0) return '0 KB';
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
}

function formatTimeSaved(blockedTotal) {
  const secs = Math.round((blockedTotal || 0) * 0.06);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} min`;
  return `${(mins / 60).toFixed(1)} h`;
}

function updateDashboardStats() {
  const total = appSettings.totalBlockedCount || 0;
  const bytes = appSettings.totalBytesSaved || 0;
  document.getElementById('ntStatBlocked').textContent = total.toLocaleString('es-ES');
  document.getElementById('ntStatData').textContent = formatBytes(bytes);
  document.getElementById('ntStatTime').textContent = formatTimeSaved(total);
  document.getElementById('spTotalBlockedNum').textContent = total.toLocaleString('es-ES');
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('ntTime').textContent = `${hh}:${mm}`;
  document.getElementById('ntDate').textContent = now.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });
}
setInterval(updateClock, 10000);
updateClock();

function closeAllPopovers() {
  shieldPopover.classList.add('hidden');
  sitePopover.classList.add('hidden');
  bmPopover.classList.add('hidden');
  document.getElementById('bmOverflowPopover')?.classList.add('hidden');
  document.getElementById('bmOverflowBtn')?.classList.remove('active-toggle');
  document.getElementById('bmCtxMenu')?.classList.add('hidden');
  document.getElementById('pwPopover').classList.add('hidden');
  tabSearchPopover.classList.add('hidden');
  appMenu.classList.add('hidden');
  tabCtxMenu.classList.add('hidden');
  omniSuggestions.classList.add('hidden');
}

function hexToRgbTriplet(hex) {
  const clean = String(hex || '#7c3aed').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return '124, 58, 237';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function applySettings(s) {
  appSettings = { ...appSettings, ...s };
  const c1 = appSettings.accentColor || '#a855f7';
  const mode = appSettings.colorMode || 'gradient';
  const c2 = mode === 'solid' ? c1 : (appSettings.accentColor2 || '#22d3ee');
  const angle = appSettings.gradientAngle || '125deg';
  const glowPct = appSettings.neonGlow === false ? 0 : Math.max(0, Math.min(1.5, Number(appSettings.glowIntensity ?? 100) / 100));
  const vividBoost = mode === 'vivid' ? 1.38 : 1.0;
  const glassPct = Math.max(0.4, Math.min(1.6, Number(appSettings.glassIntensity ?? 100) / 100));
  const rgb1 = hexToRgbTriplet(c1);
  const rgb2 = hexToRgbTriplet(c2);

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--accent', c1);
  rootStyle.setProperty('--accent-2', c2);
  rootStyle.setProperty('--accent-rgb', rgb1);
  rootStyle.setProperty('--accent-2-rgb', rgb2);
  rootStyle.setProperty('--grad-angle', angle);
  rootStyle.setProperty('--accent-glow', glowPct > 0 ? `rgba(${rgb1}, ${(0.42 * glowPct * vividBoost).toFixed(3)})` : 'transparent');
  rootStyle.setProperty('--vx-aura-1', `rgba(${rgb1}, ${(0.18 * glowPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-aura-2', `rgba(${rgb2}, ${(0.15 * glowPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-glass-1', `rgba(${rgb1}, ${(0.14 * glassPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-glass-2', `rgba(${rgb2}, ${(0.11 * glassPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-glass-1-h', `rgba(${rgb1}, ${(0.25 * glassPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-glass-2-h', `rgba(${rgb2}, ${(0.21 * glassPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-border-glow', `rgba(${rgb1}, ${(0.38 * glowPct * vividBoost + 0.10).toFixed(3)})`);
  rootStyle.setProperty('--vx-glow-soft', `rgba(${rgb1}, ${(0.20 * glowPct * vividBoost).toFixed(3)})`);
  rootStyle.setProperty('--vx-glow-soft-2', `rgba(${rgb2}, ${(0.16 * glowPct * vividBoost).toFixed(3)})`);
  document.body.classList.toggle('no-glow', !appSettings.neonGlow || glowPct === 0);

  const acc2Inp = document.getElementById('optAccent2Custom');
  if (acc2Inp) acc2Inp.value = appSettings.accentColor2 || '#22d3ee';
  const glowInp = document.getElementById('optGlowIntensity');
  const glowLbl = document.getElementById('optGlowVal');
  if (glowInp) glowInp.value = String(appSettings.glowIntensity ?? 100);
  if (glowLbl) glowLbl.textContent = `${appSettings.glowIntensity ?? 100}%`;
  const glassInp = document.getElementById('optGlassIntensity');
  const glassLbl = document.getElementById('optGlassVal');
  if (glassInp) glassInp.value = String(appSettings.glassIntensity ?? 100);
  if (glassLbl) glassLbl.textContent = `${appSettings.glassIntensity ?? 100}%`;
  const cmSel = document.getElementById('optColorMode');
  if (cmSel) cmSel.value = mode;
  const gaSel = document.getElementById('optGradAngle');
  if (gaSel) gaSel.value = angle;
  document.querySelectorAll('.swatch2').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.color2 || '').toLowerCase() === (appSettings.accentColor2 || '#22d3ee').toLowerCase());
  });

  bookmarksBar.classList.toggle('hidden', !appSettings.showBookmarksBar);
  document.getElementById('homeBtn').classList.toggle('hidden', !appSettings.showHomeButton);
  braveSidebar.classList.toggle('hidden', !appSettings.showSidebarButton);
  document.getElementById('sidebarToggleBtn').classList.toggle('active-toggle', appSettings.showSidebarButton);
  appShell.classList.toggle('compact', Boolean(appSettings.compactMode));
  shieldCount.classList.toggle('hidden', appSettings.showShieldCount === false);
  requestAnimationFrame(updateBookmarksOverflow);

  quickLinksEl.classList.toggle('hidden', !appSettings.showQuickLinks);
  document.getElementById('ntClockWidget').classList.toggle('hidden', !appSettings.showClockWidget);
  document.getElementById('ntStatsWidget').classList.toggle('hidden', !appSettings.showStatsWidget);

  const eng = SEARCH_ENGINES[appSettings.searchEngine] || SEARCH_ENGINES.vantex;
  urlInput.placeholder = `Buscar en ${eng.name} o escribir una dirección web...`;

  // Sync Settings UI inputs
  document.getElementById('optStartupMode').value = appSettings.startupMode || 'newtab';
  document.getElementById('startupUrlRow').classList.toggle('hidden', appSettings.startupMode !== 'custom');
  document.getElementById('optStartupUrl').value = appSettings.startupUrl || '';
  document.getElementById('optSearchEngine').value = appSettings.searchEngine || 'google';
  document.getElementById('optShowBookmarks').checked = Boolean(appSettings.showBookmarksBar);
  document.getElementById('optShowHomeBtn').checked = Boolean(appSettings.showHomeButton);
  document.getElementById('optShowSidebar').checked = Boolean(appSettings.showSidebarButton);
  document.getElementById('optCompactMode').checked = Boolean(appSettings.compactMode);
  document.getElementById('optShowShieldCount').checked = appSettings.showShieldCount !== false;
  document.getElementById('optCloseOnLastTab').checked = Boolean(appSettings.closeOnLastTab);
  document.getElementById('optDefaultZoom').value = String(appSettings.defaultZoom || 0);
  document.getElementById('optShowStatsWidget').checked = Boolean(appSettings.showStatsWidget);
  document.getElementById('optShowClockWidget').checked = Boolean(appSettings.showClockWidget);
  document.getElementById('optShowQuickLinks').checked = Boolean(appSettings.showQuickLinks);
  document.getElementById('optNeonGlow').checked = Boolean(appSettings.neonGlow);
  document.getElementById('optShieldLevel').value = appSettings.adblockEnabled ? (appSettings.shieldLevel || 'standard') : 'off';
  document.getElementById('optUpgradeHttps').checked = Boolean(appSettings.upgradeHttps);
  document.getElementById('optBlockFp').checked = Boolean(appSettings.blockFingerprinting);
  document.getElementById('optCustomFilters').value = (appSettings.customBlockedDomains || []).join('\n');
  document.getElementById('optDnt').checked = Boolean(appSettings.doNotTrack);
  document.getElementById('optPermNotif').value = appSettings.permissions?.notifications === 'allow' ? 'allow' : 'block';
  document.getElementById('optPermGeo').value = appSettings.permissions?.geolocation === 'allow' ? 'allow' : 'block';
  const permMediaEl = document.getElementById('optPermMedia');
  if (permMediaEl) permMediaEl.value = appSettings.permissions?.media === 'allow' ? 'allow' : (appSettings.permissions?.media === 'block' ? 'block' : 'ask');
  document.getElementById('optDownloadsPathLbl').textContent = appSettings.downloadsPath || 'Carpeta Descargas';
  document.getElementById('optAskSave').checked = Boolean(appSettings.askWhereToSave);
  document.getElementById('optHwAccel').checked = Boolean(appSettings.hardwareAcceleration);
  document.getElementById('optSpellCheck').checked = Boolean(appSettings.spellCheck);
  document.getElementById('optClearCacheExit').checked = Boolean(appSettings.clearCacheOnExit);
  document.getElementById('optAccentCustom').value = appSettings.accentColor || '#7c3aed';

  // Apply live Theme
  const theme = appSettings.theme || 'dark';
  document.body.classList.remove('theme-dark', 'theme-amoled', 'theme-midnight');
  document.body.classList.add('theme-' + theme);

  // Apply live UI Scale
  const uiScale = Number(appSettings.uiScale || 1);
  document.documentElement.style.zoom = uiScale && uiScale !== 1 ? String(uiScale) : '';

  // Apply live Page Zoom to ALL open tabs immediately
  const zLevel = Number(appSettings.defaultZoom || 0);
  tabs.forEach((t) => {
    try {
      if (t.wv && typeof t.wv.setZoomLevel === 'function') {
        t.wv.setZoomLevel(zLevel);
      }
    } catch (_) { }
  });

  // Apply live layout & accessibility flags
  const tabSearchBtn = document.getElementById('tabSearchBtn');
  if (tabSearchBtn) tabSearchBtn.classList.toggle('hidden', appSettings.showTabSearchBtn === false);
  document.body.classList.toggle('rounded-content', Boolean(appSettings.roundedContent));
  document.body.classList.toggle('hide-tab-close', Boolean(appSettings.hideTabClose));
  document.body.classList.toggle('reduce-motion', Boolean(appSettings.reduceMotion));
  document.body.classList.toggle('high-contrast', Boolean(appSettings.highContrast));
  document.body.classList.toggle('no-focus-ring', appSettings.focusRing === false);
  document.body.classList.toggle('nt-blank', appSettings.newTabContent === 'blank');

  // Keep all generic [data-set] inputs synced
  document.querySelectorAll('[data-set]').forEach((el) => {
    const k = el.dataset.set;
    if (!k || appSettings[k] === undefined) return;
    if (el.type === 'checkbox') el.checked = Boolean(appSettings[k]);
    else if (el.type === 'radio') el.checked = appSettings[k] === el.value;
    else el.value = String(appSettings[k]);
  });

  // Apply live Interface Language
  if (typeof applyInterfaceLanguage === 'function') {
    applyInterfaceLanguage(appSettings.acceptLanguage || 'es-ES');
  }

  document.querySelectorAll('.swatch').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color.toLowerCase() === (appSettings.accentColor || '').toLowerCase());
  });

  updateDashboardStats();
  syncChrome();
}

function normalizeUrl(raw) {
  const s = (raw || '').trim();
  if (!s) return NEWTAB_URL;
  if (s === NEWTAB_URL || s === 'vantex://settings' || s.startsWith(SEARCH_PREFIX)) return s;
  if (/^https?:\/\//i.test(s) || /^file:\/\//i.test(s)) return s;
  if ((s.includes('.') || s.startsWith('localhost')) && !s.includes(' ')) return 'https://' + s;
  return SEARCH_PREFIX + encodeURIComponent(s);
}

function getActiveTab() {
  return tabs.find((t) => t.id === activeTabId) || null;
}

function persistSessionTabs() {
  if (isIncognito) return;
  const urls = tabs.map((t) => t.url).filter((u) => u && u !== NEWTAB_URL);
  window.vantex.saveSettings({ lastTabs: urls });
}

function setTabFavicon(tab, favUrl) {
  const protoFav = getFaviconForUrl(tab.url);
  tab.favicon = favUrl || protoFav;
  const img = tab.tabEl.querySelector('.tab-fav');
  if (img) {
    delete img.dataset.triedProto;
    img.onerror = () => {
      if (img.src !== protoFav && !img.dataset.triedProto) {
        img.dataset.triedProto = '1';
        img.src = protoFav;
      } else {
        img.onerror = null;
        img.src = FALLBACK_GLOBE_SVG;
      }
    };
    img.src = tab.favicon;
  }
}

function setTabLoading(tab, loading) {
  tab.loading = loading;
  const img = tab.tabEl.querySelector('.tab-fav');
  const spin = tab.tabEl.querySelector('.tab-spinner');
  if (img && spin) {
    img.classList.toggle('hidden', loading);
    spin.classList.toggle('hidden', !loading);
  }
  if (tab.id === activeTabId) syncChrome();
}

function updateTabAudioIcon(tab) {
  const btn = tab.tabEl.querySelector('.tab-audio-btn');
  if (!btn) return;
  const show = tab.playingAudio || tab.muted;
  btn.classList.toggle('hidden', !show);
  if (tab.muted) {
    btn.title = 'Activar sonido de pestaña';
    btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><path d="M8.5 3.2L5 6H2.5v4H5l3.5 2.8V3.2Z" stroke="#f87171" stroke-width="1.4"/><path d="M11 6l3 4M14 6l-3 4" stroke="#f87171" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  } else {
    btn.title = 'Silenciar pestaña';
    btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><path d="M8.5 3.2L5 6H2.5v4H5l3.5 2.8V3.2Z" stroke="#22d3ee" stroke-width="1.4"/><path d="M11.2 5.5a3.5 3.5 0 0 1 0 5M13 3.8a6 6 0 0 1 0 8.4" stroke="#22d3ee" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
}

function createTab(initialUrl = NEWTAB_URL, opts = {}) {
  const id = 't-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const tabEl = document.createElement('div');
  tabEl.className = 'tab';
  tabEl.draggable = true;
  tabEl.innerHTML = `
    <div class="tab-fav-wrap">
      <img class="tab-fav" src="assets/logo.png" alt="" />
      <div class="tab-spinner hidden"></div>
    </div>
    <span class="tab-title">Nueva pestaña</span>
    <button class="tab-audio-btn hidden" type="button"></button>
    <button class="tab-close" type="button" title="Cerrar pestaña (Ctrl+W)">
      <svg viewBox="0 0 12 12" fill="none"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </button>
  `;

  const wv = document.createElement('webview');
  wv.setAttribute('allowpopups', '');
  wv.setAttribute('preload', new URL('webview-preload.js', window.location.href).href);
  if (isIncognito) {
    wv.setAttribute('partition', 'incognito-mem-' + (window.__vantexIncognitoId || (window.__vantexIncognitoId = Date.now())));
  }

  const tab = {
    id,
    url: NEWTAB_URL,
    title: 'Nueva pestaña',
    favicon: 'assets/logo.png',
    loading: false,
    pinned: Boolean(opts.pinned),
    muted: false,
    playingAudio: false,
    zoom: Number(appSettings.defaultZoom || 0),
    segments: [{ kind: 'virtual', url: NEWTAB_URL }],
    segIdx: 0,
    _activeWebSeg: null,
    _hasLoadedWebOnce: false,
    _wvDomReady: false,
    _clearWvHistoryOnNav: false,
    tabEl,
    wv
  };

  if (tab.pinned) tabEl.classList.add('pinned');

  if (typeof opts.afterTabId === 'string') {
    const idx = tabs.findIndex((t) => t.id === opts.afterTabId);
    if (idx >= 0 && idx < tabs.length - 1) {
      tabs.splice(idx + 1, 0, tab);
      tabsStrip.insertBefore(tabEl, tabs[idx + 2].tabEl);
    } else {
      tabs.push(tab);
      tabsStrip.appendChild(tabEl);
    }
  } else {
    tabs.push(tab);
    tabsStrip.appendChild(tabEl);
  }
  webviewsEl.appendChild(wv);

  // Tab mouse interactions
  tabEl.addEventListener('click', (e) => {
    if (e.target.closest('.tab-close')) {
      closeTab(id);
      return;
    }
    if (e.target.closest('.tab-audio-btn')) {
      toggleMuteTab(id);
      return;
    }
    activateTab(id);
  });

  tabEl.addEventListener('auxclick', (e) => {
    if (e.button === 1) {
      e.preventDefault();
      closeTab(id);
    }
  });

  tabEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeAllPopovers();
    ctxTabId = id;
    document.getElementById('tcmdPinLbl').textContent = tab.pinned ? 'Desfijar pestaña' : 'Fijar pestaña';
    document.getElementById('tcmdMuteLbl').textContent = tab.muted ? 'Activar sonido' : 'Silenciar pestaña';
    tabCtxMenu.style.left = Math.min(window.innerWidth - 245, e.clientX) + 'px';
    tabCtxMenu.style.top = Math.min(window.innerHeight - 240, e.clientY) + 'px';
    tabCtxMenu.classList.remove('hidden');
  });

  // Drag & Drop Tab Reordering + Cross-Window Merge + Tear-Out into New Window
  tabEl.addEventListener('dragstart', (e) => {
    draggedTabId = id;
    window._vxTabDroppedInStrip = false;
    window._vxDragStartWinId = window._vxMyWinId || 0;
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-vantex-tab', JSON.stringify({
        url: tab.url || NEWTAB_URL,
        tabId: id,
        srcWinId: window._vxMyWinId || 0
      }));
    } catch (_) { }
  });
  tabEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  });
  tabEl.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window._vxTabDroppedInStrip = true;
    const raw = e.dataTransfer ? e.dataTransfer.getData('application/x-vantex-tab') : '';
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (data && data.srcWinId && data.srcWinId !== window._vxMyWinId) {
          createTab(data.url || NEWTAB_URL, true);
          window.vantex.closeTabInWindow(data.srcWinId, data.tabId);
          draggedTabId = null;
          return;
        }
      } catch (_) { }
    }
    if (!draggedTabId || draggedTabId === id) return;
    const fromIdx = tabs.findIndex((t) => t.id === draggedTabId);
    const toIdx = tabs.findIndex((t) => t.id === id);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = tabs.splice(fromIdx, 1);
    tabs.splice(toIdx, 0, moved);
    tabs.forEach((t) => tabsStrip.appendChild(t.tabEl));
    draggedTabId = null;
  });
  tabEl.addEventListener('dragend', (e) => {
    const wasDroppedInStrip = Boolean(window._vxTabDroppedInStrip);
    const dropEffect = e.dataTransfer ? e.dataTransfer.dropEffect : 'none';
    const rect = tabsStrip.getBoundingClientRect();
    const absTop = window.screenY + rect.top;
    const absBottom = window.screenY + rect.bottom;
    const absLeft = window.screenX;
    const absRight = window.screenX + window.outerWidth;
    const outVertical = e.screenY < absTop - 36 || e.screenY > absBottom + 44;
    const outHorizontal = e.screenX < absLeft - 24 || e.screenX > absRight + 24;
    const shouldDetach =
      !wasDroppedInStrip &&
      dropEffect === 'none' &&
      tabs.length > 1 &&
      (outVertical || outHorizontal);
    if (shouldDetach) {
      const targetTab = tabs.find((t) => t.id === id);
      if (targetTab) {
        window.vantex.detachTab({
          url: targetTab.url || NEWTAB_URL,
          screenX: e.screenX,
          screenY: e.screenY,
          incognito: isIncognito
        });
        closeTab(id);
      }
    }
    draggedTabId = null;
  });

  // Webview live events
  wv.addEventListener('did-start-loading', () => setTabLoading(tab, true));
  wv.addEventListener('did-stop-loading', () => {
    setTabLoading(tab, false);
    if (tab.zoom !== 0) {
      try { wv.setZoomLevel(tab.zoom); } catch (_) { }
    }
    if (activeTabId === id) syncChrome();
  });

  wv.addEventListener('page-title-updated', (e) => {
    const curSeg = tab.segments[tab.segIdx];
    if (!curSeg || curSeg.kind !== 'web') return;
    tab.title = e.title || 'Sin título';
    curSeg.savedTitle = tab.title;
    tabEl.querySelector('.tab-title').textContent = tab.title;
    tabEl.title = tab.title;
    if (!isIncognito && tab.url !== NEWTAB_URL) recordHistory(tab.title, tab.url, tab.favicon);
  });

  wv.addEventListener('page-favicon-updated', (e) => {
    const curSeg = tab.segments[tab.segIdx];
    if (!curSeg || curSeg.kind !== 'web') return;
    if (e.favicons && e.favicons.length > 0) {
      const liveFav = e.favicons[0];
      curSeg.savedFavicon = liveFav;
      setTabFavicon(tab, liveFav);
      if (!isIncognito && tab.url && window.vantex.cacheFavicon) {
        window.vantex.cacheFavicon(tab.url, liveFav);
      }
      if (activeTabId === id) syncShieldPopover();
    }
  });

  wv.addEventListener('dom-ready', async () => {
    tab._wvDomReady = true;
    const host = getHostname(tab.url);
    try { wv.send('vantex-shields-state', isShieldUpForHost(host)); } catch (_) { }
    if (!isIncognito && tab.url && tab.url.startsWith('http')) {
      try {
        const origin = new URL(tab.url).origin;
        const creds = await window.vantex.getPasswordForOrigin(origin);
        if (creds) wv.send('vantex-autofill', creds);
      } catch (_) { }
    }
  });

  wv.addEventListener('ipc-message', (e) => {
    if (e.channel === 'vantex-mouse-nav') {
      const dir = e.args && e.args[0];
      if (dir === 'back' || dir === 'forward') navigateActiveTab(dir);
      return;
    }
    if (e.channel === 'vantex-pw-submit' && !isIncognito) {
      const payload = e.args && e.args[0];
      if (payload && payload.origin && payload.password) {
        promptSavePassword(payload);
      }
    }
  });

  wv.addEventListener('did-navigate', (e) => {
    if (e.url === 'about:blank') return;
    if (tab._clearWvHistoryOnNav) {
      tab._clearWvHistoryOnNav = false;
      try { wv.clearHistory(); } catch (_) { }
    }
    const curSeg = tab.segments[tab.segIdx];
    if (!curSeg || curSeg.kind !== 'web') return;
    tab.url = e.url;
    curSeg.url = e.url;
    const fav = getFaviconForUrl(e.url);
    curSeg.savedFavicon = fav;
    setTabFavicon(tab, fav);
    if (!isIncognito) recordHistory(tab.title, e.url, tab.favicon);
    persistSessionTabs();
    if (activeTabId === id) syncChrome();
  });

  wv.addEventListener('did-navigate-in-page', (e) => {
    if (e.isMainFrame) {
      const curSeg = tab.segments[tab.segIdx];
      if (!curSeg || curSeg.kind !== 'web') return;
      tab.url = e.url;
      curSeg.url = e.url;
      if (activeTabId === id) syncChrome();
    }
  });

  wv.addEventListener('media-started-playing', () => {
    tab.playingAudio = true;
    updateTabAudioIcon(tab);
  });
  wv.addEventListener('media-paused', () => {
    tab.playingAudio = false;
    updateTabAudioIcon(tab);
  });

  if (opts.activate !== false) activateTab(id);
  if (initialUrl && initialUrl !== NEWTAB_URL) {
    navigateTab(tab, initialUrl);
  }
  return tab;
}

function toggleMuteTab(id) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  tab.muted = !tab.muted;
  try { tab.wv.setAudioMuted(tab.muted); } catch (_) { }
  updateTabAudioIcon(tab);
}

function togglePinTab(id) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  tab.pinned = !tab.pinned;
  tab.tabEl.classList.toggle('pinned', tab.pinned);
  // Move pinned tabs to front
  const pinned = tabs.filter((t) => t.pinned);
  const normal = tabs.filter((t) => !t.pinned);
  tabs.length = 0;
  tabs.push(...pinned, ...normal);
  tabs.forEach((t) => tabsStrip.appendChild(t.tabEl));
}

function activateTab(id) {
  activeTabId = id;
  settingsOverlay.classList.add('hidden');
  tabs.forEach((t) => {
    const active = t.id === id;
    t.tabEl.classList.toggle('active', active);
    t.wv.classList.toggle('active', active && !isVirtualUrl(t.url));
  });
  syncChrome();
}

function closeTab(id) {
  const idx = tabs.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const [removed] = tabs.splice(idx, 1);
  if (removed.url && removed.url !== NEWTAB_URL) {
    closedTabs.unshift({ title: removed.title, url: removed.url, favicon: removed.favicon });
    if (closedTabs.length > 20) closedTabs.pop();
  }
  removed.wv.remove();
  removed.tabEl.classList.add('tab-closing');
  setTimeout(() => removed.tabEl.remove(), 190);
  persistSessionTabs();

  if (tabs.length === 0) {
    if (appSettings.closeOnLastTab) {
      window.vantex.close();
      return;
    }
    createTab(NEWTAB_URL);
    return;
  }
  if (activeTabId === id) {
    activateTab(tabs[Math.max(0, idx - 1)].id);
  }
}

function reopenClosedTab() {
  const item = closedTabs.shift();
  if (item) createTab(item.url);
}

function isVirtualUrl(u) {
  return !u || u === NEWTAB_URL || u.startsWith(SEARCH_PREFIX);
}

function canTabGoBack(tab) {
  if (!tab) return false;
  const curSeg = tab.segments && tab.segments[tab.segIdx];
  if (curSeg && curSeg.kind === 'web' && tab._activeWebSeg === curSeg && tab._wvDomReady) {
    try { if (tab.wv.canGoBack()) return true; } catch (_) { }
  }
  return (tab.segIdx || 0) > 0;
}

function canTabGoForward(tab) {
  if (!tab) return false;
  const curSeg = tab.segments && tab.segments[tab.segIdx];
  if (curSeg && curSeg.kind === 'web' && tab._activeWebSeg === curSeg && tab._wvDomReady) {
    try { if (tab.wv.canGoForward()) return true; } catch (_) { }
  }
  return Boolean(tab.segments && tab.segIdx < tab.segments.length - 1);
}

function renderTabSegment(tab, seg, isFromHistory = false) {
  if (!tab || !seg) return;
  const url = seg.url;
  tab.url = url;
  closeAllPopovers();
  settingsOverlay.classList.add('hidden');

  const vsView = document.getElementById('vantexSearchView');
  if (url === NEWTAB_URL) {
    tab.title = 'Nueva pestaña';
    tab.tabEl.querySelector('.tab-title').textContent = tab.title;
    tab.tabEl.title = tab.title;
    setTabFavicon(tab, 'assets/logo.png');
    setTabLoading(tab, false);
    tab.playingAudio = false;
    updateTabAudioIcon(tab);
    tab.wv.classList.remove('active');
    if (tab._wvDomReady) {
      try {
        if (tab.loading) tab.wv.stop();
        tab.wv.setAudioMuted(true);
        tab.wv.executeJavaScript('document.querySelectorAll("video,audio").forEach(m=>{try{m.pause()}catch(_){}})').catch(() => { });
      } catch (_) { }
    }
    if (vsView) vsView.classList.add('hidden');
    newTabPage.classList.remove('hidden');
  } else if (url.startsWith(SEARCH_PREFIX)) {
    const q = decodeURIComponent(url.slice(SEARCH_PREFIX.length));
    tab.title = `${q} — Vantex Search`;
    tab.tabEl.querySelector('.tab-title').textContent = tab.title;
    tab.tabEl.title = tab.title;
    setTabFavicon(tab, 'assets/logo.png');
    setTabLoading(tab, false);
    tab.playingAudio = false;
    updateTabAudioIcon(tab);
    tab.wv.classList.remove('active');
    if (tab._wvDomReady) {
      try {
        if (tab.loading) tab.wv.stop();
        tab.wv.setAudioMuted(true);
        tab.wv.executeJavaScript('document.querySelectorAll("video,audio").forEach(m=>{try{m.pause()}catch(_){}})').catch(() => { });
      } catch (_) { }
    }
    newTabPage.classList.add('hidden');
    if (vsView) vsView.classList.remove('hidden');
    runVantexSearch(q, tab, seg.searchType || 'web');
  } else {
    if (vsView) vsView.classList.add('hidden');
    newTabPage.classList.add('hidden');
    if (tab.id === activeTabId) tab.wv.classList.add('active');
    if (tab._wvDomReady) {
      try { tab.wv.setAudioMuted(Boolean(tab.muted)); } catch (_) { }
    }
    if (isFromHistory && tab._activeWebSeg === seg && tab._wvDomReady) {
      try {
        const liveUrl = tab.wv.getURL();
        if (liveUrl && liveUrl !== 'about:blank') tab.url = liveUrl;
        const liveTitle = tab.wv.getTitle();
        tab.title = liveTitle || seg.savedTitle || tab.url;
      } catch (_) {
        tab.title = seg.savedTitle || tab.url;
      }
      tab.tabEl.querySelector('.tab-title').textContent = tab.title;
      tab.tabEl.title = tab.title;
      setTabFavicon(tab, seg.savedFavicon || getFaviconForUrl(tab.url));
    } else {
      if (tab._hasLoadedWebOnce && tab._activeWebSeg !== seg) {
        tab._clearWvHistoryOnNav = true;
      }
      tab._activeWebSeg = seg;
      tab._hasLoadedWebOnce = true;
      setTabFavicon(tab, seg.savedFavicon || getFaviconForUrl(url));
      if (tab._wvDomReady) {
        try { tab.wv.loadURL(url); } catch (_) { tab.wv.src = url; }
      } else {
        tab.wv.src = url;
      }
    }
  }
  persistSessionTabs();
  if (tab.id === activeTabId) syncChrome();
}

function navigateTab(tab, rawUrl) {
  if (!tab) return;
  const url = normalizeUrl(rawUrl);
  if (url === 'vantex://settings') {
    openSettingsSection('general');
    return;
  }

  const curSeg = tab.segments[tab.segIdx];
  if (isVirtualUrl(url)) {
    if (!curSeg || curSeg.kind !== 'virtual' || curSeg.url !== url) {
      tab.segments = tab.segments.slice(0, tab.segIdx + 1);
      tab.segments.push({ kind: 'virtual', url });
      tab.segIdx = tab.segments.length - 1;
    }
  } else {
    if (curSeg && curSeg.kind === 'web' && tab._activeWebSeg === curSeg) {
      tab.segments = tab.segments.slice(0, tab.segIdx + 1);
      curSeg.url = url;
    } else {
      tab.segments = tab.segments.slice(0, tab.segIdx + 1);
      const newSeg = { kind: 'web', url };
      tab.segments.push(newSeg);
      tab.segIdx = tab.segments.length - 1;
    }
  }
  renderTabSegment(tab, tab.segments[tab.segIdx], false);
}

function navigateActive(rawUrl) {
  navigateTab(getActiveTab(), rawUrl);
}

function zoomToPercent(z) {
  return Math.round(Math.pow(1.2, z) * 100);
}

async function syncChrome() {
  const tab = getActiveTab();
  if (!tab) return;
  const isNew = tab.url === NEWTAB_URL;
  const isSearch = tab.url.startsWith(SEARCH_PREFIX);
  const vsView = document.getElementById('vantexSearchView');
  newTabPage.classList.toggle('hidden', !isNew);
  if (vsView) vsView.classList.toggle('hidden', !isSearch);
  tab.wv.classList.toggle('active', !isNew && !isSearch);

  if (isSearch) {
    const q = decodeURIComponent(tab.url.slice(SEARCH_PREFIX.length));
    const vsInput = document.getElementById('vsSearchInput');
    if (vsInput && document.activeElement !== vsInput) vsInput.value = q;
  }

  if (document.activeElement !== urlInput) {
    urlInput.value = isNew ? '' : tab.url;
  }
  if (isNew) {
    setTimeout(() => {
      try { urlInput.focus(); urlInput.select(); } catch (_) { }
    }, 25);
  }

  // Back / Forward / Reload state
  document.getElementById('backBtn').disabled = !canTabGoBack(tab);
  document.getElementById('fwdBtn').disabled = !canTabGoForward(tab);

  // Reload / Stop SVG
  const reloadSvg = document.getElementById('reloadSvg');
  if (tab.loading) {
    reloadSvg.innerHTML = `<path d="M5.2 5.2l9.6 9.6M14.8 5.2l-9.6 9.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
    omniProgress.classList.remove('hidden');
  } else {
    reloadSvg.innerHTML = `<path d="M15.6 10a5.6 5.6 0 1 1-1.45-3.77" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M15.8 3.8v3.1h-3.1" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`;
    omniProgress.classList.add('hidden');
  }

  // Security / Lock SVG
  const isHttps = /^https:\/\//i.test(tab.url);
  siteInfoBtn.classList.toggle('secure', isHttps);
  if (isNew) {
    sslIcon.innerHTML = `<circle cx="7" cy="7" r="2" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 7H5M9 7h7.5M3.5 13h7.5M15 13h1.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="13" cy="13" r="2" stroke="currentColor" stroke-width="1.6"/>`;
  } else if (isHttps) {
    sslIcon.innerHTML = `<rect x="4.2" y="8.8" width="11.6" height="8" rx="2" stroke="currentColor" stroke-width="1.65"/><path d="M6.8 8.8V6.2a3.2 3.2 0 0 1 6.4 0v2.6" stroke="currentColor" stroke-width="1.65"/>`;
  } else {
    sslIcon.innerHTML = `<circle cx="10" cy="10" r="7" stroke="#fbbf24" stroke-width="1.6"/><path d="M10 6.5v4M10 13.3h.01" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round"/>`;
  }

  // Zoom pill
  const pct = zoomToPercent(tab.zoom || 0);
  document.getElementById('menuZoomVal').textContent = `${pct}%`;
  zoomPill.textContent = `${pct}%`;
  zoomPill.classList.toggle('hidden', pct === 100 || isNew);

  // Bookmark star
  const saved = bookmarks.some((b) => b.url === tab.url);
  bookmarkBtn.classList.toggle('saved', saved);

  // Shield button state & host count
  const host = getHostname(tab.url);
  const shieldUp = isShieldUpForHost(host);
  shieldBtn.classList.toggle('active', shieldUp);
  if (host) {
    const count = await window.vantex.getHostStats(host);
    shieldCount.textContent = String(count);
  } else {
    shieldCount.textContent = String(appSettings.sessionBlockedCount || 0);
  }
}

let hiddenBookmarkIndices = [];

function openBookmarkContextMenu(idx, clientX, clientY) {
  closeAllPopovers();
  const menu = document.getElementById('bmCtxMenu');
  if (!menu) return;
  menu.dataset.idx = String(idx);
  menu.style.left = Math.min(window.innerWidth - 250, clientX) + 'px';
  menu.style.top = Math.min(window.innerHeight - 310, clientY) + 'px';
  menu.classList.remove('hidden');
}

function populateBookmarksOverflowPopover() {
  const pop = document.getElementById('bmOverflowPopover');
  const overflowBtn = document.getElementById('bmOverflowBtn');
  if (!pop) return;
  pop.innerHTML = '';

  if (hiddenBookmarkIndices.length === 0) {
    pop.classList.add('hidden');
    overflowBtn?.classList.remove('active-toggle');
    return;
  }

  if (overflowBtn) {
    const r = overflowBtn.getBoundingClientRect();
    if (r.height > 0) {
      pop.style.top = Math.round(r.bottom + 6) + 'px';
      pop.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
    }
  }

  const head = document.createElement('div');
  head.className = 'bmo-head';
  const headLbl = document.createElement('span');
  headLbl.textContent = 'Más marcadores';
  const headCount = document.createElement('span');
  headCount.className = 'bmo-count';
  headCount.textContent = String(hiddenBookmarkIndices.length);
  head.appendChild(headLbl);
  head.appendChild(headCount);
  pop.appendChild(head);

  hiddenBookmarkIndices.forEach((idx) => {
    const b = bookmarks[idx];
    if (!b) return;
    const btn = document.createElement('button');
    btn.className = 'bmo-item';
    btn.title = `${b.title || b.url}\n${b.url}\n(Clic derecho para opciones)`;

    const img = document.createElement('img');
    img.src = getFaviconForUrl(b.url, b.icon);
    img.dataset.bmUrl = b.url;
    img.alt = '';
    img.onerror = function () { this.src = FALLBACK_GLOBE_SVG; };

    const span = document.createElement('span');
    span.textContent = b.title || b.url;

    btn.appendChild(img);
    btn.appendChild(span);

    btn.addEventListener('click', () => {
      pop.classList.add('hidden');
      overflowBtn?.classList.remove('active-toggle');
      navigateActive(b.url);
    });
    btn.addEventListener('auxclick', (ev) => {
      if (ev.button === 1) {
        ev.preventDefault();
        createTab(b.url);
      }
    });
    btn.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openBookmarkContextMenu(idx, ev.clientX, ev.clientY);
    });

    pop.appendChild(btn);
  });
}

function renderBookmarks() {
  bmItems.innerHTML = '';
  bsPinned.innerHTML = '';
  bookmarks.forEach((b, idx) => {
    const fav = getFaviconForUrl(b.url, b.icon);

    // Top bookmarks bar chip with REAL favicon
    const chip = document.createElement('button');
    chip.className = 'bm-chip';
    chip.title = `${b.title || b.url}\n${b.url}\n(Clic derecho para opciones)`;

    const img = document.createElement('img');
    img.src = fav;
    img.dataset.bmUrl = b.url;
    img.alt = '';
    img.onerror = function () { this.src = FALLBACK_GLOBE_SVG; };

    const span = document.createElement('span');
    span.textContent = b.title || b.url;

    chip.appendChild(img);
    chip.appendChild(span);

    chip.addEventListener('click', () => navigateActive(b.url));
    chip.addEventListener('auxclick', (e) => { if (e.button === 1) createTab(b.url); });
    chip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openBookmarkContextMenu(idx, e.clientX, e.clientY);
    });
    bmItems.appendChild(chip);

    // Only pin the first 5 bookmarks in Brave Vertical Sidebar so it stays clean
    if (idx < 5) {
      const sbBtn = document.createElement('button');
      sbBtn.className = 'bs-btn';
      sbBtn.title = b.title || b.url;
      sbBtn.innerHTML = `<img class="bs-fav" src="${fav}" alt="" />`;
      sbBtn.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
      sbBtn.addEventListener('click', () => navigateActive(b.url));
      bsPinned.appendChild(sbBtn);
    }
  });
  updateBookmarksOverflow();
  requestAnimationFrame(updateBookmarksOverflow);
}

function updateBookmarksOverflow() {
  if (!bmItems || !bookmarksBar || bookmarksBar.classList.contains('hidden')) return;
  const overflowBtn = document.getElementById('bmOverflowBtn');
  const chips = Array.from(bmItems.querySelectorAll('.bm-chip'));

  if (chips.length === 0) {
    hiddenBookmarkIndices = [];
    if (overflowBtn) overflowBtn.style.display = 'none';
    return;
  }

  // Pass 1: Reveal all chips and hide » button to check if every bookmark fits 100% intact
  for (const c of chips) {
    c.style.display = '';
  }
  if (overflowBtn) overflowBtn.style.display = 'none';

  const fullBarRect = bmItems.getBoundingClientRect();
  if (fullBarRect.width <= 0) return;

  const lastChipRect = chips[chips.length - 1].getBoundingClientRect();
  if (Math.ceil(lastChipRect.right) <= Math.floor(fullBarRect.right) - 2) {
    hiddenBookmarkIndices = [];
    const pop = document.getElementById('bmOverflowPopover');
    if (pop && !pop.classList.contains('hidden')) {
      pop.classList.add('hidden');
      overflowBtn?.classList.remove('active-toggle');
    }
    return;
  }

  // Pass 2: Show » button FIRST so bmItems takes its exact available width with » present
  if (overflowBtn) overflowBtn.style.display = '';
  const availRight = Math.floor(bmItems.getBoundingClientRect().right) - 4;

  hiddenBookmarkIndices = [];
  let overflowed = false;
  chips.forEach((chip, idx) => {
    if (overflowed) {
      chip.style.display = 'none';
      hiddenBookmarkIndices.push(idx);
      return;
    }
    const rect = chip.getBoundingClientRect();
    if (Math.ceil(rect.right) > availRight) {
      overflowed = true;
      chip.style.display = 'none';
      hiddenBookmarkIndices.push(idx);
    }
  });

  if (overflowBtn) {
    overflowBtn.style.display = hiddenBookmarkIndices.length > 0 ? '' : 'none';
  }

  const pop = document.getElementById('bmOverflowPopover');
  if (pop && !pop.classList.contains('hidden')) {
    populateBookmarksOverflowPopover();
  }
}

if (bookmarksBar && typeof ResizeObserver !== 'undefined') {
  let bmResizeRaf = 0;
  const bmRo = new ResizeObserver(() => {
    if (bmResizeRaf) cancelAnimationFrame(bmResizeRaf);
    bmResizeRaf = requestAnimationFrame(updateBookmarksOverflow);
  });
  bmRo.observe(bookmarksBar);
}

window.addEventListener('resize', () => {
  requestAnimationFrame(updateBookmarksOverflow);
});

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => requestAnimationFrame(updateBookmarksOverflow));
}

function renderQuickLinks() {
  quickLinksEl.innerHTML = '';
  quickLinks.forEach((q, idx) => {
    const card = document.createElement('div');
    card.className = 'qlink';
    const host = getHostname(q.url);
    const brandKey = Object.keys(BRAND_SVGS).find((k) => host === k || host.endsWith('.' + k));
    const iconHtml = brandKey
      ? BRAND_SVGS[brandKey]
      : `<img src="${getFaviconForUrl(q.url)}" alt="" />`;

    card.innerHTML = `
      <button class="qlink-del" title="Quitar">✕</button>
      <div class="qlink-icon-box">${iconHtml}</div>
      <span class="qlink-lbl">${q.name}</span>
    `;
    const img = card.querySelector('img');
    if (img) img.onerror = () => { img.src = FALLBACK_GLOBE_SVG; };

    card.addEventListener('click', (e) => {
      if (e.target.closest('.qlink-del')) {
        quickLinks.splice(idx, 1);
        localStorage.setItem('vantex_quicklinks', JSON.stringify(quickLinks));
        renderQuickLinks();
        return;
      }
      navigateActive(q.url);
    });
    quickLinksEl.appendChild(card);
  });

  // "+ Añadir" card
  const addCard = document.createElement('div');
  addCard.className = 'qlink';
  addCard.innerHTML = `
    <div class="qlink-icon-box">
      <svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#a855f7" stroke-width="2.2" stroke-linecap="round"/></svg>
    </div>
    <span class="qlink-lbl">Añadir sitio</span>
  `;
  addCard.addEventListener('click', () => {
    document.getElementById('qlNameInput').value = '';
    document.getElementById('qlUrlInput').value = '';
    document.getElementById('qlModal').classList.remove('hidden');
    document.getElementById('qlNameInput').focus();
  });
  quickLinksEl.appendChild(addCard);
}

function recordHistory(title, url, favicon) {
  if (!url || url === NEWTAB_URL || url.startsWith('vantex://')) return;
  historyList = [
    { title: title || url, url, favicon: favicon || getFaviconForUrl(url), time: Date.now() },
    ...historyList.filter((h) => h.url !== url)
  ].slice(0, 250);
  localStorage.setItem('vantex_history', JSON.stringify(historyList));
  if (drawerMode === 'history') renderDrawer();
}

function openDrawer(mode) {
  closeAllPopovers();
  if (drawerMode === mode && !drawer.classList.contains('hidden')) {
    drawer.classList.add('hidden');
    drawerMode = null;
    return;
  }
  drawerMode = mode;
  drawerSearchInput.value = '';
  drawer.classList.remove('hidden');
  renderDrawer();
}

function renderDrawer() {
  const filter = drawerSearchInput.value.trim().toLowerCase();
  drawerBody.innerHTML = '';

  if (drawerMode === 'downloads') {
    drawerTitle.textContent = 'Descargas';
    drawerActionBtn.textContent = 'Abrir carpeta';
    drawerActionBtn.onclick = () => window.vantex.openDownloadsFolder();
    const items = Array.from(downloads.values())
      .reverse()
      .filter((d) => !filter || d.filename.toLowerCase().includes(filter));

    if (items.length === 0) {
      drawerBody.innerHTML = '<div class="empty-msg">No hay descargas recientes.</div>';
      return;
    }
    items.forEach((d) => {
      const el = document.createElement('div');
      el.className = 'drawer-item';
      const pct = d.totalBytes > 0 ? Math.min(100, Math.round((d.receivedBytes / d.totalBytes) * 100)) : 50;
      const status =
        d.state === 'completed'
          ? `Completada · ${formatBytes(d.totalBytes || d.receivedBytes)} (clic para mostrar)`
          : d.state === 'cancelled'
            ? 'Cancelada'
            : `${formatBytes(d.receivedBytes)} / ${formatBytes(d.totalBytes)} (${pct}%)`;
      const progHtml =
        d.state === 'progressing'
          ? `<div class="dl-prog-bar"><div class="dl-prog-fill" style="width:${pct}%"></div></div>`
          : '';
      el.innerHTML = `
        <div class="drawer-item-info">
          <div class="drawer-item-title">${d.filename}</div>
          <div class="drawer-item-sub">${status}</div>
          ${progHtml}
        </div>
      `;
      el.addEventListener('click', () => {
        if (d.savePath) window.vantex.openPath(d.savePath);
      });
      drawerBody.appendChild(el);
    });
  } else if (drawerMode === 'history') {
    drawerTitle.textContent = 'Historial de navegación';
    drawerActionBtn.textContent = 'Borrar todo';
    drawerActionBtn.onclick = () => {
      historyList = [];
      localStorage.setItem('vantex_history', '[]');
      renderDrawer();
    };
    const items = historyList.filter(
      (h) => !filter || (h.title || '').toLowerCase().includes(filter) || h.url.toLowerCase().includes(filter)
    );
    if (items.length === 0) {
      drawerBody.innerHTML = '<div class="empty-msg">El historial está limpio.</div>';
      return;
    }
    items.forEach((h) => {
      const el = document.createElement('div');
      el.className = 'drawer-item';
      el.innerHTML = `
        <img src="${getFaviconForUrl(h.url, h.favicon)}" alt="" />
        <div class="drawer-item-info">
          <div class="drawer-item-title">${h.title}</div>
          <div class="drawer-item-sub">${h.url}</div>
        </div>
      `;
      el.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
      el.addEventListener('click', () => {
        navigateActive(h.url);
        drawer.classList.add('hidden');
        drawerMode = null;
      });
      drawerBody.appendChild(el);
    });
  } else if (drawerMode === 'bookmarks') {
    drawerTitle.textContent = 'Marcadores guardados';
    drawerActionBtn.textContent = 'Añadir actual';
    drawerActionBtn.onclick = () => openBookmarkPopover();
    const items = bookmarks.filter(
      (b) => !filter || (b.title || '').toLowerCase().includes(filter) || b.url.toLowerCase().includes(filter)
    );
    if (items.length === 0) {
      drawerBody.innerHTML = '<div class="empty-msg">No tienes marcadores.</div>';
      return;
    }
    items.forEach((b) => {
      const el = document.createElement('div');
      el.className = 'drawer-item';
      el.innerHTML = `
        <img src="${getFaviconForUrl(b.url, b.icon)}" alt="" />
        <div class="drawer-item-info">
          <div class="drawer-item-title">${b.title}</div>
          <div class="drawer-item-sub">${b.url}</div>
        </div>
      `;
      el.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
      el.addEventListener('click', () => {
        navigateActive(b.url);
        drawer.classList.add('hidden');
        drawerMode = null;
      });
      drawerBody.appendChild(el);
    });
  }
}

drawerSearchInput.addEventListener('input', renderDrawer);

// ==================== CUSTOM VANTEX SHIELDS POPOVER ====================
async function syncShieldPopover() {
  const t = getActiveTab();
  const host = t ? getHostname(t.url) : '';
  const spHost = document.getElementById('spHost');
  const spFav = document.getElementById('spFavicon');
  const spSiteToggle = document.getElementById('spSiteToggle');
  const spStatusWord = document.getElementById('spStatusWord');
  const spStatusSub = document.getElementById('spStatusSub');
  const spShieldRing = document.getElementById('spShieldRing');
  const spSiteBlockedNum = document.getElementById('spSiteBlockedNum');

  spFav.src = t ? getFaviconForUrl(t.url, t.favicon) : 'assets/logo.png';
  spFav.onerror = () => { spFav.src = FALLBACK_GLOBE_SVG; };
  spHost.textContent = host || 'Dashboard de Vantex';

  const up = isShieldUpForHost(host);
  spSiteToggle.checked = up;
  spShieldRing.classList.toggle('off', !up);
  shieldPopover.classList.toggle('shields-off', !up);
  if (typeof window.__setShieldOrbState === 'function') window.__setShieldOrbState(up);
  spStatusWord.textContent = up ? 'ACTIVOS' : 'PAUSADOS';
  spStatusWord.className = 'sp-status-word ' + (up ? 'up' : 'down');
  spStatusSub.textContent = up
    ? 'Protegiendo este sitio contra anuncios y rastreadores'
    : 'Los escudos están desactivados para este sitio';

  const hostCount = host ? await window.vantex.getHostStats(host) : (appSettings.sessionBlockedCount || 0);
  spSiteBlockedNum.textContent = String(hostCount);
  document.getElementById('spTotalBlockedNum').textContent = (appSettings.totalBlockedCount || 0).toLocaleString('es-ES');

  document.getElementById('spLevelSelect').value = appSettings.adblockEnabled ? (appSettings.shieldLevel || 'standard') : 'off';
  document.getElementById('spHttpsToggle').checked = Boolean(appSettings.upgradeHttps);
  document.getElementById('spFpToggle').checked = Boolean(appSettings.blockFingerprinting);
}

shieldBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  const wasHidden = shieldPopover.classList.contains('hidden');
  closeAllPopovers();
  if (wasHidden) {
    await syncShieldPopover();
    shieldPopover.classList.remove('hidden');
  }
});

document.getElementById('spSiteToggle').addEventListener('change', async () => {
  const t = getActiveTab();
  const host = t ? getHostname(t.url) : '';
  if (host) {
    const updated = await window.vantex.toggleHostShield(host);
    applySettings(updated);
    if (t && t.url !== NEWTAB_URL) t.wv.reload();
  } else {
    window.vantex.toggleAdblock();
  }
  setTimeout(syncShieldPopover, 80);
});

document.getElementById('spLevelSelect').addEventListener('change', async (e) => {
  const lvl = e.target.value;
  await updateSetting({ shieldLevel: lvl, adblockEnabled: lvl !== 'off' });
  syncShieldPopover();
});
document.getElementById('spHttpsToggle').addEventListener('change', (e) => updateSetting({ upgradeHttps: e.target.checked }));
document.getElementById('spFpToggle').addEventListener('change', (e) => updateSetting({ blockFingerprinting: e.target.checked }));

document.getElementById('spOpenSettings').addEventListener('click', () => {
  closeAllPopovers();
  openSettingsSection('shields');
});

// ==================== SITE INFO POPOVER, CERTIFICATE VIEWER & PER-SITE SETTINGS ====================
const SITE_PERM_DEFS = [
  { key: 'autoplay', label: 'Reproducción automática', def: 'Permitir (predeterminado)', quick: false },
  { key: 'geolocation', label: 'Ubicación', def: 'Preguntar (predeterminado)', quick: true },
  { key: 'camera', label: 'Cámara', def: 'Preguntar (predeterminado)', quick: true },
  { key: 'microphone', label: 'Micrófono', def: 'Preguntar (predeterminado)', quick: true },
  { key: 'notifications', label: 'Notificaciones', def: 'Preguntar (predeterminado)', quick: true },
  { key: 'javascript', label: 'JavaScript', def: 'Permitir (predeterminado)', quick: false },
  { key: 'images', label: 'Imágenes', def: 'Permitir (predeterminado)', quick: false },
  { key: 'popups', label: 'Ventanas emergentes y redirecciones', def: 'Bloquear (predeterminado)', quick: false },
  { key: 'sound', label: 'Sonido', def: 'Automático (predeterminado)', quick: false },
  { key: 'clipboard', label: 'Portapapeles', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'automatic-downloads', label: 'Descargas automáticas', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'background-sync', label: 'Sincronización en segundo plano', def: 'Bloquear (predeterminado)', quick: false },
  { key: 'sensors', label: 'Sensores de movimiento', def: 'Bloquear (predeterminado)', quick: false },
  { key: 'midi', label: 'Dispositivos MIDI', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'usb', label: 'Dispositivos USB', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'hid', label: 'Dispositivos HID', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'serial', label: 'Puertos serie', def: 'Preguntar (predeterminado)', quick: false },
  { key: 'fullscreen', label: 'Pantalla completa', def: 'Permitir (predeterminado)', quick: false }
];

let currentSiteInfoHost = '';

function showSiteSubView(viewId) {
  ['spMainView', 'spSecView', 'spCookiesView'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', id !== viewId);
  });
}

function applySiteSoundRule(host, perms) {
  tabs.forEach((t) => {
    try {
      if (getHostname(t.url) === host && t.wv) {
        if (perms && perms.sound === 'block') t.wv.setAudioMuted(true);
        else if (!t.muted) t.wv.setAudioMuted(false);
      }
    } catch (_) { }
  });
}

async function renderSitePopoverQuickPerms(host) {
  const wrap = document.getElementById('sitePopPermsQuick');
  const sep = document.getElementById('sitePopPermsSep');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!host) {
    if (sep) sep.classList.add('hidden');
    return;
  }
  const perms = await window.vantex.getSitePermissions(host);
  const activeDefs = SITE_PERM_DEFS.filter((d) => d.quick);
  let shown = 0;
  activeDefs.forEach((def) => {
    const val = perms[def.key] || 'default';
    if (val === 'default' && def.key !== 'microphone') return;
    shown++;
    const row = document.createElement('div');
    row.className = 'si-perm-row';
    const isOn = val === 'allow';
    row.innerHTML = `
      <span class="si-perm-name">${def.label}</span>
      <label class="switch mini"><input type="checkbox" ${isOn ? 'checked' : ''} /><span></span></label>
    `;
    const chk = row.querySelector('input');
    chk.onchange = async () => {
      const nextVal = chk.checked ? 'allow' : 'block';
      await window.vantex.setSitePermission(host, def.key, nextVal);
      showToast(`${def.label}: ${chk.checked ? 'Permitido' : 'Bloqueado'} en ${host}`);
      renderSitePopoverQuickPerms(host);
    };
    wrap.appendChild(row);
    if (val !== 'default') {
      const rst = document.createElement('button');
      rst.className = 'si-reset-pill';
      rst.textContent = 'Restablecer permiso';
      rst.onclick = async () => {
        await window.vantex.setSitePermission(host, def.key, 'default');
        showToast(`Permiso restablecido: ${def.label}`);
        renderSitePopoverQuickPerms(host);
      };
      wrap.appendChild(rst);
    }
  });
  if (sep) sep.classList.toggle('hidden', shown === 0);
}

siteInfoBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  const wasHidden = sitePopover.classList.contains('hidden');
  closeAllPopovers();
  if (!wasHidden) return;
  showSiteSubView('spMainView');
  const t = getActiveTab();
  const host = t ? getHostname(t.url) : '';
  currentSiteInfoHost = host;
  const isHttps = t && /^https:\/\//i.test(t.url);
  document.getElementById('sitePopHost').textContent = host || 'Página interna de Vantex';
  const secLbl = document.getElementById('sitePopSecLbl');
  const secTitle = document.getElementById('siSecStatusTitle');
  const secDesc = document.getElementById('siSecStatusDesc');
  if (!host || isHttps) {
    secLbl.textContent = 'La conexión es segura';
    secLbl.style.color = '#6ee7b7';
    secTitle.textContent = 'La conexión es segura';
    secTitle.style.color = '#6ee7b7';
    secDesc.textContent = 'Tu información (por ejemplo, contraseñas o tarjetas de crédito) es privada cuando se envía a este sitio web.';
  } else {
    secLbl.textContent = 'Conexión no segura';
    secLbl.style.color = '#fda4af';
    secTitle.textContent = 'Conexión no segura (HTTP)';
    secTitle.style.color = '#fda4af';
    secDesc.textContent = 'No introduzcas contraseñas ni datos sensibles en este sitio.';
  }
  await renderSitePopoverQuickPerms(host);
  sitePopover.classList.remove('hidden');
});

['sitePopClose', 'siSecClose', 'siCookiesClose'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.onclick = () => closeAllPopovers();
});
document.getElementById('sitePopSecBtn').onclick = () => {
  document.getElementById('siSecHost').textContent = currentSiteInfoHost || 'Vantex';
  showSiteSubView('spSecView');
};
document.getElementById('siSecBack').onclick = () => showSiteSubView('spMainView');
document.getElementById('sitePopCookiesBtn').onclick = async () => {
  document.getElementById('siCookiesHost').textContent = currentSiteInfoHost || 'Vantex';
  showSiteSubView('spCookiesView');
  const countEl = document.getElementById('siCookiesCount');
  if (!currentSiteInfoHost) {
    countEl.textContent = '0 cookies';
    return;
  }
  const n = await window.vantex.getSiteCookiesCount(currentSiteInfoHost);
  countEl.textContent = `${n} ${n === 1 ? 'cookie en uso' : 'cookies en uso'}`;
};
document.getElementById('siCookiesBack').onclick = () => showSiteSubView('spMainView');

document.getElementById('sitePopClearBtn').addEventListener('click', async () => {
  if (currentSiteInfoHost) {
    await window.vantex.clearSiteData(currentSiteInfoHost);
    showToast(`Cookies y datos eliminados de ${currentSiteInfoHost}`);
    const t = getActiveTab();
    if (t && t.wv) t.wv.reload();
  } else {
    await window.vantex.clearBrowsingData({ cache: true, cookies: true, siteData: true });
    showToast('Cookies y caché eliminados');
  }
  closeAllPopovers();
});

// Certificate Viewer Modal
document.getElementById('siCertBtn').onclick = async () => {
  if (!currentSiteInfoHost) return showToast('Página interna sin certificado TLS');
  closeAllPopovers();
  const modal = document.getElementById('certModal');
  document.getElementById('certModalTitle').textContent = `Visor de certificados: ${currentSiteInfoHost}`;
  const gBody = document.getElementById('certBodyGeneral');
  const dBody = document.getElementById('certBodyDetails');
  gBody.innerHTML = '<div class="cert-loading">Consultando certificado TLS…</div>';
  dBody.innerHTML = '';
  modal.classList.remove('hidden');
  const cert = await window.vantex.getSiteCert(currentSiteInfoHost);
  if (!cert || !cert.ok) {
    gBody.innerHTML = '<div class="cert-loading">No se pudo obtener el certificado TLS de este sitio.</div>';
    return;
  }
  const fmt = (s) => {
    try { return new Date(s).toLocaleString('es-ES', { dateStyle: 'full', timeStyle: 'medium' }); } catch (_) { return s; }
  };
  gBody.innerHTML = `
    <div class="cert-sec">
      <div class="cert-sec-h">Enviado a</div>
      <div class="cert-kv"><span>Nombre común (CN)</span><b>${cert.subjectCN}</b></div>
      <div class="cert-kv"><span>Organización (O)</span><b>${cert.subjectO}</b></div>
      <div class="cert-kv"><span>Unidad organizativa (OU)</span><b>${cert.subjectOU}</b></div>
    </div>
    <div class="cert-sec">
      <div class="cert-sec-h">Emitido por</div>
      <div class="cert-kv"><span>Nombre común (CN)</span><b>${cert.issuerCN}</b></div>
      <div class="cert-kv"><span>Organización (O)</span><b>${cert.issuerO}</b></div>
      <div class="cert-kv"><span>Unidad organizativa (OU)</span><b>${cert.issuerOU}</b></div>
    </div>
    <div class="cert-sec">
      <div class="cert-sec-h">Período de validez</div>
      <div class="cert-kv"><span>Emitido el</span><b>${fmt(cert.validFrom)}</b></div>
      <div class="cert-kv"><span>Vencimiento el</span><b>${fmt(cert.validTo)}</b></div>
    </div>
    <div class="cert-sec">
      <div class="cert-sec-h">Huella digital SHA-256</div>
      <div class="cert-mono">${cert.fingerprint256 || '—'}</div>
    </div>
  `;
  dBody.innerHTML = `
    <div class="cert-sec">
      <div class="cert-sec-h">Información técnica</div>
      <div class="cert-kv"><span>Estado</span><b style="color:${cert.authorized ? '#6ee7b7' : '#fda4af'}">${cert.authorized ? 'Válido y de confianza' : 'No verificado'}</b></div>
      <div class="cert-kv"><span>Protocolo</span><b>${cert.protocol || '—'}</b></div>
      <div class="cert-kv"><span>Cifrado</span><b>${cert.cipher || '—'}</b></div>
      <div class="cert-kv"><span>Número de serie</span><b class="cert-mono-sm">${cert.serialNumber || '—'}</b></div>
    </div>
  `;
};
document.getElementById('certCloseBtn').onclick = () => document.getElementById('certModal').classList.add('hidden');
document.querySelectorAll('.cert-tab').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.cert-tab').forEach((b) => b.classList.toggle('active', b === btn));
    const isGen = btn.dataset.ctab === 'general';
    document.getElementById('certBodyGeneral').classList.toggle('hidden', !isGen);
    document.getElementById('certBodyDetails').classList.toggle('hidden', isGen);
  };
});

// Full Per-Site Settings Page inside Configuración
async function openSiteDetailsPage(host) {
  if (!host) return showToast('Abre primero una web para configurar sus permisos');
  currentSiteInfoHost = host;
  closeAllPopovers();
  openSettingsSection('sitedetails');
  document.getElementById('sdHostTitle').textContent = host;
  const ccEl = document.getElementById('sdCookieCount');
  ccEl.textContent = 'Cargando cookies…';
  const n = await window.vantex.getSiteCookiesCount(host);
  ccEl.textContent = `${n} ${n === 1 ? 'cookie almacenada' : 'cookies almacenadas'}`;

  const perms = await window.vantex.getSitePermissions(host);
  const list = document.getElementById('sdPermsList');
  list.innerHTML = '';
  SITE_PERM_DEFS.forEach((def) => {
    const val = perms[def.key] || 'default';
    const row = document.createElement('div');
    row.className = 'srow';
    const selId = `sd_perm_${def.key}`;
    row.innerHTML = `
      <div><div class="slabel">${def.label}</div></div>
      <select class="sselect sd-perm-select" id="${selId}">
        <option value="default">${def.def}</option>
        <option value="allow">Permitir</option>
        <option value="block">Bloquear</option>
      </select>
    `;
    const sel = row.querySelector('select');
    sel.value = val;
    sel.onchange = async () => {
      const next = await window.vantex.setSitePermission(host, def.key, sel.value);
      if (def.key === 'sound') applySiteSoundRule(host, next);
      showToast(`${def.label} actualizado para ${host}`);
    };
    list.appendChild(row);
    if (window._vxEnhanceSelect) window._vxEnhanceSelect(sel);
  });
}

document.getElementById('sitePopSettingsBtn').onclick = () => openSiteDetailsPage(currentSiteInfoHost);
document.getElementById('sdBackBtn').onclick = () => openSettingsSection('privacy');
document.getElementById('sdClearDataBtn').onclick = async () => {
  if (!currentSiteInfoHost) return;
  await window.vantex.clearSiteData(currentSiteInfoHost);
  document.getElementById('sdCookieCount').textContent = '0 cookies almacenadas';
  showToast(`Datos eliminados de ${currentSiteInfoHost}`);
};
document.getElementById('sdResetPermsBtn').onclick = async () => {
  if (!currentSiteInfoHost) return;
  await window.vantex.resetSitePermissions(currentSiteInfoHost);
  applySiteSoundRule(currentSiteInfoHost, {});
  showToast(`Permisos restablecidos para ${currentSiteInfoHost}`);
  openSiteDetailsPage(currentSiteInfoHost);
};

// ==================== BOOKMARK EDITOR POPOVER ====================
function openBookmarkPopover() {
  const t = getActiveTab();
  if (!t || t.url === NEWTAB_URL) return;
  closeAllPopovers();
  let existing = bookmarks.find((b) => b.url === t.url);
  if (!existing) {
    existing = { title: t.title || t.url, url: t.url };
    bookmarks.push(existing);
    localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
    renderBookmarks();
    syncChrome();
  }
  document.getElementById('bmEditName').value = existing.title;
  document.getElementById('bmEditUrl').value = existing.url;
  bmPopover.classList.remove('hidden');
  document.getElementById('bmEditName').focus();
}

bookmarkBtn.addEventListener('click', (e) => { e.stopPropagation(); openBookmarkPopover(); });
document.getElementById('quickBookmarkBtn').addEventListener('click', (e) => { e.stopPropagation(); openBookmarkPopover(); });

document.getElementById('bmSaveBtn').addEventListener('click', () => {
  const t = getActiveTab();
  const name = document.getElementById('bmEditName').value.trim();
  const url = document.getElementById('bmEditUrl').value.trim();
  if (t && url) {
    const idx = bookmarks.findIndex((b) => b.url === t.url || b.url === url);
    if (idx >= 0) bookmarks[idx] = { title: name || url, url };
    else bookmarks.push({ title: name || url, url });
    localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
    renderBookmarks();
    syncChrome();
  }
  bmPopover.classList.add('hidden');
});

document.getElementById('bmRemoveBtn').addEventListener('click', () => {
  const url = document.getElementById('bmEditUrl').value.trim();
  bookmarks = bookmarks.filter((b) => b.url !== url);
  localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
  renderBookmarks();
  syncChrome();
  bmPopover.classList.add('hidden');
  showToast('Marcador eliminado');
});

// ==================== TAB SEARCH POPOVER ====================
function renderTabSearch() {
  const q = document.getElementById('tabSearchInput').value.trim().toLowerCase();
  const openEl = document.getElementById('tsOpenList');
  const closedEl = document.getElementById('tsClosedList');
  openEl.innerHTML = '';
  closedEl.innerHTML = '';

  tabs
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q))
    .forEach((t) => {
      const row = document.createElement('div');
      row.className = 'ts-item';
      row.innerHTML = `
        <img src="${t.favicon || getFaviconForUrl(t.url)}" alt="" />
        <div class="ts-item-txt">
          <div class="ts-item-t">${t.title}</div>
          <div class="ts-item-u">${t.url}</div>
        </div>
      `;
      row.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
      row.addEventListener('click', () => {
        activateTab(t.id);
        closeAllPopovers();
      });
      openEl.appendChild(row);
    });

  document.getElementById('tsClosedLbl').classList.toggle('hidden', closedTabs.length === 0);
  closedTabs
    .filter((c) => !q || c.title.toLowerCase().includes(q) || c.url.toLowerCase().includes(q))
    .slice(0, 8)
    .forEach((c, idx) => {
      const row = document.createElement('div');
      row.className = 'ts-item';
      row.innerHTML = `
        <img src="${getFaviconForUrl(c.url, c.favicon)}" alt="" />
        <div class="ts-item-txt">
          <div class="ts-item-t">${c.title}</div>
          <div class="ts-item-u">${c.url}</div>
        </div>
      `;
      row.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
      row.addEventListener('click', () => {
        closedTabs.splice(idx, 1);
        createTab(c.url);
        closeAllPopovers();
      });
      closedEl.appendChild(row);
    });
}

document.getElementById('tabSearchBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const wasHidden = tabSearchPopover.classList.contains('hidden');
  closeAllPopovers();
  if (wasHidden) {
    document.getElementById('tabSearchInput').value = '';
    renderTabSearch();
    tabSearchPopover.classList.remove('hidden');
    document.getElementById('tabSearchInput').focus();
  }
});
document.getElementById('tabSearchInput').addEventListener('input', renderTabSearch);

// ==================== BRAVE HAMBURGER MENU & TAB CONTEXT MENU ====================
document.getElementById('appMenuBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const wasHidden = appMenu.classList.contains('hidden');
  closeAllPopovers();
  if (wasHidden) appMenu.classList.remove('hidden');
});

appMenu.querySelectorAll('.am-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cmd = btn.dataset.cmd;
    closeAllPopovers();
    const t = getActiveTab();
    if (cmd === 'new-tab') createTab(NEWTAB_URL);
    else if (cmd === 'new-window') window.vantex.newWindow();
    else if (cmd === 'new-incognito') window.vantex.newIncognito();
    else if (cmd === 'bookmarks') openDrawer('bookmarks');
    else if (cmd === 'history') openDrawer('history');
    else if (cmd === 'downloads') openDrawer('downloads');
    else if (cmd === 'shields') openSettingsSection('shields');
    else if (cmd === 'find') openFindBar();
    else if (cmd === 'print') { if (t && t.url !== NEWTAB_URL) t.wv.print(); }
    else if (cmd === 'devtools') { if (t && t.url !== NEWTAB_URL) t.wv.openDevTools(); }
    else if (cmd === 'settings') openSettingsSection('general');
    else if (cmd === 'quit') window.vantex.quit();
  });
});

function changeZoom(delta, reset = false) {
  const t = getActiveTab();
  if (!t || t.url === NEWTAB_URL) return;
  t.zoom = reset ? 0 : Math.max(-3, Math.min(3, (t.zoom || 0) + delta));
  try { t.wv.setZoomLevel(t.zoom); } catch (_) { }
  syncChrome();
}

document.getElementById('menuZoomIn').addEventListener('click', (e) => { e.stopPropagation(); changeZoom(0.5); });
document.getElementById('menuZoomOut').addEventListener('click', (e) => { e.stopPropagation(); changeZoom(-0.5); });
document.getElementById('menuFullscreen').addEventListener('click', () => { closeAllPopovers(); window.vantex.fullscreen(); });
zoomPill.addEventListener('click', () => changeZoom(0, true));

tabCtxMenu.querySelectorAll('.am-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cmd = btn.dataset.tcmd;
    const t = tabs.find((x) => x.id === ctxTabId);
    closeAllPopovers();
    if (!t) return;
    if (cmd === 'new-right') createTab(NEWTAB_URL, { afterTabId: t.id });
    else if (cmd === 'reload') { if (t.url !== NEWTAB_URL) t.wv.reload(); }
    else if (cmd === 'duplicate') createTab(t.url, { afterTabId: t.id });
    else if (cmd === 'pin') togglePinTab(t.id);
    else if (cmd === 'mute') toggleMuteTab(t.id);
    else if (cmd === 'close-others') {
      tabs.filter((x) => x.id !== t.id && !x.pinned).map((x) => x.id).forEach(closeTab);
    } else if (cmd === 'close') closeTab(t.id);
  });
});

// ==================== OMNIBOX AUTOCOMPLETE ====================
urlInput.addEventListener('focus', () => urlInput.select());

urlInput.addEventListener('input', () => {
  const q = urlInput.value.trim().toLowerCase();
  if (!q) {
    omniSuggestions.classList.add('hidden');
    return;
  }
  const pool = [...bookmarks, ...historyList];
  const seen = new Set();
  const matches = [];
  for (const item of pool) {
    if (!item.url || seen.has(item.url)) continue;
    if ((item.title || '').toLowerCase().includes(q) || item.url.toLowerCase().includes(q)) {
      seen.add(item.url);
      matches.push(item);
      if (matches.length >= 6) break;
    }
  }
  if (matches.length === 0) {
    omniSuggestions.classList.add('hidden');
    return;
  }
  omniSuggestions.innerHTML = '';
  matches.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'sug-item';
    row.innerHTML = `
      <img class="sug-fav" src="${getFaviconForUrl(m.url)}" alt="" />
      <span class="sug-title">${m.title || m.url}</span>
      <span class="sug-url">${m.url}</span>
    `;
    row.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
    row.addEventListener('mousedown', (e) => {
      e.preventDefault();
      navigateActive(m.url);
    });
    omniSuggestions.appendChild(row);
  });
  omniSuggestions.classList.remove('hidden');
});

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    omniSuggestions.classList.add('hidden');
    urlInput.blur();
    navigateActive(urlInput.value);
  } else if (e.key === 'Escape') {
    omniSuggestions.classList.add('hidden');
    syncChrome();
    urlInput.blur();
  }
});

// Close popovers on outside click
document.addEventListener('click', (e) => {
  if (
    !shieldPopover.contains(e.target) &&
    !sitePopover.contains(e.target) &&
    !bmPopover.contains(e.target) &&
    !tabSearchPopover.contains(e.target) &&
    !appMenu.contains(e.target) &&
    !tabCtxMenu.contains(e.target) &&
    !document.getElementById('bmCtxMenu')?.contains(e.target) &&
    !document.getElementById('bmOverflowPopover')?.contains(e.target) &&
    !e.target.closest('#omniboxWrap')
  ) {
    closeAllPopovers();
  }
});

// ==================== TOOLBAR & SIDEBAR CONTROLS ====================
document.getElementById('minBtn').onclick = () => window.vantex.minimize();
document.getElementById('maxBtn').onclick = () => window.vantex.maximize();
document.getElementById('closeBtn').onclick = () => window.vantex.close();
document.getElementById('newTabBtn').onclick = () => createTab(NEWTAB_URL);
document.getElementById('backBtn').onclick = () => navigateActiveTab('back');
document.getElementById('fwdBtn').onclick = () => navigateActiveTab('forward');

let lastNavCmdAt = 0;
let lastNavCmdDir = '';

function navigateActiveTab(dir) {
  const now = performance.now();
  if (now - lastNavCmdAt < 140 && lastNavCmdDir === dir) return;
  lastNavCmdAt = now;
  lastNavCmdDir = dir;

  if (dir === 'back' && !settingsOverlay.classList.contains('hidden')) {
    settingsOverlay.classList.add('hidden');
    syncChrome();
    return;
  }

  const t = getActiveTab();
  if (!t || !t.segments) return;
  const curSeg = t.segments[t.segIdx];

  if (dir === 'back') {
    if (curSeg && curSeg.kind === 'web' && t._activeWebSeg === curSeg && t._wvDomReady) {
      let wvBack = false;
      try { wvBack = t.wv.canGoBack(); } catch (_) { }
      if (wvBack) {
        try { t.wv.goBack(); } catch (_) { }
        return;
      }
    }
    if (t.segIdx > 0) {
      t.segIdx--;
      renderTabSegment(t, t.segments[t.segIdx], true);
    }
  } else if (dir === 'forward') {
    if (curSeg && curSeg.kind === 'web' && t._activeWebSeg === curSeg && t._wvDomReady) {
      let wvFwd = false;
      try { wvFwd = t.wv.canGoForward(); } catch (_) { }
      if (wvFwd) {
        try { t.wv.goForward(); } catch (_) { }
        return;
      }
    }
    if (t.segIdx < t.segments.length - 1) {
      t.segIdx++;
      renderTabSegment(t, t.segments[t.segIdx], true);
    }
  }
}

if (window.vantex.onNav) {
  window.vantex.onNav((dir) => navigateActiveTab(dir));
}

function onHostSideMouse(e) {
  if (e.button === 3) { e.preventDefault(); navigateActiveTab('back'); }
  else if (e.button === 4) { e.preventDefault(); navigateActiveTab('forward'); }
}
window.addEventListener('mouseup', onHostSideMouse, true);
window.addEventListener('auxclick', onHostSideMouse, true);
document.getElementById('reloadBtn').onclick = () => {
  const t = getActiveTab();
  if (!t || t.url === NEWTAB_URL) return;
  if (t.loading) t.wv.stop();
  else t.wv.reload();
};
document.getElementById('homeBtn').onclick = () => navigateActive(NEWTAB_URL);
document.getElementById('bmAppsBtn').onclick = () => navigateActive(NEWTAB_URL);
document.getElementById('bmOverflowBtn').onclick = (e) => {
  e.stopPropagation();
  const pop = document.getElementById('bmOverflowPopover');
  const btn = document.getElementById('bmOverflowBtn');
  const wasHidden = pop.classList.contains('hidden');
  closeAllPopovers();
  if (!wasHidden) return;
  updateBookmarksOverflow();
  if (hiddenBookmarkIndices.length === 0) return;
  populateBookmarksOverflowPopover();
  btn?.classList.add('active-toggle');
  pop.classList.remove('hidden');
};
document.getElementById('incognitoBtn').onclick = () => window.vantex.newIncognito();
document.getElementById('downloadsBtn').onclick = () => openDrawer('downloads');
document.getElementById('drawerClose').onclick = () => { drawer.classList.add('hidden'); drawerMode = null; };

document.getElementById('sidebarToggleBtn').onclick = () => updateSetting({ showSidebarButton: !appSettings.showSidebarButton });
document.getElementById('bsNewTab').onclick = () => navigateActive(NEWTAB_URL);
document.getElementById('bsShields').onclick = () => openSettingsSection('shields');
document.getElementById('bsBookmarks').onclick = () => openDrawer('bookmarks');
document.getElementById('bsHistory').onclick = () => openDrawer('history');
document.getElementById('bsDownloads').onclick = () => openDrawer('downloads');
document.getElementById('bsSettings').onclick = () => openSettingsSection('general');

document.getElementById('heroSearchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('heroSearchInput');
  navigateActive(input.value);
  input.value = '';
});

document.getElementById('ntCustomizeBtn').onclick = () => openSettingsSection('appearance');

// Quick link modal
document.getElementById('qlCancelBtn').onclick = () => document.getElementById('qlModal').classList.add('hidden');
document.getElementById('qlSaveBtn').onclick = () => {
  const name = document.getElementById('qlNameInput').value.trim();
  const rawUrl = document.getElementById('qlUrlInput').value.trim();
  if (!rawUrl) return;
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
  quickLinks.push({ name: name || getHostname(url) || url, url });
  localStorage.setItem('vantex_quicklinks', JSON.stringify(quickLinks));
  renderQuickLinks();
  document.getElementById('qlModal').classList.add('hidden');
};

// ==================== FIND IN PAGE ====================
function openFindBar() {
  findBar.classList.remove('hidden');
  findInput.focus();
  findInput.select();
}
document.getElementById('findTriggerBtn').onclick = openFindBar;

function runFind(forward = true) {
  const t = getActiveTab();
  const q = findInput.value;
  if (!t || t.url === NEWTAB_URL || !q) return;
  t.wv.findInPage(q, { forward, findNext: true });
}
findInput.addEventListener('input', () => {
  const t = getActiveTab();
  if (!t || t.url === NEWTAB_URL) return;
  if (findInput.value) t.wv.findInPage(findInput.value);
  else t.wv.stopFindInPage('clearSelection');
});
findInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runFind(!e.shiftKey);
  if (e.key === 'Escape') closeFindBar();
});
function closeFindBar() {
  findBar.classList.add('hidden');
  const t = getActiveTab();
  if (t && t.url !== NEWTAB_URL) t.wv.stopFindInPage('clearSelection');
}
document.getElementById('findPrevBtn').onclick = () => runFind(false);
document.getElementById('findNextBtn').onclick = () => runFind(true);
document.getElementById('findCloseBtn').onclick = closeFindBar;

// ==================== FULL BRAVE SETTINGS PAGE ====================
function openSettingsSection(secId = 'general') {
  closeAllPopovers();
  settingsOverlay.classList.remove('hidden');
  document.getElementById('settingsSearch').value = '';
  document.querySelectorAll('.srow').forEach((r) => { r.style.display = ''; });
  document.querySelectorAll('.snav').forEach((b) => b.classList.toggle('active', b.dataset.sec === secId));
  document.querySelectorAll('.ssec').forEach((s) => s.classList.toggle('active', s.id === 'sec-' + secId));
  document.getElementById('startupUrlRow').classList.toggle('hidden', appSettings.startupMode !== 'custom');
  if (secId === 'passwords') renderPasswordsList();
}

let pendingPassword = null;
function promptSavePassword(creds) {
  pendingPassword = creds;
  document.getElementById('pwPromptHost').textContent = creds.origin;
  document.getElementById('pwPromptUser').textContent = creds.username || '(sin usuario)';
  document.getElementById('pwPopover').classList.remove('hidden');
}

document.getElementById('pwNeverBtn').onclick = () => {
  pendingPassword = null;
  document.getElementById('pwPopover').classList.add('hidden');
};

document.getElementById('pwSaveBtn').onclick = async () => {
  if (pendingPassword) {
    await window.vantex.savePassword(pendingPassword);
    pendingPassword = null;
    showToast('Contraseña guardada y cifrada');
  }
  document.getElementById('pwPopover').classList.add('hidden');
};

async function renderPasswordsList() {
  const wrap = document.getElementById('pwList');
  const list = await window.vantex.getPasswords();
  wrap.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'pw-mgr-head';
  head.innerHTML = `<h3>Contraseñas guardadas</h3><button class="mini-btn" id="pwAddManualBtn">Añadir</button>`;
  head.innerHTML = `<h3>Contraseñas guardadas</h3><div style="display:flex;gap:8px;"><button class="mini-btn" id="pwImportCsvBtn">Importar CSV</button><button class="mini-btn" id="pwAddManualBtn">Añadir</button><input type="file" id="pwCsvInput" accept=".csv" class="hidden" /></div>`;
  wrap.appendChild(head);

  const csvInput = head.querySelector('#pwCsvInput');
  head.querySelector('#pwImportCsvBtn').onclick = () => csvInput.click();
  csvInput.onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    let imported = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
      if (!cols || cols.length < 4) continue;
      const clean = (s) => (s || '').replace(/^"|"$/g, '').trim();
      const origin = clean(cols[1]);
      const username = clean(cols[2]);
      const password = clean(cols[3]);
      if (origin && password) {
        let orig = origin;
        try { orig = new URL(origin).origin; } catch (_) { }
        await window.vantex.savePassword({ origin: orig, username, password });
        imported++;
      }
    }
    showToast(`${imported} contraseñas importadas y cifradas`);
    renderPasswordsList();
  };

  head.querySelector('#pwAddManualBtn').onclick = () => {
    const origin = prompt('Sitio web (ej. https://github.com):');
    if (!origin) return;
    const username = prompt('Usuario o correo:') || '';
    const password = prompt('Contraseña:');
    if (!password) return;
    window.vantex.savePassword({ origin: origin.trim(), username: username.trim(), password }).then(() => {
      showToast('Contraseña guardada');
      renderPasswordsList();
    });
  };

  if (!list || list.length === 0) {
    wrap.innerHTML += '<div class="pw-card-list"><div class="empty-msg">No hay contraseñas guardadas todavía.</div></div>';
    return;
  }

  // Group by hostname like Brave/Chrome
  const groups = new Map();
  list.forEach((p) => {
    let host = p.origin;
    try { host = new URL(p.origin).hostname; } catch (_) { }
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host).push(p);
  });

  const card = document.createElement('div');
  card.className = 'pw-card-list';
  for (const [host, entries] of groups.entries()) {
    const row = document.createElement('div');
    row.className = 'pw-row';
    const fav = getFaviconForUrl(entries[0].origin);
    const cntText = entries.length > 1 ? `${entries.length} cuentas` : '';
    row.innerHTML = `
      <img src="${fav}" alt="" />
      <span class="pw-row-host">${host}</span>
      <span class="pw-row-cnt">${cntText}</span>
      <span class="pw-row-chev">▸</span>
    `;
    row.querySelector('img').onerror = function () { this.src = FALLBACK_GLOBE_SVG; };
    row.onclick = () => renderPasswordDetail(host, entries);
    card.appendChild(row);
  }
  wrap.appendChild(card);
}

function renderPasswordDetail(host, entries) {
  const wrap = document.getElementById('pwList');
  wrap.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'ssub-head';
  head.style.marginTop = '18px';
  head.innerHTML = `
    <button class="ssub-back" id="pwBackBtn">←</button>
    <img src="${getFaviconForUrl(entries[0].origin)}" alt="" style="width:22px;height:22px;border-radius:4px;" />
    <h2>${host}</h2>
  `;
  head.querySelector('#pwBackBtn').onclick = () => renderPasswordsList();
  wrap.appendChild(head);

  entries.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'pw-detail-card';
    card.style.marginBottom = '12px';
    card.innerHTML = `
      <div class="pw-detail-grid">
        <div>
          <div class="pw-field-lbl">Nombre de usuario</div>
          <div class="pw-field-box">
            <span>${p.username || '(sin usuario)'}</span>
            <button class="pw-copy-user" title="Copiar usuario">⧉</button>
          </div>
        </div>
        <div>
          <div class="pw-field-lbl">Sitio web</div>
          <div class="pw-field-box" style="background:transparent;border-color:transparent;padding-left:0;">
            <a href="#" class="pw-open-site" style="color:var(--accent-2);text-decoration:underline;">${host}</a>
          </div>
        </div>
        <div>
          <div class="pw-field-lbl">Contraseña</div>
          <div class="pw-field-box">
            <span class="pw-secret">••••••••••••</span>
            <span>
              <button class="pw-reveal" title="Mostrar/ocultar">👁</button>
              <button class="pw-copy-pass" title="Copiar contraseña">⧉</button>
            </span>
          </div>
        </div>
        <div>
          <div class="pw-field-lbl">Almacenamiento</div>
          <div class="pw-field-box" style="color:var(--green);">Cifrada con Windows DPAPI</div>
        </div>
      </div>
      <div class="pw-detail-actions">
        <button class="danger-ghost-btn pw-del">Eliminar</button>
      </div>
    `;
    let shown = false;
    let verified = false;
    card.querySelector('.pw-reveal').onclick = async () => {
      if (!shown && !verified) {
        const ok = await window.vantex.verifyWindowsAuth();
        if (!ok) return;
        verified = true;
      }
      shown = !shown;
      card.querySelector('.pw-secret').textContent = shown ? p.password : '••••••••••••';
    };
    card.querySelector('.pw-copy-user').onclick = () => {
      navigator.clipboard.writeText(p.username || '');
      showToast('Usuario copiado');
    };
    card.querySelector('.pw-copy-pass').onclick = async () => {
      if (!verified) {
        const ok = await window.vantex.verifyWindowsAuth();
        if (!ok) return;
        verified = true;
      }
      navigator.clipboard.writeText(p.password || '');
      showToast('Contraseña copiada');
    };
    card.querySelector('.pw-open-site').onclick = (e) => {
      e.preventDefault();
      settingsOverlay.classList.add('hidden');
      navigateActive(p.origin);
    };
    card.querySelector('.pw-del').onclick = async () => {
      await window.vantex.deletePassword(p.id);
      showToast('Contraseña eliminada');
      renderPasswordsList();
    };
    wrap.appendChild(card);
  });
}

document.getElementById('settingsBtn').onclick = () => {
  if (!settingsOverlay.classList.contains('hidden')) settingsOverlay.classList.add('hidden');
  else openSettingsSection('general');
};
document.getElementById('settingsCloseBtn').onclick = () => settingsOverlay.classList.add('hidden');

document.querySelectorAll('.snav').forEach((btn) => {
  btn.addEventListener('click', () => openSettingsSection(btn.dataset.sec));
});

// Real Live Settings Search across ALL rows
document.getElementById('settingsSearch').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  if (!q) {
    const activeBtn = document.querySelector('.snav.active') || document.querySelector('.snav');
    openSettingsSection(activeBtn.dataset.sec);
    return;
  }
  document.querySelectorAll('.ssec').forEach((sec) => {
    let anyMatch = false;
    sec.querySelectorAll('.srow, .sc-row').forEach((row) => {
      const match = row.textContent.toLowerCase().includes(q);
      row.style.display = match ? '' : 'none';
      if (match) anyMatch = true;
    });
    sec.classList.toggle('active', anyMatch);
  });
});

async function updateSetting(patch) {
  const updated = await window.vantex.saveSettings(patch);
  applySettings(updated);
  if ('hardwareAcceleration' in patch || 'spellCheck' in patch) {
    const needsRestart =
      appSettings.hardwareAcceleration !== initialHwAccel || appSettings.spellCheck !== initialSpellCheck;
    restartBanner.classList.toggle('hidden', !needsRestart);
  }
}

document.getElementById('optStartupMode').onchange = (e) => updateSetting({ startupMode: e.target.value });
document.getElementById('optStartupUrl').onchange = (e) => updateSetting({ startupUrl: e.target.value.trim() });
document.getElementById('optSearchEngine').onchange = (e) => updateSetting({ searchEngine: e.target.value });
document.getElementById('optShowBookmarks').onchange = (e) => updateSetting({ showBookmarksBar: e.target.checked });
document.getElementById('optShowHomeBtn').onchange = (e) => updateSetting({ showHomeButton: e.target.checked });
document.getElementById('optShowSidebar').onchange = (e) => updateSetting({ showSidebarButton: e.target.checked });
document.getElementById('optCompactMode').onchange = (e) => updateSetting({ compactMode: e.target.checked });
document.getElementById('optShowShieldCount').onchange = (e) => updateSetting({ showShieldCount: e.target.checked });
document.getElementById('optCloseOnLastTab').onchange = (e) => updateSetting({ closeOnLastTab: e.target.checked });
document.getElementById('optDefaultZoom').onchange = (e) => updateSetting({ defaultZoom: Number(e.target.value) });
document.getElementById('optShowStatsWidget').onchange = (e) => updateSetting({ showStatsWidget: e.target.checked });
document.getElementById('optShowClockWidget').onchange = (e) => updateSetting({ showClockWidget: e.target.checked });
document.getElementById('optShowQuickLinks').onchange = (e) => updateSetting({ showQuickLinks: e.target.checked });
document.getElementById('optNeonGlow').onchange = (e) => updateSetting({ neonGlow: e.target.checked });
document.getElementById('optShieldLevel').onchange = (e) => {
  const lvl = e.target.value;
  updateSetting({ shieldLevel: lvl, adblockEnabled: lvl !== 'off' });
};
document.getElementById('optUpgradeHttps').onchange = (e) => updateSetting({ upgradeHttps: e.target.checked });
document.getElementById('optBlockFp').onchange = (e) => updateSetting({ blockFingerprinting: e.target.checked });
document.getElementById('saveCustomFiltersBtn').onclick = () => {
  const list = document
    .getElementById('optCustomFilters')
    .value.split('\n')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  updateSetting({ customBlockedDomains: list });
  showToast(`Filtros guardados (${list.length})`);
};
document.getElementById('optDnt').onchange = (e) => updateSetting({ doNotTrack: e.target.checked });
document.getElementById('optPermNotif').onchange = (e) =>
  updateSetting({ permissions: { ...appSettings.permissions, notifications: e.target.value } });
document.getElementById('optPermGeo').onchange = (e) =>
  updateSetting({ permissions: { ...appSettings.permissions, geolocation: e.target.value } });
const optPermMediaEl = document.getElementById('optPermMedia');
if (optPermMediaEl) {
  optPermMediaEl.onchange = (e) =>
    updateSetting({ permissions: { ...appSettings.permissions, media: e.target.value } });
}
document.getElementById('changeDownloadsDirBtn').onclick = async () => {
  const picked = await window.vantex.pickDownloadsFolder();
  if (picked) showToast('Carpeta de descargas actualizada');
};
document.getElementById('optAskSave').onchange = (e) => updateSetting({ askWhereToSave: e.target.checked });
document.getElementById('optHwAccel').onchange = (e) => updateSetting({ hardwareAcceleration: e.target.checked });
document.getElementById('optSpellCheck').onchange = (e) => updateSetting({ spellCheck: e.target.checked });
document.getElementById('optClearCacheExit').onchange = (e) => updateSetting({ clearCacheOnExit: e.target.checked });
document.getElementById('optAccentCustom').onchange = (e) => updateSetting({ accentColor: e.target.value });
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => updateSetting({ accentColor: btn.dataset.color }));
});
const optAcc2El = document.getElementById('optAccent2Custom');
if (optAcc2El) optAcc2El.onchange = (e) => updateSetting({ accentColor2: e.target.value });
document.querySelectorAll('.swatch2').forEach((btn) => {
  btn.addEventListener('click', () => updateSetting({ accentColor2: btn.dataset.color2 }));
});
document.querySelectorAll('.preset-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    updateSetting({ accentColor: btn.dataset.p1, accentColor2: btn.dataset.p2, colorMode: 'gradient' });
    showToast(`Tema aplicado: ${btn.textContent}`);
  });
});
const optColorModeEl = document.getElementById('optColorMode');
if (optColorModeEl) optColorModeEl.onchange = (e) => updateSetting({ colorMode: e.target.value });
const optGradAngleEl = document.getElementById('optGradAngle');
if (optGradAngleEl) optGradAngleEl.onchange = (e) => updateSetting({ gradientAngle: e.target.value });
const optGlowEl = document.getElementById('optGlowIntensity');
if (optGlowEl) {
  optGlowEl.oninput = (e) => {
    const v = Number(e.target.value);
    document.getElementById('optGlowVal').textContent = `${v}%`;
    applySettings({ glowIntensity: v });
  };
  optGlowEl.onchange = (e) => updateSetting({ glowIntensity: Number(e.target.value) });
}
const optGlassEl = document.getElementById('optGlassIntensity');
if (optGlassEl) {
  optGlassEl.oninput = (e) => {
    const v = Number(e.target.value);
    document.getElementById('optGlassVal').textContent = `${v}%`;
    applySettings({ glassIntensity: v });
  };
  optGlassEl.onchange = (e) => updateSetting({ glassIntensity: Number(e.target.value) });
}

document.getElementById('clearDataBtn').onclick = async () => {
  await window.vantex.clearBrowsingData({ cache: true, cookies: true, siteData: true });
  historyList = [];
  localStorage.setItem('vantex_history', '[]');
  if (drawerMode === 'history') renderDrawer();
  showToast('Historial, cookies y caché eliminados');
};

document.getElementById('resetSettingsBtn').onclick = async () => {
  const fresh = await window.vantex.resetSettings();
  applySettings(fresh);
  showToast('Configuración restablecida de fábrica');
};

document.getElementById('relaunchBtn').onclick = () => window.vantex.relaunch();

// ==================== IPC LISTENERS ====================
window.vantex.onWindowMaximized((max) => {
  appShell.classList.toggle('maximized', max);
  const maxIcon = document.getElementById('maxIcon');
  if (max) {
    maxIcon.innerHTML = `<rect x="1.8" y="3.4" width="6.8" height="6.8" rx="1" stroke="currentColor" stroke-width="1.15"/><path d="M3.8 3.4V2.1h6.1v6.1H8.6" stroke="currentColor" stroke-width="1.15"/>`;
  } else {
    maxIcon.innerHTML = `<rect x="2" y="2" width="8" height="8" rx="1.3" stroke="currentColor" stroke-width="1.15"/>`;
  }
});

window.vantex.onWindowResizing((resizing) => {
  appShell.classList.toggle('resizing', resizing);
});

window.vantex.onUpdateAvailable((upd) => {
  if (upd && upd.updateAvailable) {
    document.getElementById('updateModalDesc').textContent =
      `La versión ${upd.version} ya está disponible. Debes actualizar Vantex Browser para continuar.`;
    document.getElementById('updateNowBtn').onclick = () => {
      persistSessionTabs();
      window.vantex.launchInstaller(upd.installerPath);
    };
    document.getElementById('updateModal').classList.remove('hidden');
  }
});

window.vantex.onAdblockStats((st) => {
  appSettings.sessionBlockedCount = st.sessionCount;
  appSettings.totalBlockedCount = st.totalCount;
  appSettings.totalBytesSaved = st.totalBytesSaved;
  updateDashboardStats();
  const t = getActiveTab();
  const host = t ? getHostname(t.url) : '';
  if (!host || host === st.host) {
    shieldCount.textContent = String(host ? st.hostCount : st.sessionCount);
    document.getElementById('spSiteBlockedNum').textContent = String(host ? st.hostCount : st.sessionCount);
  }
});

window.vantex.onSettingsUpdated((s) => applySettings(s));

if (window.vantex.onFaviconCached) {
  window.vantex.onFaviconCached((info) => {
    if (!info || !info.dataUrl) return;
    document.querySelectorAll('img[data-bm-url]').forEach((img) => {
      try {
        const u = new URL(img.dataset.bmUrl);
        if (u.origin.toLowerCase() === info.origin || u.hostname.toLowerCase() === info.host) {
          img.src = info.dataUrl;
        }
      } catch (_) { }
    });
  });
}

window.vantex.onDownloadUpdate((d) => {
  downloads.set(d.id, d);
  const dot = document.getElementById('dlDot');
  if (d.state === 'progressing') dot.classList.remove('hidden');
  else if (d.state === 'completed') {
    dot.classList.add('hidden');
    showToast(`Descarga completada: ${d.filename}`);
  }
  if (drawerMode === 'downloads') renderDrawer();
});

window.vantex.onOpenUrlInTab((url) => createTab(url));
window.vantex.onSearchTextInTab((txt) => createTab(normalizeUrl(txt)));

// ==================== GLOBAL KEYBOARD SHORTCUTS ====================
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.key === 'F11') { e.preventDefault(); window.vantex.fullscreen(); }
  else if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && k === 'i')) {
    e.preventDefault();
    const t = getActiveTab();
    if (t && t.url !== NEWTAB_URL) t.wv.openDevTools();
  }
  else if (e.ctrlKey && e.shiftKey && k === 'n') { e.preventDefault(); window.vantex.newIncognito(); }
  else if (e.ctrlKey && !e.shiftKey && k === 'n') { e.preventDefault(); window.vantex.newWindow(); }
  else if (e.ctrlKey && e.shiftKey && k === 't') { e.preventDefault(); reopenClosedTab(); }
  else if (e.ctrlKey && !e.shiftKey && k === 't') { e.preventDefault(); createTab(NEWTAB_URL); }
  else if (e.ctrlKey && k === 'w') { e.preventDefault(); if (activeTabId) closeTab(activeTabId); }
  else if (e.ctrlKey && k === 'l') { e.preventDefault(); urlInput.focus(); urlInput.select(); }
  else if (e.ctrlKey && k === 'd') { e.preventDefault(); openBookmarkPopover(); }
  else if (e.ctrlKey && e.shiftKey && k === 'b') { e.preventDefault(); updateSetting({ showBookmarksBar: !appSettings.showBookmarksBar }); }
  else if (e.ctrlKey && !e.shiftKey && k === 'b') { e.preventDefault(); updateSetting({ showSidebarButton: !appSettings.showSidebarButton }); }
  else if (e.ctrlKey && k === 'h') { e.preventDefault(); openDrawer('history'); }
  else if (e.ctrlKey && k === 'j') { e.preventDefault(); openDrawer('downloads'); }
  else if (e.ctrlKey && k === 'p') { e.preventDefault(); const t = getActiveTab(); if (t && t.url !== NEWTAB_URL) t.wv.print(); }
  else if (e.ctrlKey && k === 'r') { e.preventDefault(); const t = getActiveTab(); if (t && t.url !== NEWTAB_URL) t.wv.reload(); }
  else if (e.ctrlKey && k === 'f') { e.preventDefault(); openFindBar(); }
  else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); navigateActiveTab('back'); }
  else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); navigateActiveTab('forward'); }
  else if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); changeZoom(0.5); }
  else if (e.ctrlKey && e.key === '-') { e.preventDefault(); changeZoom(-0.5); }
  else if (e.ctrlKey && e.key === '0') { e.preventDefault(); changeZoom(0, true); }
});

// ==================== BOOT ====================
(async () => {
  const s = await window.vantex.getSettings();
  initialHwAccel = Boolean(s.hardwareAcceleration);
  initialSpellCheck = Boolean(s.spellCheck);
  if (s.version) {
    document.getElementById('aboutVersion').textContent = s.version;
    document.getElementById('sidebarVer').textContent = 'v' + s.version;
  }
  if (s.versions) {
    document.getElementById('verChrome').textContent = s.versions.chrome || '—';
    document.getElementById('verElectron').textContent = s.versions.electron || '—';
    document.getElementById('verV8').textContent = s.versions.v8 || '—';
  }
  applySettings(s);
  renderQuickLinks();
  renderBookmarks();

  // One-time auto-import from Brave CSV & HTML exports in VantexBrowser folder
  try {
    const imp = await window.vantex.importBraveFolderFiles();
    if (imp && !imp.skipped) {
      if (Array.isArray(imp.bookmarks) && imp.bookmarks.length > 0) {
        const seen = new Set(bookmarks.map((b) => b.url));
        imp.bookmarks.forEach((b) => {
          if (!seen.has(b.url)) {
            bookmarks.push(b);
            seen.add(b.url);
          }
        });
        localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
        renderBookmarks();
      }
      if (imp.pwCount > 0 || imp.bmCount > 0) {
        showToast(`Importado de Brave: ${imp.pwCount} contraseñas y ${imp.bmCount} marcadores`);
      }
    }
  } catch (_) { }

  if (initialQueryUrl) {
    createTab(initialQueryUrl);
  } else if (!isIncognito && (s.restoreOnce || s.startupMode === 'restore') && Array.isArray(s.lastTabs) && s.lastTabs.length > 0) {
    if (s.restoreOnce) window.vantex.saveSettings({ restoreOnce: false });
    s.lastTabs.forEach((u, idx) => createTab(u, { activate: idx === s.lastTabs.length - 1 }));
  } else if (!isIncognito && s.startupMode === 'custom' && s.startupUrl) {
    createTab(s.startupUrl);
  } else {
    createTab(NEWTAB_URL);
  }

  // Mandatory update check on startup
  const upd = await window.vantex.checkForUpdates();
  if (upd && upd.updateAvailable) {
    document.getElementById('updateModalDesc').textContent =
      `La versión ${upd.version} ya está disponible. Debes actualizar Vantex Browser para continuar.`;
    document.getElementById('updateNowBtn').onclick = () => {
      persistSessionTabs();
      window.vantex.launchInstaller(upd.installerPath);
    };
    document.getElementById('updateModal').classList.remove('hidden');
  } else if (!isIncognito && !s.defaultBrowserPromptShown) {
    const dbModal = document.getElementById('defaultBrowserModal');
    const allowBtn = document.getElementById('dbAllowBtn');
    const skipBtn = document.getElementById('dbSkipBtn');
    if (dbModal && allowBtn && skipBtn) {
      dbModal.classList.remove('hidden');
      allowBtn.onclick = async () => {
        dbModal.classList.add('hidden');
        await window.vantex.setDefaultBrowser();
        showToast('Abriendo Ajustes de Windows para establecer Vantex como predeterminado');
      };
      skipBtn.onclick = () => {
        dbModal.classList.add('hidden');
        window.vantex.saveSettings({ defaultBrowserPromptShown: true });
      };
    }
  }

  initVantexOrbCanvas();
})();

// ==================== OPENULTRON WEBGL2 VOLUMETRIC DUST ORB (VANTEX NEON) ====================
function initVantexOrbCanvas() {
  const canvas = document.getElementById('ntpOrbCanvas');
  const ntp = document.getElementById('newTabPage');
  if (!canvas || !ntp) return;

  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
    return;
  }

  const TAU = Math.PI * 2;
  const LOOP_S = 24.2;
  const REF_GRAIN_DENSITY = 288000 / (1080 * 1080);
  const REF_DUST_DENSITY = 12000 / (1080 * 1080);
  const GRAINS = 72000;
  const DUST = 3000;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rnd) {
    const u = Math.max(1e-9, rnd());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd());
  }

  const GRAIN_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0;
layout(location=1) in vec4 a1;
layout(location=2) in vec4 a2;
uniform int uKind;
uniform float uTh, uPhi, uYaw, uPitch, uSwirl, uTime, uBreathe;
uniform float uMorph, uBright, uEnergy, uFlush;
uniform float uR, uGain, uPS;
uniform vec2 uC, uRes;
out vec4 vW;

const float TAU = 6.28318530718;

vec3 rot(vec3 p, float yaw, float pitch) {
  float x1 = p.x * cos(yaw) + p.z * sin(yaw);
  float z1 = -p.x * sin(yaw) + p.z * cos(yaw);
  float y2 = p.y * cos(pitch) - z1 * sin(pitch);
  float z2 = p.y * sin(pitch) + z1 * cos(pitch);
  return vec3(x1, y2, z2);
}

vec3 warp(vec3 p, float phi, float T, float th) {
  float ax = cos(th * 2.0 + 0.6), az = sin(th * 2.0 + 0.6);
  float d = p.x * ax + p.z * az;
  float k = 1.0 - 0.5 * T;
  float x = p.x - d * ax * (1.0 - k), y = p.y, z = p.z - d * az * (1.0 - k);
  float a = T * (2.6 * y + 1.1 * sin(phi + 1.8 * x));
  float ca = cos(a), sa = sin(a);
  float x2 = x * ca + z * sa; z = -x * sa + z * ca; x = x2;
  float b = T * (1.5 * sin(phi + 1.4 * y) + 0.9 * x);
  float cb = cos(b), sb = sin(b);
  x2 = x * cb - y * sb; y = x * sb + y * cb; x = x2;
  x = x + T * 0.42 * sin(1.3 * y + phi + 0.7 * z);
  y = y + T * 0.22 * sin(1.1 * z - phi + x);
  z = z + T * 0.42 * sin(1.2 * x + phi * 2.0 + 0.5);
  return vec3(x, y, z);
}

void place(vec3 P, float w) {
  float pp = 3.4 / (3.4 - P.z);
  vec2 s = uC + P.xy * uR * pp;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = uPS;
  if (w <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}

void main() {
  float th = uTh;
  if (uKind == 1) {
    float dr = a0.x, dth = a0.y, dph = a0.z, dsp = a0.w;
    float ph = dph + dsp * th * 2.0;
    vec3 P = rot(vec3(dr * sin(dth) * cos(ph), dr * cos(dth), dr * sin(dth) * sin(ph)), uYaw, uPitch);
    float w = 0.12 * uBright * uGain;
    vW = vec4(w, 0.0, 0.0, 0.0);
    place(P, w);
    return;
  }
  vec3 bd = a0.xyz;
  float bdep = a0.w, pbright = a1.x, lag = a1.y, lagw = a1.z;
  float T = uMorph;
  float nzb = 0.10 * sin(2.1 * bd.x + 1.3 * bd.y + th * 3.0) * cos(1.7 * bd.z - 2.0 * th * 3.0)
    + 0.065 * sin(3.3 * bd.y - 2.2 * bd.z + 2.0 * th * 4.0 + 1.0)
    + 0.045 * sin(4.1 * bd.z + 2.7 * bd.x - 3.0 * th * 3.0)
    + 0.10 * (1.0 - 0.6 * T) * cos(5.0 * atan(bd.z, bd.x) + 2.0 * th + 1.3 * bd.y) * (1.0 - bd.y * bd.y)
    + 0.04 * (1.0 - 0.6 * T) * cos(3.0 * acos(clamp(bd.y, -1.0, 1.0)) - th);
  float br = 0.86 * (1.0 + nzb + 0.025 * uBreathe) * (1.0 - bdep);
  vec3 p = bd * br;
  float phi = uPhi - lag * (0.12 + 0.55 * T);
  p = warp(p, phi, T * (0.85 + 0.3 * lagw), th);
  vec3 P = rot(p, uYaw, uPitch);
  float depth = clamp((P.z + 1.2) / 2.4, 0.0, 1.0);
  vec3 n = rot(bd, uYaw, uPitch);
  float lit = clamp(-0.55 * n.x - 0.5 * n.y + 0.67 * n.z, 0.0, 1.0);
  float shadow = clamp(0.6 * n.x + 0.45 * n.y - 0.2 * n.z, 0.0, 1.0) * pow(1.0 - abs(n.z), 1.5);
  float solid = 1.0 - 0.65 * T;
  float w = (0.05 + 0.78 * pow(lit, 1.35) * solid + 0.38 * depth * depth * (1.0 - solid)) * (0.55 + 0.45 * pbright);
  w *= (1.0 - 0.55 * lag * T) * uBright * 0.62;
  float r_ = length(P.xy), a_ = atan(P.y, P.x);
  float arms = 0.5 + 0.5 * cos(2.0 * a_ + 5.5 * r_ - TAU * uSwirl + 0.8 * sin(3.0 * r_ - th));
  float ew = uEnergy * exp(-pow(r_ / (0.66 + 0.18 * T), 2.0)) * arms * arms * arms * (0.35 + 0.65 * depth);
  ew += uFlush * (0.25 + 0.75 * lit) * (0.5 + 0.5 * sin(4.0 * bd.y - 3.0 * bd.x + 6.0 * th));
  ew *= (0.55 + 0.45 * pbright) * 1.4 * (1.0 - 0.4 * lag * T);
  float rim = (shadow * 0.55 + 0.30 * pow(1.0 - abs(n.z), 4.5)) * 0.55;
  vW = vec4(w, 0.0, rim, ew) * uGain;
  place(P, 1.0);
}`;

  const ADD_FS = `#version 300 es
precision highp float;
in vec4 vW;
out vec4 o;
void main() { o = vW; }`;

  const QUAD_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const COPY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uT;
out vec4 o;
void main() { o = texture(uT, vUv); }`;

  const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uT;
uniform vec2 uDir;
uniform float uSigma;
out vec4 o;
void main() {
  float st = max(1.0, uSigma / 3.0);
  vec4 acc = vec4(0.0);
  float tot = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i) * st;
    float w = exp(-0.5 * x * x / (uSigma * uSigma));
    acc += texture(uT, vUv + uDir * x) * w;
    tot += w;
  }
  o = acc / tot;
}`;

  const COMPOSITE_FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uM, uW;
uniform vec2 uRes, uC;
uniform float uR, uBreathe;
uniform int uMode;   // 0 = Vantex (violet/fuchsia/cyan), 1 = Shield (green <-> red)
uniform float uMix;  // 1.0 = neon green (ON), 0.0 = neon crimson red (OFF)
out vec4 o;

vec3 vantexRamp(float v) {
  const vec3 c0 = vec3(0.0);
  const vec3 c1 = vec3(32.0, 6.0, 64.0);
  const vec3 c2 = vec3(124.0, 32.0, 210.0);
  const vec3 c3 = vec3(210.0, 72.0, 245.0);
  const vec3 c4 = vec3(78.0, 208.0, 246.0);
  const vec3 c5 = vec3(236.0, 244.0, 255.0);
  if (v < 0.18) return mix(c0, c1, v / 0.18);
  if (v < 0.42) return mix(c1, c2, (v - 0.18) / 0.24);
  if (v < 0.68) return mix(c2, c3, (v - 0.42) / 0.26);
  if (v < 0.86) return mix(c3, c4, (v - 0.68) / 0.18);
  return mix(c4, c5, clamp((v - 0.86) / 0.14, 0.0, 1.0));
}

vec3 shieldRamp(float v, float m) {
  vec3 c0 = vec3(0.0);
  vec3 c1 = mix(vec3(68.0, 3.0, 12.0),   vec3(4.0, 48.0, 34.0),   m);
  vec3 c2 = mix(vec3(195.0, 14.0, 38.0), vec3(10.0, 150.0, 102.0), m);
  vec3 c3 = mix(vec3(255.0, 42.0, 78.0), vec3(34.0, 224.0, 152.0), m);
  vec3 c4 = mix(vec3(255.0, 130.0, 150.0), vec3(120.0, 250.0, 198.0), m);
  vec3 c5 = mix(vec3(255.0, 232.0, 236.0), vec3(228.0, 255.0, 244.0), m);
  if (v < 0.18) return mix(c0, c1, v / 0.18);
  if (v < 0.42) return mix(c1, c2, (v - 0.18) / 0.24);
  if (v < 0.68) return mix(c2, c3, (v - 0.42) / 0.26);
  if (v < 0.86) return mix(c3, c4, (v - 0.68) / 0.18);
  return mix(c4, c5, clamp((v - 0.86) / 0.14, 0.0, 1.0));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = vec2(p.x, uRes.y - p.y) / uRes;
  vec4 A = texture(uA, uv), M = texture(uM, uv), W = texture(uW, uv);
  float I = 1.28 * A.r + 0.46 * M.r + 0.09 * W.r;
  vec2 d = p - uC;
  float rr2 = dot(d, d) / (uR * uR);
  I += (0.08 + 0.04 * uBreathe) * exp(-rr2 / 0.36) * 0.85;
  float v = 1.0 - exp(-I * 0.56);
  vec3 rgb = uMode == 1 ? shieldRamp(v, uMix) : vantexRamp(v);
  float rimI = A.b * 1.45 + M.b * 2.8;
  vec3 rimCol = uMode == 1 ? mix(vec3(255.0, 28.0, 68.0), vec3(52.0, 235.0, 165.0), uMix) : vec3(42.0, 212.0, 242.0);
  rgb += (1.0 - exp(-rimI * 0.36)) * rimCol;
  float eI = A.a * 1.8 + M.a * 1.5;
  vec3 eCol = uMode == 1 ? mix(vec3(255.0, 90.0, 110.0), vec3(110.0, 255.0, 200.0), uMix) : vec3(224.0, 96.0, 250.0);
  rgb += (1.0 - exp(-eI * 0.38)) * eCol;
  float edgeDist = length((p - uC) / uRes);
  float edgeFade = 1.0 - smoothstep(0.36, 0.48, edgeDist);
  vec3 c = clamp(rgb / 255.0, 0.0, 1.0) * edgeFade;
  float a = max(c.r, max(c.g, c.b));
  o = vec4(c, a);
}`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return p;
  }
  function makeVao(data, sizes) {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = sizes.reduce((a, s) => a + s, 0) * 4;
    let off = 0;
    sizes.forEach((s, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, off);
      off += s * 4;
    });
    gl.bindVertexArray(null);
    return v;
  }

  const grainProg = program(GRAIN_VS, ADD_FS);
  const copyProg = program(QUAD_VS, COPY_FS);
  const blurProg = program(QUAD_VS, BLUR_FS);
  const compProg = program(QUAD_VS, COMPOSITE_FS);

  const rnd = mulberry32(11);
  const gArr = new Float32Array(GRAINS * 12);
  for (let i = 0; i < GRAINS; i++) {
    let x = gauss(rnd), y = gauss(rnd), z = gauss(rnd);
    const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    gArr.set([
      x, y, z, Math.pow(rnd(), 3) * 0.1,
      Math.pow(rnd(), 2) * 0.9 + 0.1, Math.pow(rnd(), 3), rnd(), rnd(),
      i % 2 === 0 ? 1 : 0, rnd(), gauss(rnd), gauss(rnd)
    ], i * 12);
  }
  const grainVao = makeVao(gArr, [4, 4, 4]);

  const dArr = new Float32Array(DUST * 12);
  for (let i = 0; i < DUST; i++) {
    dArr.set([
      Math.sqrt(rnd()), Math.acos(rnd() * 2 - 1), rnd() * TAU, rnd() < 0.5 ? -1 : 1,
      rnd(), 0.6 + rnd() * 1.1, 0, 0,
      0, 0, 0, 0
    ], i * 12);
  }
  const dustVao = makeVao(dArr, [4, 4, 4]);
  const quadVao = gl.createVertexArray();

  const targets = {};
  function target(name, w, h) {
    const old = targets[name];
    if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteFramebuffer(old.fb); gl.deleteTexture(old.tex); }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    targets[name] = { fb, tex, w, h };
    return targets[name];
  }

  function pass(prog, src, dst, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(prog, 'uT'), 0);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function blur(src, tmp, dst, sigma) {
    gl.useProgram(blurProg);
    gl.uniform1f(gl.getUniformLocation(blurProg, 'uSigma'), sigma);
    gl.uniform2f(gl.getUniformLocation(blurProg, 'uDir'), 1 / src.w, 0);
    pass(blurProg, src, tmp, tmp.w, tmp.h);
    gl.uniform2f(gl.getUniformLocation(blurProg, 'uDir'), 0, 1 / src.h);
    pass(blurProg, tmp, dst, dst.w, dst.h);
  }

  // Full native HiDPI resolution (razor-sharp 72,000 grains, zero upscale blur!)
  function syncCanvasSize() {
    const w = ntp.clientWidth || window.innerWidth;
    const h = ntp.clientHeight || window.innerHeight;
    const cssSide = Math.max(460, Math.min(840, Math.floor(Math.min(w * 0.78, h * 0.78))));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resSide = Math.min(1280, Math.floor(cssSide * dpr));
    if (canvas.width !== resSide || canvas.height !== resSide) {
      canvas.width = resSide;
      canvas.height = resSide;
    }
    canvas.style.width = cssSide + 'px';
    canvas.style.height = cssSide + 'px';
  }
  syncCanvasSize();
  window.addEventListener('resize', syncCanvasSize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncCanvasSize).observe(ntp);
  }

  const uni = (p, name) => gl.getUniformLocation(p, name);
  let t = 0, yaw = 0, field = 0, swirl = 0, lastTs = performance.now();

  function render(now) {
    requestAnimationFrame(render);
    if (ntp.classList.contains('hidden') || document.hidden) {
      lastTs = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    t += dt;
    yaw += 0.24 * dt;
    field += 0.16 * dt;
    swirl += 0.14 * dt;

    const S = gl.drawingBufferWidth;
    if (S < 8) return;
    const SC = S / 1080;
    const th = (TAU * t) / LOOP_S;
    const breathe = Math.sin(10 * th);
    // Gentle organic fold morphing between calm orb and curling silk sheets
    const morph = 0.42 + 0.34 * Math.sin(t * 0.22);
    const R = S * 0.265 * (1 + 0.025 * breathe);
    const C = S / 2;
    const pitch = 0.42 + 0.12 * Math.sin(th);
    const phi = TAU * field;

    const acc = target('acc', S, S);
    const hh = Math.max(2, S >> 1), qq = Math.max(1, S >> 2);
    const half = target('half', hh, hh), halfTmp = target('halfTmp', hh, hh), halfBlur = target('halfBlur', hh, hh);
    const quarter = target('quarter', qq, qq), quarterTmp = target('quarterTmp', qq, qq), quarterBlur = target('quarterBlur', qq, qq);

    // 1. Accumulate all volumetric dust grains into float buffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.fb);
    gl.viewport(0, 0, S, S);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(grainProg);
    gl.uniform1f(uni(grainProg, 'uTh'), th);
    gl.uniform1f(uni(grainProg, 'uPhi'), phi);
    gl.uniform1f(uni(grainProg, 'uYaw'), yaw);
    gl.uniform1f(uni(grainProg, 'uPitch'), pitch);
    gl.uniform1f(uni(grainProg, 'uSwirl'), swirl);
    gl.uniform1f(uni(grainProg, 'uTime'), t);
    gl.uniform1f(uni(grainProg, 'uBreathe'), breathe);
    gl.uniform1f(uni(grainProg, 'uMorph'), morph);
    gl.uniform1f(uni(grainProg, 'uBright'), 0.92);
    gl.uniform1f(uni(grainProg, 'uEnergy'), 0.36);
    gl.uniform1f(uni(grainProg, 'uFlush'), 0.08);
    gl.uniform1f(uni(grainProg, 'uR'), R);
    gl.uniform1f(uni(grainProg, 'uPS'), 1.0);
    gl.uniform2f(uni(grainProg, 'uC'), C, C);
    gl.uniform2f(uni(grainProg, 'uRes'), S, S);

    gl.uniform1i(uni(grainProg, 'uKind'), 0);
    gl.uniform1f(uni(grainProg, 'uGain'), REF_GRAIN_DENSITY / (GRAINS / (S * S)));
    gl.bindVertexArray(grainVao);
    gl.drawArrays(gl.POINTS, 0, GRAINS);

    gl.uniform1i(uni(grainProg, 'uKind'), 1);
    gl.uniform1f(uni(grainProg, 'uGain'), REF_DUST_DENSITY / (DUST / (S * S)));
    gl.bindVertexArray(dustVao);
    gl.drawArrays(gl.POINTS, 0, DUST);
    gl.disable(gl.BLEND);

    // 2. Two-stage Gaussian glow blur
    pass(copyProg, acc, half, hh, hh);
    blur(half, halfTmp, halfBlur, (5.5 * SC) / 2);
    pass(copyProg, half, quarter, qq, qq);
    blur(quarter, quarterTmp, quarterBlur, 10 * SC);

    // 3. Tone-map through Vantex HDR ramp
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, S, S);
    gl.useProgram(compProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc.tex); gl.uniform1i(uni(compProg, 'uA'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, halfBlur.tex); gl.uniform1i(uni(compProg, 'uM'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, quarterBlur.tex); gl.uniform1i(uni(compProg, 'uW'), 2);
    gl.uniform2f(uni(compProg, 'uRes'), S, S);
    gl.uniform2f(uni(compProg, 'uC'), C, C);
    gl.uniform1f(uni(compProg, 'uR'), R);
    gl.uniform1f(uni(compProg, 'uBreathe'), breathe);
    gl.uniform1i(uni(compProg, 'uMode'), 0);
    gl.uniform1f(uni(compProg, 'uMix'), 1.0);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  requestAnimationFrame(render);
}

// ==================== NATIVE VANTEX SEARCH CONTROLLER ====================
function vsEsc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let vsLastQuery = '';
let vsLastType = 'web';
let vsSearchSeq = 0;

async function runVantexSearch(query, tab, type = 'web') {
  const q = String(query || '').trim();
  const mode = String(type || 'web').toLowerCase();
  const vsInput = document.getElementById('vsSearchInput');
  const layout = document.getElementById('vsLayout');
  const summaryCard = document.getElementById('vsSummaryCard');
  const imagesGrid = document.getElementById('vsImagesGrid');
  const videosWrap = document.getElementById('vsVideosWrap');
  const videosGrid = document.getElementById('vsVideosGrid');
  const wikiPanel = document.getElementById('vsWikiPanel');
  const grid = document.getElementById('vsResultsGrid');
  const loading = document.getElementById('vsLoading');
  const empty = document.getElementById('vsEmpty');
  const meta = document.getElementById('vsMetaText');
  if (!grid || !loading || !empty) return;
  if (vsInput) vsInput.value = q;
  vsLastQuery = q;
  vsLastType = mode;
  if (tab && tab.segments && tab.segments[tab.segIdx] && tab.segments[tab.segIdx].kind === 'virtual') {
    tab.segments[tab.segIdx].searchType = mode;
  }

  document.querySelectorAll('.vs-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.vsType === mode);
  });

  const seq = ++vsSearchSeq;
  const vsBody = document.querySelector('#vantexSearchView .vs-body');
  const inspector = document.getElementById('vsImgInspector');
  if (vsBody) vsBody.classList.toggle('images-mode', mode === 'images');
  if (layout) {
    layout.classList.toggle('images-mode', mode === 'images');
    layout.classList.remove('has-inspector');
    layout.classList.add('no-side');
  }
  if (inspector) inspector.classList.add('hidden');
  grid.innerHTML = '';
  if (imagesGrid) { imagesGrid.innerHTML = ''; imagesGrid.classList.add('hidden'); }
  if (summaryCard) { summaryCard.innerHTML = ''; summaryCard.classList.add('hidden'); }
  if (videosGrid) videosGrid.innerHTML = '';
  if (videosWrap) videosWrap.classList.add('hidden');
  if (wikiPanel) { wikiPanel.innerHTML = ''; wikiPanel.classList.add('hidden'); }
  if (layout) layout.classList.add('no-side');
  empty.classList.add('hidden');
  loading.classList.remove('hidden');
  if (meta) meta.textContent = '';

  const start = performance.now();
  const res = await window.vantex.search(q, mode);
  if (seq !== vsSearchSeq) return;
  loading.classList.add('hidden');

  const elapsed = ((performance.now() - start) / 1000).toFixed(2);
  const items = (res && Array.isArray(res.results)) ? res.results : [];
  const videos = (res && Array.isArray(res.videos)) ? res.videos : [];
  const images = (res && Array.isArray(res.images)) ? res.images : [];
  const maps = (res && Array.isArray(res.maps)) ? res.maps : [];
  const wiki = (res && res.wiki) ? res.wiki : null;

  const totalCount = mode === 'images' ? images.length : mode === 'maps' ? maps.length : items.length;
  if (meta) {
    meta.innerHTML = `<span class="vs-meta-count">${totalCount}</span> resultados · <span class="vs-meta-time">${elapsed}s</span>`;
  }

  if (mode === 'images') {
    if (images.length === 0) { empty.classList.remove('hidden'); return; }
    if (imagesGrid) {
      imagesGrid.classList.remove('hidden');
      const openInspector = (idx) => {
        const im = images[idx];
        if (!im || !inspector || !layout) return;
        inspector.classList.remove('hidden');
        layout.classList.add('has-inspector');
        imagesGrid.querySelectorAll('.vs-img-card').forEach((c, i) => c.classList.toggle('selected', i === idx));
        const fav = document.getElementById('vsInspFav');
        const host = document.getElementById('vsInspHost');
        const imgEl = document.getElementById('vsInspImg');
        const titleEl = document.getElementById('vsInspTitle');
        if (fav) fav.src = im.host ? `https://${im.host}/favicon.ico` : 'assets/logo.png';
        if (host) host.textContent = im.host || 'Imagen';
        if (imgEl) imgEl.src = im.image || im.thumb;
        if (titleEl) titleEl.textContent = im.title || '';

        const visitBtn = document.getElementById('vsInspVisit');
        const dlBtn = document.getElementById('vsInspDownload');
        const copyBtn = document.getElementById('vsInspCopy');
        const prevBtn = document.getElementById('vsInspPrev');
        const nextBtn = document.getElementById('vsInspNext');
        const closeBtn = document.getElementById('vsInspClose');

        if (visitBtn) visitBtn.onclick = () => navigateActive(im.url || im.image);
        if (dlBtn) dlBtn.onclick = () => {
          const a = document.createElement('a');
          a.href = im.image || im.thumb;
          a.download = 'image.jpg';
          a.click();
        };
        if (copyBtn) copyBtn.onclick = () => {
          navigator.clipboard?.writeText(im.image || im.url || '');
          copyBtn.textContent = '✓ Copiado';
          setTimeout(() => { copyBtn.textContent = '⧉ Copiar'; }, 1200);
        };
        if (prevBtn) prevBtn.onclick = () => openInspector((idx - 1 + images.length) % images.length);
        if (nextBtn) nextBtn.onclick = () => openInspector((idx + 1) % images.length);
        if (closeBtn) closeBtn.onclick = () => {
          inspector.classList.add('hidden');
          layout.classList.remove('has-inspector');
          imagesGrid.querySelectorAll('.vs-img-card').forEach((c) => c.classList.remove('selected'));
        };

        const relGrid = document.getElementById('vsInspRelGrid');
        if (relGrid) {
          relGrid.innerHTML = '';
          images.forEach((rel, rIdx) => {
            if (rIdx === idx || relGrid.children.length >= 9) return;
            const d = document.createElement('div');
            d.className = 'vs-insp-rel-item';
            d.innerHTML = `<img src="${vsEsc(rel.thumb || rel.image)}" alt="" loading="lazy" />`;
            d.onclick = () => openInspector(rIdx);
            relGrid.appendChild(d);
          });
        }
      };

      images.forEach((im, idx) => {
        const a = document.createElement('a');
        a.className = 'vs-img-card';
        a.href = im.url || im.image;
        const ratio = (im.width && im.height) ? (im.width / im.height) : 1.35;
        const wPx = Math.max(145, Math.min(360, Math.round(175 * ratio)));
        a.style.setProperty('--w', `${wPx}px`);
        a.innerHTML = `
          <div class="vs-img-thumb">
            <img src="${vsEsc(im.thumb || im.image)}" alt="${vsEsc(im.title)}" loading="lazy" />
            ${im.width && im.height ? `<span class="vs-img-res">${im.width}×${im.height}</span>` : ''}
          </div>
          <div class="vs-img-cap">
            <div class="vs-img-title">${vsEsc(im.title || im.host || 'Imagen')}</div>
            <div class="vs-img-host">${vsEsc(im.host || '')}</div>
          </div>`;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          openInspector(idx);
        });
        imagesGrid.appendChild(a);
      });
    }
    return;
  }

  if (mode === 'maps') {
    if (maps.length === 0) { empty.classList.remove('hidden'); return; }
    maps.forEach((m) => {
      const a = document.createElement('a');
      a.className = 'vs-card vs-map-card';
      a.href = m.url;
      a.innerHTML = `
        <div class="vs-card-body">
          <div class="vs-card-source">
            <span class="vs-map-pin">📍</span>
            <span class="vs-card-host">${vsEsc(m.kind || 'Ubicación')}</span>
            <span class="vs-card-path">${Number(m.lat).toFixed(4)}, ${Number(m.lon).toFixed(4)}</span>
          </div>
          <div class="vs-card-title">${vsEsc(m.title)}</div>
          <div class="vs-card-snippet">${vsEsc(m.address)}</div>
        </div>`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigateActive(m.url);
      });
      grid.appendChild(a);
    });
    return;
  }

  if (mode === 'videos') {
    if (videos.length === 0) { empty.classList.remove('hidden'); return; }
    videos.forEach((v) => {
      const a = document.createElement('a');
      a.className = 'vs-video-row-card';
      a.href = v.url;
      a.innerHTML = `
        <div class="vs-vr-thumb">
          <img src="${vsEsc(v.thumb)}" alt="" loading="lazy" />
          <div class="vs-vr-play">▶</div>
          ${v.duration ? `<span class="vs-vr-dur">${vsEsc(v.duration)}</span>` : ''}
        </div>
        <div class="vs-vr-body">
          <div class="vs-vr-meta">
            <img src="https://www.youtube.com/favicon.ico" alt="" />
            <span>YouTube${v.channel ? ' › ' + vsEsc(v.channel) : ''}</span>
          </div>
          <div class="vs-vr-title">${vsEsc(v.title)}</div>
          ${v.snippet ? `<div class="vs-vr-snip">${vsEsc(v.snippet)}</div>` : ''}
          ${v.published ? `<div class="vs-vr-date">${vsEsc(v.published)}</div>` : ''}
        </div>`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigateActive(v.url);
      });
      grid.appendChild(a);
    });
    return;
  }

  if (items.length === 0 && !wiki) {
    empty.classList.remove('hidden');
    return;
  }

  // 1) Open Summary (no container box — clean typography directly on background!)
  if (summaryCard && (wiki || items.length > 0)) {
    const rawText = wiki ? (wiki.fullExtract || wiki.extract || '') : (items[0].snippet || '');
    const sentences = rawText.split(/(?<=[.!?])\s+/).filter(Boolean);
    const lead = sentences.slice(0, 2).join(' ');
    const rest = sentences.slice(2, 6);
    const srcUrl = wiki ? wiki.url : items[0].url;
    const srcLabel = wiki ? 'Fuente: Wikipedia' : `Fuente: ${items[0].host}`;
    summaryCard.innerHTML = `
      <div class="vs-sum-badge">✦ Resumen</div>
      <div class="vs-sum-text">${vsEsc(lead)}</div>
      ${rest.length > 0 ? `<ul class="vs-sum-bullets">${rest.map((s) => `<li>${vsEsc(s)}</li>`).join('')}</ul>` : ''}
      <a class="vs-sum-link" href="${srcUrl}">${vsEsc(srcLabel)} →</a>
    `;
    const sl = summaryCard.querySelector('.vs-sum-link');
    if (sl) sl.addEventListener('click', (e) => { e.preventDefault(); navigateTab(getActiveTab() || tab, srcUrl); });
    summaryCard.classList.remove('hidden');
  }

  // 2) Right Knowledge Panel (photo + description + extract + button)
  if (wikiPanel && wiki) {
    wikiPanel.innerHTML = `
      ${wiki.thumbnail ? `<img class="vs-wiki-img" src="${wiki.thumbnail}" alt="${vsEsc(wiki.title)}" onerror="this.style.display='none'" />` : ''}
      <div class="vs-wiki-body">
        <div class="vs-wiki-title">${vsEsc(wiki.title)}</div>
        ${wiki.description ? `<div class="vs-wiki-desc">${vsEsc(wiki.description)}</div>` : ''}
        <div class="vs-wiki-extract">${vsEsc(wiki.extract)}</div>
        <a class="vs-wiki-btn" href="${wiki.url}">Abrir en Wikipedia →</a>
      </div>
    `;
    const wb = wikiPanel.querySelector('.vs-wiki-btn');
    if (wb) wb.addEventListener('click', (e) => { e.preventDefault(); navigateTab(getActiveTab() || tab, wiki.url); });
    wikiPanel.classList.remove('hidden');
    if (layout) layout.classList.remove('no-side');
  }

  // 3) Videos section with real YouTube HD thumbnails
  if (videosWrap && videosGrid && videos.length > 0) {
    videos.forEach((v) => {
      const vc = document.createElement('a');
      vc.className = 'vs-vid-card';
      vc.href = v.url;
      vc.innerHTML = `
        <img class="vs-vid-thumb" src="${v.thumb}" alt="" onerror="this.style.display='none'" />
        <div class="vs-vid-info">
          <div class="vs-vid-title">${vsEsc(v.title)}</div>
          <div class="vs-vid-host">${vsEsc(v.host)}</div>
        </div>
      `;
      vc.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTab(getActiveTab() || tab, v.url);
      });
      videosGrid.appendChild(vc);
    });
    videosWrap.classList.remove('hidden');
  }

  // 4) Clean Web Result Cards
  items.forEach((item) => {
    const a = document.createElement('a');
    a.className = 'vs-card';
    a.href = item.url;
    a.innerHTML = `
      <div class="vs-card-content">
        <div class="vs-card-top">
          <img class="vs-card-fav" src="${item.favicon || FALLBACK_GLOBE_SVG}" onerror="this.src='${FALLBACK_GLOBE_SVG}'" alt="" />
          <div class="vs-card-url">${vsEsc(item.host || '')}<span>${vsEsc(item.pathText || '')}</span></div>
        </div>
        <div class="vs-card-title">${vsEsc(item.title || item.url)}</div>
        <div class="vs-card-snippet">${vsEsc(item.snippet || '')}</div>
      </div>
      ${item.thumb ? `<img class="vs-card-thumb" src="${item.thumb}" alt="" onerror="this.style.display='none'" />` : ''}
    `;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTab(getActiveTab() || tab, item.url);
    });
    grid.appendChild(a);
  });
}

(function wireVantexSearchEvents() {
  const form = document.getElementById('vsSearchForm');
  const input = document.getElementById('vsSearchInput');
  const homeBtn = document.getElementById('vsHomeBtn');
  if (homeBtn) homeBtn.addEventListener('click', () => navigateActive(NEWTAB_URL));
  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) navigateActive(SEARCH_PREFIX + encodeURIComponent(q));
    });
  }
  document.querySelectorAll('.vs-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.vsType || 'web';
      const q = (input && input.value.trim()) || vsLastQuery;
      if (!q) return;
      const activeTab = tabs.find((t) => t.id === activeTabId) || null;
      runVantexSearch(q, activeTab, type);
    });
  });
})();

// ==================== SHIELDS POPOVER — EXACT COPY OF HOME OPENULTRON WEBGL2 ORB ====================
(function initShieldOrbCanvas() {
  const canvas = document.getElementById('spOrbCanvas');
  const popover = document.getElementById('shieldPopover');
  if (!canvas || !popover) return;

  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;

  const S = 340;
  canvas.width = S;
  canvas.height = S;

  const TAU = Math.PI * 2;
  const LOOP_S = 24.2;
  const REF_GRAIN_DENSITY = 288000 / (1080 * 1080);
  const REF_DUST_DENSITY = 12000 / (1080 * 1080);
  const GRAINS = 26000;
  const DUST = 1100;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rnd) {
    const u = Math.max(1e-9, rnd());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd());
  }

  const GRAIN_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0;
layout(location=1) in vec4 a1;
layout(location=2) in vec4 a2;
uniform int uKind;
uniform float uTh, uPhi, uYaw, uPitch, uSwirl, uTime, uBreathe;
uniform float uMorph, uBright, uEnergy, uFlush;
uniform float uR, uGain, uPS;
uniform vec2 uC, uRes;
out vec4 vW;
const float TAU = 6.28318530718;
vec3 rot(vec3 p, float yaw, float pitch) {
  float x1 = p.x * cos(yaw) + p.z * sin(yaw);
  float z1 = -p.x * sin(yaw) + p.z * cos(yaw);
  float y2 = p.y * cos(pitch) - z1 * sin(pitch);
  float z2 = p.y * sin(pitch) + z1 * cos(pitch);
  return vec3(x1, y2, z2);
}
vec3 warp(vec3 p, float phi, float T, float th) {
  float ax = cos(th * 2.0 + 0.6), az = sin(th * 2.0 + 0.6);
  float d = p.x * ax + p.z * az;
  float k = 1.0 - 0.5 * T;
  float x = p.x - d * ax * (1.0 - k), y = p.y, z = p.z - d * az * (1.0 - k);
  float a = T * (2.6 * y + 1.1 * sin(phi + 1.8 * x));
  float ca = cos(a), sa = sin(a);
  float x2 = x * ca + z * sa; z = -x * sa + z * ca; x = x2;
  float b = T * (1.5 * sin(phi + 1.4 * y) + 0.9 * x);
  float cb = cos(b), sb = sin(b);
  x2 = x * cb - y * sb; y = x * sb + y * cb; x = x2;
  x = x + T * 0.42 * sin(1.3 * y + phi + 0.7 * z);
  y = y + T * 0.22 * sin(1.1 * z - phi + x);
  z = z + T * 0.42 * sin(1.2 * x + phi * 2.0 + 0.5);
  return vec3(x, y, z);
}
void place(vec3 P, float w) {
  float pp = 3.4 / (3.4 - P.z);
  vec2 s = uC + P.xy * uR * pp;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = uPS;
  if (w <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
void main() {
  float th = uTh;
  if (uKind == 1) {
    float dr = a0.x, dth = a0.y, dph = a0.z, dsp = a0.w;
    float ph = dph + dsp * th * 2.0;
    vec3 P = rot(vec3(dr * sin(dth) * cos(ph), dr * cos(dth), dr * sin(dth) * sin(ph)), uYaw, uPitch);
    float w = 0.12 * uBright * uGain;
    vW = vec4(w, 0.0, 0.0, 0.0);
    place(P, w);
    return;
  }
  vec3 bd = a0.xyz;
  float bdep = a0.w, pbright = a1.x, lag = a1.y, lagw = a1.z;
  float T = uMorph;
  float nzb = 0.10 * sin(2.1 * bd.x + 1.3 * bd.y + th * 3.0) * cos(1.7 * bd.z - 2.0 * th * 3.0)
    + 0.065 * sin(3.3 * bd.y - 2.2 * bd.z + 2.0 * th * 4.0 + 1.0)
    + 0.045 * sin(4.1 * bd.z + 2.7 * bd.x - 3.0 * th * 3.0)
    + 0.10 * (1.0 - 0.6 * T) * cos(5.0 * atan(bd.z, bd.x) + 2.0 * th + 1.3 * bd.y) * (1.0 - bd.y * bd.y)
    + 0.04 * (1.0 - 0.6 * T) * cos(3.0 * acos(clamp(bd.y, -1.0, 1.0)) - th);
  float br = 0.86 * (1.0 + nzb + 0.025 * uBreathe) * (1.0 - bdep);
  vec3 p = bd * br;
  float phi = uPhi - lag * (0.12 + 0.55 * T);
  p = warp(p, phi, T * (0.85 + 0.3 * lagw), th);
  vec3 P = rot(p, uYaw, uPitch);
  float depth = clamp((P.z + 1.2) / 2.4, 0.0, 1.0);
  vec3 n = rot(bd, uYaw, uPitch);
  float lit = clamp(-0.55 * n.x - 0.5 * n.y + 0.67 * n.z, 0.0, 1.0);
  float shadow = clamp(0.6 * n.x + 0.45 * n.y - 0.2 * n.z, 0.0, 1.0) * pow(1.0 - abs(n.z), 1.5);
  float solid = 1.0 - 0.65 * T;
  float w = (0.05 + 0.78 * pow(lit, 1.35) * solid + 0.38 * depth * depth * (1.0 - solid)) * (0.55 + 0.45 * pbright);
  w *= (1.0 - 0.55 * lag * T) * uBright * 0.62;
  float r_ = length(P.xy), a_ = atan(P.y, P.x);
  float arms = 0.5 + 0.5 * cos(2.0 * a_ + 5.5 * r_ - TAU * uSwirl + 0.8 * sin(3.0 * r_ - th));
  float ew = uEnergy * exp(-pow(r_ / (0.66 + 0.18 * T), 2.0)) * arms * arms * arms * (0.35 + 0.65 * depth);
  ew += uFlush * (0.25 + 0.75 * lit) * (0.5 + 0.5 * sin(4.0 * bd.y - 3.0 * bd.x + 6.0 * th));
  ew *= (0.55 + 0.45 * pbright) * 1.4 * (1.0 - 0.4 * lag * T);
  float rim = (shadow * 0.55 + 0.30 * pow(1.0 - abs(n.z), 4.5)) * 0.55;
  vW = vec4(w, 0.0, rim, ew) * uGain;
  place(P, 1.0);
}`;

  const ADD_FS = `#version 300 es
precision highp float;
in vec4 vW;
out vec4 o;
void main() { o = vW; }`;

  const QUAD_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const COPY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uT;
out vec4 o;
void main() { o = texture(uT, vUv); }`;

  const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uT;
uniform vec2 uDir;
uniform float uSigma;
out vec4 o;
void main() {
  float st = max(1.0, uSigma / 3.0);
  vec4 acc = vec4(0.0);
  float tot = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i) * st;
    float w = exp(-0.5 * x * x / (uSigma * uSigma));
    acc += texture(uT, vUv + uDir * x) * w;
    tot += w;
  }
  o = acc / tot;
}`;

  const COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uM, uW;
uniform vec2 uRes, uC;
uniform float uR, uBreathe, uMix;
out vec4 o;
vec3 shieldRamp(float v, float m) {
  vec3 c0 = vec3(0.0);
  vec3 c1 = mix(vec3(70.0, 3.0, 10.0),    vec3(3.0, 52.0, 36.0),     m);
  vec3 c2 = mix(vec3(200.0, 12.0, 36.0),  vec3(8.0, 160.0, 108.0),   m);
  vec3 c3 = mix(vec3(255.0, 38.0, 72.0),  vec3(30.0, 232.0, 156.0),  m);
  vec3 c4 = mix(vec3(255.0, 128.0, 148.0),vec3(116.0, 255.0, 200.0), m);
  vec3 c5 = mix(vec3(255.0, 232.0, 236.0),vec3(228.0, 255.0, 244.0), m);
  if (v < 0.18) return mix(c0, c1, v / 0.18);
  if (v < 0.42) return mix(c1, c2, (v - 0.18) / 0.24);
  if (v < 0.68) return mix(c2, c3, (v - 0.42) / 0.26);
  if (v < 0.86) return mix(c3, c4, (v - 0.68) / 0.18);
  return mix(c4, c5, clamp((v - 0.86) / 0.14, 0.0, 1.0));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = vec2(p.x, uRes.y - p.y) / uRes;
  vec4 A = texture(uA, uv), M = texture(uM, uv), W = texture(uW, uv);
  float I = 1.28 * A.r + 0.46 * M.r + 0.09 * W.r;
  vec2 d = p - uC;
  float rr2 = dot(d, d) / (uR * uR);
  I += (0.08 + 0.04 * uBreathe) * exp(-rr2 / 0.36) * 0.85;
  float v = 1.0 - exp(-I * 0.56);
  vec3 rgb = shieldRamp(v, uMix);
  float rimI = A.b * 1.45 + M.b * 2.8;
  rgb += (1.0 - exp(-rimI * 0.36)) * mix(vec3(255.0, 28.0, 68.0), vec3(48.0, 240.0, 168.0), uMix);
  float eI = A.a * 1.8 + M.a * 1.5;
  rgb += (1.0 - exp(-eI * 0.38)) * mix(vec3(255.0, 96.0, 118.0), vec3(110.0, 255.0, 200.0), uMix);
  float edgeDist = length((p - uC) / uRes);
  float edgeFade = 1.0 - smoothstep(0.36, 0.48, edgeDist);
  vec3 c = clamp(rgb / 255.0, 0.0, 1.0) * edgeFade;
  float a = max(c.r, max(c.g, c.b));
  o = vec4(c, a);
}`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }
  function makeProg(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return p;
  }
  function makeVao(data, sizes) {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = sizes.reduce((a, s) => a + s, 0) * 4;
    let off = 0;
    sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, off); off += s * 4; });
    gl.bindVertexArray(null);
    return v;
  }

  const grainProg = makeProg(GRAIN_VS, ADD_FS);
  const copyProg = makeProg(QUAD_VS, COPY_FS);
  const blurProg = makeProg(QUAD_VS, BLUR_FS);
  const compProg = makeProg(QUAD_VS, COMP_FS);

  const rnd = mulberry32(11);
  const gArr = new Float32Array(GRAINS * 12);
  for (let i = 0; i < GRAINS; i++) {
    let x = gauss(rnd), y = gauss(rnd), z = gauss(rnd);
    const l = Math.hypot(x, y, z) || 1;
    gArr.set([x / l, y / l, z / l, Math.pow(rnd(), 3) * 0.1, Math.pow(rnd(), 2) * 0.9 + 0.1, Math.pow(rnd(), 3), rnd(), rnd(), i % 2 === 0 ? 1 : 0, rnd(), gauss(rnd), gauss(rnd)], i * 12);
  }
  const grainVao = makeVao(gArr, [4, 4, 4]);
  const dArr = new Float32Array(DUST * 12);
  for (let i = 0; i < DUST; i++) {
    dArr.set([Math.sqrt(rnd()), Math.acos(rnd() * 2 - 1), rnd() * TAU, rnd() < 0.5 ? -1 : 1, rnd(), 0.6 + rnd() * 1.1, 0, 0, 0, 0, 0, 0], i * 12);
  }
  const dustVao = makeVao(dArr, [4, 4, 4]);
  const quadVao = gl.createVertexArray();

  const targets = {};
  function target(name, w, h) {
    if (targets[name]) return targets[name];
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    targets[name] = { fb, tex, w, h };
    return targets[name];
  }
  function pass(prog, src, dst, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(prog, 'uT'), 0);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function blur(src, tmp, dst, sigma) {
    gl.useProgram(blurProg);
    gl.uniform1f(gl.getUniformLocation(blurProg, 'uSigma'), sigma);
    gl.uniform2f(gl.getUniformLocation(blurProg, 'uDir'), 1 / src.w, 0);
    pass(blurProg, src, tmp, tmp.w, tmp.h);
    gl.uniform2f(gl.getUniformLocation(blurProg, 'uDir'), 0, 1 / src.h);
    pass(blurProg, tmp, dst, dst.w, dst.h);
  }

  const uni = (p, n) => gl.getUniformLocation(p, n);
  let targetOn = 1.0, colorMix = 1.0;
  window.__setShieldOrbState = (isOn) => { targetOn = isOn ? 1.0 : 0.0; };

  let t = 0, yaw = 0, field = 0, swirl = 0, lastTs = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    if (popover.classList.contains('hidden') || document.hidden) {
      lastTs = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    t += dt;
    yaw += 0.24 * dt;
    field += 0.16 * dt;
    swirl += 0.14 * dt;
    colorMix += (targetOn - colorMix) * Math.min(1, dt * 6.0);

    const SC = S / 1080;
    const th = (TAU * t) / LOOP_S;
    const breathe = Math.sin(10 * th);
    const morph = 0.42 + 0.34 * Math.sin(t * 0.22);
    const R = S * 0.265 * (1 + 0.025 * breathe);
    const C = S / 2;
    const pitch = 0.42 + 0.12 * Math.sin(th);
    const phi = TAU * field;

    const acc = target('acc', S, S);
    const hh = S >> 1, qq = S >> 2;
    const half = target('half', hh, hh), halfTmp = target('halfTmp', hh, hh), halfBlur = target('halfBlur', hh, hh);
    const quarter = target('quarter', qq, qq), quarterTmp = target('quarterTmp', qq, qq), quarterBlur = target('quarterBlur', qq, qq);

    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.fb);
    gl.viewport(0, 0, S, S);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(grainProg);
    gl.uniform1f(uni(grainProg, 'uTh'), th);
    gl.uniform1f(uni(grainProg, 'uPhi'), phi);
    gl.uniform1f(uni(grainProg, 'uYaw'), yaw);
    gl.uniform1f(uni(grainProg, 'uPitch'), pitch);
    gl.uniform1f(uni(grainProg, 'uSwirl'), swirl);
    gl.uniform1f(uni(grainProg, 'uTime'), t);
    gl.uniform1f(uni(grainProg, 'uBreathe'), breathe);
    gl.uniform1f(uni(grainProg, 'uMorph'), morph);
    gl.uniform1f(uni(grainProg, 'uBright'), 0.96);
    gl.uniform1f(uni(grainProg, 'uEnergy'), 0.38);
    gl.uniform1f(uni(grainProg, 'uFlush'), 0.10);
    gl.uniform1f(uni(grainProg, 'uR'), R);
    gl.uniform1f(uni(grainProg, 'uPS'), 1.0);
    gl.uniform2f(uni(grainProg, 'uC'), C, C);
    gl.uniform2f(uni(grainProg, 'uRes'), S, S);

    gl.uniform1i(uni(grainProg, 'uKind'), 0);
    gl.uniform1f(uni(grainProg, 'uGain'), REF_GRAIN_DENSITY / (GRAINS / (S * S)));
    gl.bindVertexArray(grainVao);
    gl.drawArrays(gl.POINTS, 0, GRAINS);

    gl.uniform1i(uni(grainProg, 'uKind'), 1);
    gl.uniform1f(uni(grainProg, 'uGain'), REF_DUST_DENSITY / (DUST / (S * S)));
    gl.bindVertexArray(dustVao);
    gl.drawArrays(gl.POINTS, 0, DUST);
    gl.disable(gl.BLEND);

    pass(copyProg, acc, half, hh, hh);
    blur(half, halfTmp, halfBlur, (5.5 * SC) / 2);
    pass(copyProg, half, quarter, qq, qq);
    blur(quarter, quarterTmp, quarterBlur, 10 * SC);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, S, S);
    gl.useProgram(compProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc.tex); gl.uniform1i(uni(compProg, 'uA'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, halfBlur.tex); gl.uniform1i(uni(compProg, 'uM'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, quarterBlur.tex); gl.uniform1i(uni(compProg, 'uW'), 2);
    gl.uniform2f(uni(compProg, 'uRes'), S, S);
    gl.uniform2f(uni(compProg, 'uC'), C, C);
    gl.uniform1f(uni(compProg, 'uR'), R);
    gl.uniform1f(uni(compProg, 'uBreathe'), breathe);
    gl.uniform1f(uni(compProg, 'uMix'), colorMix);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  requestAnimationFrame(tick);
})();

// Globally block dragging any image/logo in the browser chrome UI
document.addEventListener('dragstart', (e) => {
  if (e.target && e.target.tagName === 'IMG') {
    e.preventDefault();
  }
}, true);

// ==================== BRAVE-STYLE SETTINGS SUB-PAGES & DATA-SET BINDING ====================
document.querySelectorAll('[data-open-sub]').forEach((row) => {
  row.addEventListener('click', () => {
    const subId = row.dataset.openSub;
    const sec = row.closest('.ssec');
    if (!sec) return;
    const main = sec.querySelector('.ssec-main');
    const sub = document.getElementById(subId);
    if (main && sub) {
      main.classList.add('hidden');
      sub.classList.remove('hidden');
    }
  });
});

document.querySelectorAll('.ssub-back').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sec = btn.closest('.ssec');
    if (!sec) return;
    sec.querySelectorAll('.ssub').forEach((s) => s.classList.add('hidden'));
    const main = sec.querySelector('.ssec-main');
    if (main) main.classList.remove('hidden');
  });
});

document.querySelectorAll('[data-goto-sec]').forEach((row) => {
  row.addEventListener('click', () => openSettingsSection(row.dataset.gotoSec));
});

// Auto-bind generic [data-set] inputs to appSettings
document.querySelectorAll('[data-set]').forEach((el) => {
  const key = el.dataset.set;
  if (!key) return;
  if (el.type === 'checkbox') {
    if (appSettings[key] === undefined && el.dataset.default === 'true') el.checked = true;
    else if (appSettings[key] !== undefined) el.checked = Boolean(appSettings[key]);
    el.addEventListener('change', () => updateSetting({ [key]: el.checked }));
  } else if (el.type === 'radio') {
    if (appSettings[key] === el.value || (appSettings[key] === undefined && el.dataset.default === 'true')) {
      el.checked = true;
    }
    el.addEventListener('change', () => { if (el.checked) updateSetting({ [key]: el.value }); });
  } else {
    if (appSettings[key] !== undefined) el.value = String(appSettings[key]);
    el.addEventListener('change', () => updateSetting({ [key]: el.value }));
  }
});

// Reset stats button
const resetStatsBtn = document.getElementById('resetStatsBtn');
if (resetStatsBtn) {
  resetStatsBtn.addEventListener('click', () => {
    updateSetting({ totalBlockedCount: 0, totalBytesSaved: 0 });
    showToast('Estadísticas de Escudos restablecidas');
  });
}

// Check updates button inside About
const checkUpdatesBtn = document.getElementById('checkUpdatesBtn');
if (checkUpdatesBtn) {
  checkUpdatesBtn.addEventListener('click', async () => {
    const upd = await window.vantex.checkForUpdates();
    if (upd && upd.updateAvailable) {
      document.getElementById('updateModalDesc').textContent =
        `La versión ${upd.version} ya está disponible. Debes actualizar Vantex Browser para continuar.`;
      document.getElementById('updateNowBtn').onclick = () => {
        persistSessionTabs();
        window.vantex.launchInstaller(upd.installerPath);
      };
      document.getElementById('updateModal').classList.remove('hidden');
    } else {
      showToast('Ya tienes la última versión');
    }
  });
}

// ==================== BOOKMARK CONTEXT MENU HANDLERS ====================
const bmCtxMenu = document.getElementById('bmCtxMenu');
if (bmCtxMenu) {
  bmCtxMenu.querySelectorAll('.am-item').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(bmCtxMenu.dataset.idx);
      const b = bookmarks[idx];
      const cmd = btn.dataset.bcmd;
      closeAllPopovers();
      if (!b) return;
      if (cmd === 'new-tab') createTab(b.url);
      else if (cmd === 'new-window') window.vantex.newWindow(b.url);
      else if (cmd === 'new-incognito') window.vantex.newIncognito(b.url);
      else if (cmd === 'copy') { navigator.clipboard.writeText(b.url); showToast('URL copiada'); }
      else if (cmd === 'edit') {
        document.getElementById('bmEditName').value = b.title || '';
        document.getElementById('bmEditUrl').value = b.url || '';
        bmPopover.classList.remove('hidden');
        document.getElementById('bmEditName').focus();
      }
      else if (cmd === 'delete') {
        bookmarks.splice(idx, 1);
        localStorage.setItem('vantex_bookmarks', JSON.stringify(bookmarks));
        renderBookmarks();
        syncChrome();
        showToast('Marcador eliminado');
      }
      else if (cmd === 'manager') openDrawer('bookmarks');
      else if (cmd === 'toggle-bar') updateSetting({ showBookmarksBar: !appSettings.showBookmarksBar });
    });
  });
}

// ==================== APPLE LIQUID GLASS CUSTOM SELECT DROPDOWNS ====================
(function initAppleSelectDropdowns() {
  let openMenu = null;
  let openBtn = null;

  function closeMenu() {
    if (openMenu) {
      openMenu.remove();
      openMenu = null;
    }
    if (openBtn) {
      openBtn.classList.remove('open');
      openBtn = null;
    }
  }

  document.addEventListener('click', (e) => {
    if (!openMenu) return;
    if (openMenu.contains(e.target) || (openBtn && openBtn.contains(e.target))) return;
    closeMenu();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openMenu) closeMenu();
  });

  window.addEventListener('resize', closeMenu);
  document.addEventListener('scroll', (e) => {
    if (openMenu && !openMenu.contains(e.target)) closeMenu();
  }, true);

  const protoDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

  function enhanceSelect(sel) {
    if (!sel || sel.dataset.vxEnhanced === '1') return;
    sel.dataset.vxEnhanced = '1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vx-select-btn' + (sel.classList.contains('sselect') ? ' full' : '');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'vx-select-label';
    const chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chev.setAttribute('viewBox', '0 0 16 16');
    chev.setAttribute('fill', 'none');
    chev.setAttribute('class', 'vx-select-chev');
    chev.innerHTML = '<path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';

    btn.appendChild(labelSpan);
    btn.appendChild(chev);

    function syncLabel() {
      const opt = sel.options[sel.selectedIndex] || sel.options[0];
      labelSpan.textContent = opt ? opt.textContent : '';
    }

    syncLabel();
    sel.classList.add('vx-select-native');
    sel.parentNode.insertBefore(btn, sel.nextSibling);

    sel.addEventListener('change', syncLabel);

    if (protoDesc && protoDesc.get && protoDesc.set) {
      Object.defineProperty(sel, 'value', {
        configurable: true,
        get() { return protoDesc.get.call(sel); },
        set(v) {
          protoDesc.set.call(sel, v);
          syncLabel();
        }
      });
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (openBtn === btn) {
        closeMenu();
        return;
      }
      closeMenu();
      syncLabel();

      const menu = document.createElement('div');
      menu.className = 'vx-select-menu';

      Array.from(sel.options).forEach((opt, i) => {
        const item = document.createElement('button');
        item.type = 'button';
        const isActive = i === sel.selectedIndex;
        item.className = 'vx-select-opt' + (isActive ? ' active' : '');
        const txt = document.createElement('span');
        txt.textContent = opt.textContent;
        item.appendChild(txt);
        if (isActive) {
          const chk = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          chk.setAttribute('viewBox', '0 0 16 16');
          chk.setAttribute('fill', 'none');
          chk.setAttribute('class', 'vx-select-check');
          chk.innerHTML = '<path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
          item.appendChild(chk);
        }
        item.addEventListener('click', (ev) => {
          ev.stopPropagation();
          sel.selectedIndex = i;
          syncLabel();
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          closeMenu();
        });
        menu.appendChild(item);
      });

      document.body.appendChild(menu);
      const r = btn.getBoundingClientRect();
      menu.style.minWidth = Math.max(r.width, 148) + 'px';
      const mh = menu.offsetHeight;
      const mw = menu.offsetWidth;
      let left = r.right - mw;
      if (left < 8) left = r.left;
      if (left + mw > window.innerWidth - 8) left = window.innerWidth - mw - 8;
      let top = r.bottom + 6;
      if (top + mh > window.innerHeight - 10) {
        top = Math.max(10, r.top - mh - 6);
      }
      menu.style.left = Math.round(left) + 'px';
      menu.style.top = Math.round(top) + 'px';

      btn.classList.add('open');
      openMenu = menu;
      openBtn = btn;
    });
  }

  window._vxEnhanceSelect = enhanceSelect;
  document.querySelectorAll('select').forEach(enhanceSelect);
})();

// ==================== INSTANT LIVE INTERFACE LANGUAGE (i18n) ====================
const VX_I18N = {
  es: {
    searchPlaceholder: (eng) => `Buscar en ${eng} o escribir una dirección web...`,
    heroPlaceholder: 'Busca en la web o escribe una dirección...',
    shieldsTitle: 'Escudos Vantex',
    shieldsOn: 'ACTIVOS',
    shieldsOff: 'PAUSADOS',
    shieldsSubOn: 'Protegiendo este sitio contra anuncios y rastreadores',
    shieldsSubOff: 'Escudos desactivados en este sitio',
    blockedHere: 'Bloqueados aquí',
    totalBlocked: 'Total histórico',
    shieldsGlobalBtn: 'Configuración global de Escudos',
    customize: 'Personalizar',
    nav: {
      start: 'Empezar',
      appearance: 'Apariencia',
      content: 'Contenido',
      shields: 'Escudos',
      privacy: 'Privacidad y seguridad',
      search: 'Buscador',
      autofill: 'Gestor de contraseñas',
      languages: 'Idiomas',
      downloads: 'Descargas',
      accessibility: 'Accesibilidad',
      system: 'Sistema',
      about: 'Acerca de Vantex'
    },
    toastLang: 'Idioma aplicado al instante'
  },
  en: {
    searchPlaceholder: (eng) => `Search with ${eng} or enter a web address...`,
    heroPlaceholder: 'Search the web or enter an address...',
    shieldsTitle: 'Vantex Shields',
    shieldsOn: 'ACTIVE',
    shieldsOff: 'PAUSED',
    shieldsSubOn: 'Protecting this site from ads and trackers',
    shieldsSubOff: 'Shields are down for this site',
    blockedHere: 'Blocked here',
    totalBlocked: 'All-time total',
    shieldsGlobalBtn: 'Global Shields Settings',
    customize: 'Customize',
    nav: {
      start: 'Get started',
      appearance: 'Appearance',
      content: 'Content',
      shields: 'Shields',
      privacy: 'Privacy and security',
      search: 'Search engine',
      autofill: 'Autofill and passwords',
      languages: 'Languages',
      downloads: 'Downloads',
      accessibility: 'Accessibility',
      system: 'System',
      about: 'About Vantex'
    },
    toastLang: 'Language applied immediately'
  },
  ca: {
    searchPlaceholder: (eng) => `Cerca amb ${eng} o escriu una adreça web...`,
    heroPlaceholder: 'Cerca al web o escriu una adreça...',
    shieldsTitle: 'Escuts Vantex',
    shieldsOn: 'ACTIUS',
    shieldsOff: 'ATURATS',
    shieldsSubOn: 'Protegint aquest lloc contra anuncis i rastrejadors',
    shieldsSubOff: 'Escuts desactivats en aquest lloc',
    blockedHere: 'Bloquejats aquí',
    totalBlocked: 'Total històric',
    shieldsGlobalBtn: 'Configuració global dels Escuts',
    customize: 'Personalitza',
    nav: {
      start: 'Començar',
      appearance: 'Aparença',
      content: 'Contingut',
      shields: 'Escuts',
      privacy: 'Privadesa i seguretat',
      search: 'Cercador',
      autofill: 'Emplenament i contrasenyes',
      languages: 'Idiomes',
      downloads: 'Baixades',
      accessibility: 'Accessibilitat',
      system: 'Sistema',
      about: 'Quant a Vantex'
    },
    toastLang: 'Idioma aplicat a l’instant'
  },
  pt: {
    searchPlaceholder: (eng) => `Pesquisar no ${eng} ou escrever um endereço...`,
    heroPlaceholder: 'Pesquise na web ou digite um endereço...',
    shieldsTitle: 'Escudos Vantex',
    shieldsOn: 'ATIVOS',
    shieldsOff: 'PAUSADOS',
    shieldsSubOn: 'Protegendo este site contra anúncios e rastreadores',
    shieldsSubOff: 'Escudos desativados neste site',
    blockedHere: 'Bloqueados aqui',
    totalBlocked: 'Total histórico',
    shieldsGlobalBtn: 'Configurações globais de Escudos',
    customize: 'Personalizar',
    nav: {
      start: 'Começar',
      appearance: 'Aparência',
      content: 'Conteúdo',
      shields: 'Escudos',
      privacy: 'Privacidade e segurança',
      search: 'Motor de busca',
      autofill: 'Preenchimento e palavras-passe',
      languages: 'Idiomas',
      downloads: 'Transferências',
      accessibility: 'Acessibilidade',
      system: 'Sistema',
      about: 'Sobre o Vantex'
    },
    toastLang: 'Idioma aplicado imediatamente'
  },
  fr: {
    searchPlaceholder: (eng) => `Rechercher avec ${eng} ou saisir une adresse...`,
    heroPlaceholder: 'Rechercher sur le web ou saisir une adresse...',
    shieldsTitle: 'Boucliers Vantex',
    shieldsOn: 'ACTIFS',
    shieldsOff: 'EN PAUSE',
    shieldsSubOn: 'Protection contre les publicités et traceurs',
    shieldsSubOff: 'Boucliers désactivés sur ce site',
    blockedHere: 'Bloqués ici',
    totalBlocked: 'Total historique',
    shieldsGlobalBtn: 'Paramètres globaux des Boucliers',
    customize: 'Personnaliser',
    nav: {
      start: 'Démarrer',
      appearance: 'Apparence',
      content: 'Contenu',
      shields: 'Boucliers',
      privacy: 'Confidentialité et sécurité',
      search: 'Moteur de recherche',
      autofill: 'Saisie auto et mots de passe',
      languages: 'Langues',
      downloads: 'Téléchargements',
      accessibility: 'Accessibilité',
      system: 'Système',
      about: 'À propos de Vantex'
    },
    toastLang: 'Langue appliquée instantanément'
  }
};

let lastAppliedLang = null;

function applyInterfaceLanguage(langCode) {
  const short = String(langCode || 'es-ES').split('-')[0].toLowerCase();
  const dict = VX_I18N[short] || VX_I18N.es;
  document.documentElement.lang = short;

  const eng = (SEARCH_ENGINES[appSettings.searchEngine] || SEARCH_ENGINES.vantex).name;
  if (urlInput) urlInput.placeholder = dict.searchPlaceholder(eng);
  const heroInput = document.getElementById('heroInput');
  if (heroInput) heroInput.placeholder = dict.heroPlaceholder;

  const spTitle = document.querySelector('#shieldPopover .sp-title');
  if (spTitle) spTitle.textContent = dict.shieldsTitle;
  const spOpenBtn = document.querySelector('#spOpenSettings span');
  if (spOpenBtn) spOpenBtn.textContent = dict.shieldsGlobalBtn;
  const spStatLbls = document.querySelectorAll('#shieldPopover .sp-stat-lbl');
  if (spStatLbls[0]) spStatLbls[0].textContent = dict.blockedHere;
  if (spStatLbls[1]) spStatLbls[1].textContent = dict.totalBlocked;
  const ntCust = document.getElementById('ntCustomizeBtn');
  if (ntCust) {
    const custSpan = ntCust.querySelector('span');
    if (custSpan) custSpan.textContent = dict.customize;
  }

  document.querySelectorAll('.snav[data-sec], .snav-item[data-sec]').forEach((btn) => {
    const sec = btn.dataset.sec;
    const lbl = dict.nav[sec];
    if (!lbl) return;
    const span = btn.querySelector('span:not(.snav-badge)');
    if (span) span.textContent = lbl;
  });

  if (lastAppliedLang && lastAppliedLang !== langCode) {
    showToast(dict.toastLang);
  }
  lastAppliedLang = langCode;
}

// Close ALL floating popovers (including bookmarks overflow >>) when clicking
// anywhere outside, pressing Escape, or clicking into a webview (window blur).
window.addEventListener('blur', () => {
  closeAllPopovers();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllPopovers();
});

// ==================== CROSS-WINDOW TAB MERGE & TEAR-OUT INIT ====================
(async function initWindowTabTransfer() {
  try {
    window._vxMyWinId = await window.vantex.getWindowId();
  } catch (_) {
    window._vxMyWinId = 0;
  }
  if (tabsStrip) {
    tabsStrip.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    });
    tabsStrip.addEventListener('drop', (e) => {
      e.preventDefault();
      window._vxTabDroppedInStrip = true;
      const raw = e.dataTransfer ? e.dataTransfer.getData('application/x-vantex-tab') : '';
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        if (data && data.srcWinId && data.srcWinId !== window._vxMyWinId) {
          createTab(data.url || NEWTAB_URL, true);
          window.vantex.closeTabInWindow(data.srcWinId, data.tabId);
        }
      } catch (_) { }
    });
  }
  if (window.vantex.onCloseDetachedTab) {
    window.vantex.onCloseDetachedTab((tabId) => {
      if (tabs.length > 1) closeTab(tabId);
      else window.vantex.close();
    });
  }
})();

// ==================== VANTEX EXTRA TOOLS (SCREENSHOT & CLEAR SITE) ====================
(function initVantexExtraTools() {
  const toastEl = document.getElementById('vantexToast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  // Captura de pantalla (1 clic al portapapeles)
  const shotBtn = document.getElementById('screenshotBtn');
  if (shotBtn) {
    shotBtn.addEventListener('click', async () => {
      const tab = getActiveTab();
      if (!tab || !tab.wv || tab.url === NEWTAB_URL) {
        showToast('Abre una web para hacer una captura');
        return;
      }
      try {
        const img = await tab.wv.capturePage();
        const ok = await window.vantex.copyImageDataUrl(img.toDataURL());
        showToast(ok ? '✓ Captura copiada al portapapeles' : 'No se pudo copiar la captura');
      } catch (_) {
        showToast('Error al capturar la página');
      }
    });
  }

  // Limpiar datos de este sitio ahora (1 clic)
  const clearSiteBtn = document.getElementById('spClearSiteBtn');
  if (clearSiteBtn) {
    clearSiteBtn.addEventListener('click', async () => {
      const tab = getActiveTab();
      if (!tab || !tab.url) return;
      try {
        const host = new URL(tab.url).hostname;
        await window.vantex.clearSiteData(host);
        document.getElementById('sitePopover')?.classList.add('hidden');
        showToast(`✓ Datos de ${host} limpiados`);
        tab.wv?.reload();
      } catch (_) { }
    });
  }
})();

// ==================== SECURITY INTERSTITIAL (Safe Browsing / HTTPS-Only) ====================
(function initSecurityInterstitial() {
  const wall = document.getElementById('securityInterstitial');
  if (!wall || !window.vantex.onSecurityInterstitial) return;
  let current = null;
  const $ = (id) => document.getElementById(id);
  function hide() { wall.classList.add('hidden'); $('secwallMore').classList.add('hidden'); current = null; }
  window.vantex.onSecurityInterstitial((info) => {
    const t = tabs.find((x) => x.wv && x.wv.getWebContentsId && (() => { try { return x.wv.getWebContentsId() === info.webContentsId; } catch (_) { return false; } })()) || getActiveTab();
    if (!t) return;
    current = { info, tab: t };
    const https = info.kind === 'https-only';
    wall.classList.toggle('https', https);
    $('secwallIco').textContent = https ? '🔓' : '⚠';
    $('secwallTitle').textContent = https ? 'Este sitio no admite conexión segura' : (info.kind === 'phishing' ? 'Sitio engañoso (phishing)' : 'Sitio peligroso');
    $('secwallDesc').textContent = https
      ? 'El Modo Solo HTTPS está activo y este sitio solo ofrece una conexión sin cifrar.'
      : 'Vantex ha bloqueado esta página porque puede intentar robar tus datos o instalar software malicioso.';
    $('secwallHost').textContent = info.host || '';
    $('secwallReason').textContent = info.reason || '';
    $('secwallProceed').textContent = https ? 'Continuar al sitio HTTP' : 'Acceder bajo mi responsabilidad';
    $('secwallMore').classList.add('hidden');
    wall.classList.remove('hidden');
  });
  $('secwallAdv').onclick = () => $('secwallMore').classList.toggle('hidden');
  $('secwallBack').onclick = () => { hide(); navigateActive(NEWTAB_URL); };
  $('secwallProceed').onclick = async () => {
    if (!current) return;
    const { info, tab } = current;
    await window.vantex.allowUnsafeHost(info.host, info.kind);
    hide();
    navigateTab(tab, info.url);
  };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) hide(); });
})();

// ==================== ZOOM POPOVER & CTRL + WHEEL ====================
(function initVantexZoom() {
  const pop = document.getElementById('zoomPopover');
  const pctLbl = document.getElementById('zoomPctLbl');
  const outBtn = document.getElementById('zoomOutBtn');
  const inBtn = document.getElementById('zoomInBtn');
  const resetBtn = document.getElementById('zoomResetBtn');
  if (!pop || !pctLbl) return;

  let hideTimer = null;
  function showZoomPopover(tab) {
    const level = Number(tab?.zoom || 0);
    const pct = Math.round(Math.pow(1.2, level) * 100);
    pctLbl.textContent = `${pct} %`;
    pop.classList.remove('hidden');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => pop.classList.add('hidden'), 2800);
  }

  function applyZoomDelta(delta) {
    const tab = getActiveTab();
    if (!tab || !tab.wv) return;
    const next = Math.max(-6, Math.min(8, Number(tab.zoom || 0) + delta));
    tab.zoom = next;
    try { tab.wv.setZoomLevel(next); } catch (_) { }
    showZoomPopover(tab);
  }

  if (outBtn) outBtn.addEventListener('click', () => applyZoomDelta(-0.5));
  if (inBtn) inBtn.addEventListener('click', () => applyZoomDelta(0.5));
  if (resetBtn) resetBtn.addEventListener('click', () => {
    const tab = getActiveTab();
    if (!tab || !tab.wv) return;
    tab.zoom = 0;
    try { tab.wv.setZoomLevel(0); } catch (_) { }
    showZoomPopover(tab);
  });

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      applyZoomDelta(e.deltaY < 0 ? 0.5 : -0.5);
    }
  }, { passive: false });

  document.addEventListener('ipc-message', (e) => {
    if (e.channel === 'vantex-zoom-wheel') {
      const dir = Number(e.args?.[0] || 0);
      if (dir) applyZoomDelta(dir > 0 ? 0.5 : -0.5);
    }
  }, true);
})();
