const { ipcRenderer, webFrame } = require('electron');

// 1. uBlock Origin Cosmetic Filter Injector + YouTube Ad Blocker (runs only if shields are enabled)
let shieldsEnabled = true;

async function injectAdblockCSS() {
  if (!shieldsEnabled) return;
  if (!document.getElementById('vantex-adblock-css')) {
    const style = document.createElement('style');
    style.id = 'vantex-adblock-css';
    style.textContent = `
      .adsbygoogle,
      ins.adsbygoogle,
      [id^="google_ads_iframe"],
      [id^="div-gpt-ad"],
      .ad-banner,
      .ad-container,
      ytd-ad-slot-renderer,
      ad-slot-renderer,
      ytd-banner-promo-renderer,
      ytd-video-masthead-ad-v3-renderer,
      ytd-primetime-promo-renderer,
      ytd-companion-slot-renderer,
      ytd-action-companion-ad-renderer,
      ytd-in-feed-ad-layout-renderer,
      ytd-promoted-sparkles-web-renderer,
      ytd-promoted-video-renderer,
      ytd-compact-promoted-video-renderer,
      ytd-display-ad-renderer,
      ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
      #panels ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
      #companion,
      #masthead-ad,
      #player-ads,
      .ytp-ad-overlay-container,
      .ytp-ad-text-overlay,
      .ytp-ad-module,
      .video-ads,
      #onetrust-banner-sdk,
      #onetrust-consent-sdk,
      #CybotCookiebotDialog,
      #CybotCookiebotDialogBodyUnderlay,
      .qc-cmp2-container,
      #didomi-host,
      #didomi-popup,
      .fc-consent-root {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        min-height: 0 !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }
  if (!document.getElementById('vantex-ublock-cosmetics') && /^https?:$/i.test(location.protocol)) {
    try {
      const cos = await ipcRenderer.invoke('get-ublock-cosmetics', location.href);
      if (cos && cos.active && cos.styles) {
        const uStyle = document.createElement('style');
        uStyle.id = 'vantex-ublock-cosmetics';
        uStyle.textContent = cos.styles;
        (document.head || document.documentElement).appendChild(uStyle);
      } else if (cos && cos.active === false) {
        shieldsEnabled = false;
        document.getElementById('vantex-adblock-css')?.remove();
      }
    } catch (_) { }
  }
}

function setupYouTubeAdSkipper() {
  if (!location.hostname.includes('youtube.com')) return;
  let wasAd = false;
  let prevMuted = false;
  const tick = () => {
    if (!shieldsEnabled) return;
    const player = document.querySelector('#movie_player');
    const video = document.querySelector('video.html5-main-video');
    const isAd = Boolean(player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')));
    if (isAd && video) {
      if (!wasAd) {
        prevMuted = video.muted;
        wasAd = true;
      }
      video.muted = true;
      try { video.playbackRate = 16; } catch (_) { }
      if (isFinite(video.duration) && video.duration > 0) {
        try { video.currentTime = video.duration; } catch (_) { }
      }
      const skipBtn = document.querySelector(
        '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, button.ytp-skip-ad-button, .ytp-ad-skip-button-container button, [id^="skip-button"] button'
      );
      if (skipBtn) {
        try { skipBtn.click(); } catch (_) { }
      }
    } else if (wasAd && video) {
      wasAd = false;
      video.muted = prevMuted;
      try { video.playbackRate = 1; } catch (_) { }
    }
  };
  setInterval(tick, 150);
}

// 2. Password Detection & Autofill
function findUsernameField(pwInput) {
  const form = pwInput.form || pwInput.closest('form') || document;
  const candidates = Array.from(
    form.querySelectorAll('input[type="email"], input[type="text"], input[name*="user" i], input[name*="mail" i], input[autocomplete="username"]')
  );
  return candidates.find((el) => el.offsetParent !== null && el !== pwInput) || candidates[0] || null;
}

function setupPasswordCapture() {
  document.addEventListener(
    'submit',
    (e) => {
      const form = e.target;
      if (!form || !form.querySelector) return;
      const pwInput = form.querySelector('input[type="password"]');
      if (!pwInput || !pwInput.value) return;
      const userInput = findUsernameField(pwInput);
      const username = userInput ? userInput.value.trim() : '';
      ipcRenderer.sendToHost('vantex-pw-submit', {
        origin: location.origin,
        username,
        password: pwInput.value
      });
    },
    true
  );

  // Also catch SPA logins (e.g. clicking a login button without native form submit)
  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest('button, input[type="submit"]');
      if (!btn) return;
      const pwInput = document.querySelector('input[type="password"]');
      if (!pwInput || !pwInput.value) return;
      const userInput = findUsernameField(pwInput);
      const username = userInput ? userInput.value.trim() : '';
      setTimeout(() => {
        ipcRenderer.sendToHost('vantex-pw-submit', {
          origin: location.origin,
          username,
          password: pwInput.value
        });
      }, 150);
    },
    true
  );
}

ipcRenderer.on('vantex-autofill', (_, creds) => {
  if (!creds || !creds.password) return;
  const pwInput = document.querySelector('input[type="password"]');
  if (!pwInput) return;
  const userInput = findUsernameField(pwInput);
  if (userInput && creds.username && !userInput.value) {
    userInput.value = creds.username;
    userInput.dispatchEvent(new Event('input', { bubbles: true }));
    userInput.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (!pwInput.value) {
    pwInput.value = creds.password;
    pwInput.dispatchEvent(new Event('input', { bubbles: true }));
    pwInput.dispatchEvent(new Event('change', { bubbles: true }));
  }
});

ipcRenderer.on('vantex-shields-state', (_, enabled) => {
  shieldsEnabled = Boolean(enabled);
  if (!shieldsEnabled) {
    document.getElementById('vantex-adblock-css')?.remove();
    document.getElementById('vantex-ublock-cosmetics')?.remove();
  } else {
    injectAdblockCSS();
  }
});

function injectYouTubePlayerPatch() {
  if (!location.hostname.includes('youtube.com')) return;
  const code = `
    (function() {
      if (window.__vxYtPatched) return;
      window.__vxYtPatched = true;
      const stripAds = (obj) => {
        if (!obj || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) {
          for (let i = obj.length - 1; i >= 0; i--) {
            const it = obj[i];
            if (it && typeof it === 'object' && (it.adSlotRenderer || it.promotedSparklesWebRenderer || it.displayAdRenderer || it.promotedVideoRenderer)) {
              obj.splice(i, 1);
            }
          }
          return obj;
        }
        delete obj.adPlacements;
        delete obj.playerAds;
        delete obj.adSlots;
        delete obj.adBreakHeartbeatParams;
        if (obj.playerResponse) stripAds(obj.playerResponse);
        return obj;
      };
      let _ytInit = window.ytInitialPlayerResponse;
      if (_ytInit) stripAds(_ytInit);
      try {
        Object.defineProperty(window, 'ytInitialPlayerResponse', {
          configurable: true,
          get() { return _ytInit; },
          set(val) { _ytInit = stripAds(val); }
        });
      } catch (_) {}
      const origParse = JSON.parse;
      JSON.parse = function(text, reviver) {
        return stripAds(origParse.call(this, text, reviver));
      };
      const origResJson = Response.prototype.json;
      Response.prototype.json = function() {
        return origResJson.apply(this, arguments).then(stripAds);
      };
      const origFetch = window.fetch;
      window.fetch = async function(...args) {
        const res = await origFetch.apply(this, args);
        const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
        if (url.includes('/youtubei/v1/player') || url.includes('/youtubei/v1/next') || url.includes('/youtubei/v1/browse')) {
          try {
            const clone = res.clone();
            const data = stripAds(await clone.json());
            return new Response(JSON.stringify(data), {
              status: res.status,
              statusText: res.statusText,
              headers: res.headers
            });
          } catch (_) {}
        }
        return res;
      };
    })();
  `;
  try {
    webFrame.executeJavaScript(code, true).catch(() => { });
  } catch (_) { }
}

// 3. Real Anti-Fingerprinting (Canvas, WebGL, AudioContext, Navigator, Screen)
function injectAntiFingerprinting() {
  if (!/^https?:$/i.test(location.protocol)) return;
  let cfg = { enabled: true, seed: 1337 };
  try {
    const res = ipcRenderer.sendSync('get-fingerprint-config');
    if (res && typeof res === 'object') cfg = res;
  } catch (_) { }
  if (!cfg.enabled) return;

  const code = `
    (function() {
      if (window.__vxFpPatched) return;
      window.__vxFpPatched = true;
      const SEED = ${Number(cfg.seed) || 1337};
      const prng = (n) => {
        let x = Math.imul(SEED ^ n, 0x45d9f3b);
        x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
        return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
      };
      const def = (obj, prop, val) => {
        try {
          Object.defineProperty(obj, prop, { get: () => val, configurable: true });
        } catch (_) {}
      };

      // 1. Navigator hardware & automation unification
      def(Navigator.prototype, 'hardwareConcurrency', 8);
      def(Navigator.prototype, 'deviceMemory', 8);
      def(Navigator.prototype, 'webdriver', false);
      if (typeof Navigator.prototype.getBattery === 'function') {
        try {
          Navigator.prototype.getBattery = () => Promise.reject(new DOMException('Not allowed', 'NotAllowedError'));
        } catch (_) {}
      }

      // 2. Screen normalization (prevents taskbar-height & depth fingerprinting)
      try {
        const sw = screen.width, sh = screen.height;
        def(Screen.prototype, 'availWidth', sw);
        def(Screen.prototype, 'availHeight', sh);
        def(Screen.prototype, 'availLeft', 0);
        def(Screen.prototype, 'availTop', 0);
        def(Screen.prototype, 'colorDepth', 24);
        def(Screen.prototype, 'pixelDepth', 24);
      } catch (_) {}

      // 3. Canvas 2D deterministic per-session noise (imperceptible ±1 bit)
      const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
      const noiseCanvas = (canvas) => {
        try {
          const w = canvas.width, h = canvas.height;
          if (!w || !h || w * h > 2000000) return;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const img = origGetImageData.call(ctx, 0, 0, Math.min(w, 16), Math.min(h, 16));
          const d = img.data;
          for (let i = 0; i < d.length; i += 16) {
            const delta = prng(i + w * 31 + h) > 0.5 ? 1 : -1;
            d[i] = Math.max(0, Math.min(255, d[i] + delta));
          }
          ctx.putImageData(img, 0, 0);
        } catch (_) {}
      };
      const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function(...args) {
        noiseCanvas(this);
        return origToDataURL.apply(this, args);
      };
      const origToBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function(...args) {
        noiseCanvas(this);
        return origToBlob.apply(this, args);
      };
      CanvasRenderingContext2D.prototype.getImageData = function(...args) {
        const img = origGetImageData.apply(this, args);
        try {
          const d = img.data;
          for (let i = 0; i < Math.min(d.length, 256); i += 16) {
            const delta = prng(i + d.length) > 0.5 ? 1 : -1;
            d[i] = Math.max(0, Math.min(255, d[i] + delta));
          }
        } catch (_) {}
        return img;
      };

      // 4. WebGL / WebGL2 GPU vendor & renderer unification
      const patchWebGL = (proto) => {
        if (!proto || !proto.getParameter) return;
        const origGetParam = proto.getParameter;
        proto.getParameter = function(param) {
          if (param === 37445) return 'Google Inc. (Intel)';
          if (param === 37446) return 'ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)';
          return origGetParam.apply(this, arguments);
        };
      };
      if (typeof WebGLRenderingContext !== 'undefined') patchWebGL(WebGLRenderingContext.prototype);
      if (typeof WebGL2RenderingContext !== 'undefined') patchWebGL(WebGL2RenderingContext.prototype);

      // 5. AudioContext deterministic micro-noise (inaudible 1e-7)
      if (typeof AudioBuffer !== 'undefined' && AudioBuffer.prototype.getChannelData) {
        const origGetChannelData = AudioBuffer.prototype.getChannelData;
        AudioBuffer.prototype.getChannelData = function(...args) {
          const buf = origGetChannelData.apply(this, args);
          if (buf && !buf.__vxNoised) {
            try {
              const step = Math.max(1, Math.floor(buf.length / 64));
              for (let i = 0; i < buf.length; i += step) {
                buf[i] += (prng(i + 77) - 0.5) * 1e-7;
              }
              Object.defineProperty(buf, '__vxNoised', { value: true });
            } catch (_) {}
          }
          return buf;
        };
      }
    })();
  `;
  try {
    webFrame.executeJavaScript(code, true).catch(() => { });
  } catch (_) { }
}

// 4. Vantex Search theme disabled on native pages; keep minimal popup blocker on DDG/Brave
function setupVantexSearchTheme() {
  return;
}

// Run immediately at script start before page scripts
injectAntiFingerprinting();
injectYouTubePlayerPatch();

function setInputValueReactSafe(el, val) {
  if (!el) return;
  try {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    if (setter) setter.call(el, val);
    else el.value = val;
  } catch (_) {
    el.value = val;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function getBaseDomain(host) {
  const clean = String(host || '').toLowerCase().replace(/^www\./, '');
  const parts = clean.split('.');
  return parts.length >= 2 ? parts.slice(-2).join('.') : clean;
}

function setupInPageAutofillPicker() {
  let hostEl = null;
  let activeInput = null;
  let cachedList = null;
  let lastFetch = 0;

  function closePicker() {
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
    activeInput = null;
  }

  function isLoginField(el) {
    if (!el || el.tagName !== 'INPUT' || el.readOnly || el.disabled) return false;
    const t = (el.type || 'text').toLowerCase();
    if (t === 'password') return true;
    const ac = (el.getAttribute('autocomplete') || '').toLowerCase();
    const nm = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '')).toLowerCase();
    const hasPwOnPage = Boolean(document.querySelector('input[type="password"]'));
    if (t === 'email') return true;
    if ((t === 'text' || t === 'tel') && (ac.includes('user') || ac.includes('email') || hasPwOnPage || /user|mail|correo|login|account|usuario/.test(nm))) {
      return true;
    }
    return false;
  }

  async function getMatchingCreds() {
    const now = Date.now();
    if (!cachedList || now - lastFetch > 4000) {
      try {
        cachedList = (await ipcRenderer.invoke('get-passwords')) || [];
        lastFetch = now;
      } catch (_) {
        cachedList = [];
      }
    }
    const currHost = location.hostname.toLowerCase();
    const currBase = getBaseDomain(currHost);
    return cachedList.filter((item) => {
      if (!item || !item.origin) return false;
      try {
        const h = new URL(item.origin).hostname.toLowerCase();
        return h === currHost || getBaseDomain(h) === currBase;
      } catch (_) {
        return false;
      }
    });
  }

  async function showPicker(target) {
    if (!isLoginField(target)) return;
    const matches = await getMatchingCreds();
    if (!matches.length) {
      closePicker();
      return;
    }
    closePicker();
    activeInput = target;

    const r = target.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;

    hostEl = document.createElement('div');
    hostEl.id = 'vantex-autofill-host';
    hostEl.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:auto;';
    const top = Math.min(window.innerHeight - 10, r.bottom + 6);
    const width = Math.max(240, Math.min(360, r.width));
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, r.left));
    hostEl.style.top = Math.round(top) + 'px';
    hostEl.style.left = Math.round(left) + 'px';
    hostEl.style.width = Math.round(width) + 'px';

    const shadow = hostEl.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      .box {
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
        border-radius: 16px;
        overflow: hidden;
        padding: 6px;
        background:
          radial-gradient(120% 70% at 0% 0%, rgba(168,85,247,0.28), transparent 60%),
          radial-gradient(120% 70% at 100% 100%, rgba(34,211,238,0.22), transparent 60%),
          rgba(16, 15, 28, 0.94);
        border: 1px solid rgba(255,255,255,0.18);
        backdrop-filter: blur(28px) saturate(185%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), 0 18px 46px rgba(0,0,0,0.68);
        color: #f4f5fc;
      }
      .hdr {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px 7px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: #a5f3fc;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        margin-bottom: 4px;
      }
      .item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: 100%;
        padding: 9px 11px;
        border: none;
        border-radius: 11px;
        background: transparent;
        color: #f8f9ff;
        text-align: left;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .item:hover {
        background: linear-gradient(90deg, rgba(168,85,247,0.32), rgba(34,211,238,0.24));
      }
      .user {
        font-size: 13px;
        font-weight: 600;
        color: #ffffff;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dots {
        font-size: 11px;
        color: rgba(206,212,238,0.65);
        letter-spacing: 0.12em;
      }
    `;
    const box = document.createElement('div');
    box.className = 'box';
    const hdr = document.createElement('div');
    hdr.className = 'hdr';
    hdr.textContent = '🔑 Contraseñas de Vantex';
    box.appendChild(hdr);

    matches.forEach((cred) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item';
      const u = document.createElement('div');
      u.className = 'user';
      u.textContent = cred.username || '(sin usuario)';
      const d = document.createElement('div');
      d.className = 'dots';
      d.textContent = '••••••••••';
      btn.appendChild(u);
      btn.appendChild(d);
      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const pwInput = target.type === 'password'
          ? target
          : (target.form || target.closest('form') || document).querySelector('input[type="password"]');
        const userInput = target.type === 'password'
          ? findUsernameField(target)
          : target;
        if (userInput && cred.username) setInputValueReactSafe(userInput, cred.username);
        if (pwInput && cred.password) setInputValueReactSafe(pwInput, cred.password);
        closePicker();
      });
      box.appendChild(btn);
    });

    shadow.appendChild(style);
    shadow.appendChild(box);
    (document.body || document.documentElement).appendChild(hostEl);
  }

  document.addEventListener('focusin', (e) => {
    if (isLoginField(e.target)) showPicker(e.target);
  }, true);

  document.addEventListener('click', (e) => {
    if (hostEl && e.target === hostEl) return;
    if (isLoginField(e.target)) showPicker(e.target);
    else closePicker();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePicker();
  }, true);

  window.addEventListener('scroll', closePicker, true);
  window.addEventListener('resize', closePicker);
}

window.addEventListener('DOMContentLoaded', () => {
  injectAdblockCSS();
  setupYouTubeAdSkipper();
  setupPasswordCapture();
  setupInPageAutofillPicker();
  setupVantexSearchTheme();
});

// Mouse side buttons (Back = 3, Forward = 4) inside webview pages -> forward to host browser
function handleSideMouseButton(e) {
  if (e.button === 3 || e.button === 4) {
    e.preventDefault();
    e.stopPropagation();
    const dir = e.button === 3 ? 'back' : 'forward';
    try { ipcRenderer.send('vantex-guest-nav', dir); } catch (_) { }
    try { ipcRenderer.sendToHost('vantex-mouse-nav', dir); } catch (_) { }
  }
}
window.addEventListener('mouseup', handleSideMouseButton, true);
window.addEventListener('auxclick', handleSideMouseButton, true);

// Ctrl + Mouse Wheel zoom forwarding to host browser
window.addEventListener('wheel', (e) => {
  if (e.ctrlKey) {
    e.preventDefault();
    try { ipcRenderer.sendToHost('vantex-zoom-wheel', e.deltaY < 0 ? 1 : -1); } catch (_) { }
  }
}, { passive: false });
