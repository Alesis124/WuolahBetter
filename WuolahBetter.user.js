// ==UserScript==
// @name         WuolahBetter
// @namespace    https://github.com/Alesis124/WuolahBetter
// @version      1.2.8
// @description  Mejoras para Wuolah: descarga y reparacion de PDF (PC y movil), pagina 1 del visor, modo Pro en cliente, bloqueo de anuncios/analiticas y ocultacion de avisos no-PRO.
// @author       Alesis124
// @license      MIT
// @homepageURL  https://github.com/Alesis124/WuolahBetter
// @supportURL   https://github.com/Alesis124/WuolahBetter/issues
// @updateURL    https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @downloadURL  https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @match        https://wuolah.com/*
// @match        https://www.wuolah.com/*
// @require      https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js
// @resource     gulag-wasm  https://cdn.jsdelivr.net/npm/gulagcleaner_wasm@0.12.2/gulagcleaner_wasm_bg.wasm
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM_download
// @grant        GM.getResourceUrl
// @grant        GM_getResourceURL
// @grant        unsafeWindow
// @connect      cdn.wuolahstatic.com
// @connect      wuolahstatic.com
// @connect      api.wuolah.com
// @connect      cdn.jsdelivr.net
// @run-at       document-start
// ==/UserScript==

/*
 * ============================================================
 *                       WuolahBetter
 * ============================================================
 * Copyright (c) 2026 Alesis124
 * https://github.com/Alesis124/WuolahBetter
 *
 * Autor y mantenimiento: Alesis124
 * Creditos: Pablo Ferreiro (WuolahExtra v1.4.2) - https://github.com/pablouser1/WuolahExtra
 * Licencia MIT.
 * ============================================================
 */

(function () {
  'use strict';

  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const LOG_PREFIX = '[WuolahBetter]';

  const CONFIG_KEY_PRO_MODE = 'wuolah_better_pro_mode';
  const CONFIG_KEY_NO_ANALYTICS = 'wuolah_better_no_analytics';
  const CONFIG_KEY_NO_UI_ADS = 'wuolah_better_no_ui_ads';
  const CONFIG_KEY_CLEAN_UI = 'wuolah_better_clean_ui';
  const CONFIG_KEY_COPY_PAGE1 = 'wuolah_better_copy_page1_canvas';
  const CONFIG_KEY_BTN_POS = 'wuolah_better_button_pos';
  const CONFIG_KEY_USE_SHARE = 'wuolah_better_use_share';
  const CONFIG_KEY_HIDE_PRO_UI = 'wuolah_better_hide_pro_ui';

  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isMobileOrTablet = isTouchDevice || isMobileUA || Math.min(window.innerWidth, window.innerHeight) < 768;

  const GULAG_WASM_CDN = 'https://cdn.jsdelivr.net/npm/gulagcleaner_wasm@0.12.2/gulagcleaner_wasm_bg.wasm';
  const MAX_GULAG_SIZE = 60 * 1024 * 1024;

  const CLEAN_UI_CSS = `
    #social-community { display: none; }
    #community_layout main div.css-4p83pq,
    #community_layout main hr,
    #community_layout main div.chakra-stack.css-n21gh5,
    #community_layout main div.css-8nthb6 { display: none; }
    #subject_layout div.chakra-stack.css-vhl2wk,
    #subject_layout div.css-l0afcj { display: none; }
  `;

  const PRO_UI_CSS = `
    [data-wb-pro-hidden="1"] { display: none !important; }
    iframe[src*="googlesyndication"],
    iframe[src*="doubleclick"],
    iframe[src*="imasdk.googleapis"],
    iframe[src*="fundingchoicesmessages"],
    iframe[src*="nexx360"],
    iframe[src*="adservice"],
    ins.adsbygoogle,
    [id^="google_ads_iframe"],
    [id*="div-gpt-ad"],
    [data-ad-slot],
    [data-google-query-id] { display: none !important; }
  `;

  const UPSELL_CLEAN_RE = /^(hazte pro(\+)?|hazte pro plus|pro plus|pro\+|pasate a pro(\+)?|actualiza a pro(\+)?|mejora a pro(\+)?|desbloquea con pro(\+)?|desbloquea el pro(\+)?|free)$/;
  const UPSELL_CONTAINS_RE = /\b(hazte pro(\+)?|pasate a pro(\+)?|actualiza a pro(\+)?|mejora a pro(\+)?|pro plus)\b/;
  const PAYWALL_CLEAN_RE = /(acceso limitado a este documento|limitamos los archivos|pidele al creador|para asegurar la maxima velocidad|desbloquea este documento|solo para (usuarios )?pro|hazte pro para|documento disponible solo para pro|sube el documento en varias partes)/;

  const log = (...a) => console.log(LOG_PREFIX, ...a);
  const warn = (...a) => console.warn(LOG_PREFIX, ...a);
  const err = (...a) => console.error(LOG_PREFIX, ...a);

  function getStored(key, def) {
    try {
      if (typeof GM_getValue === 'function') {
        const v = GM_getValue(key, undefined);
        if (v !== undefined) return v;
      }
    } catch (_) {}
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : def;
    } catch (_) {
      return def;
    }
  }

  function setStored(key, val) {
    try { if (typeof GM_setValue === 'function') GM_setValue(key, val); } catch (_) {}
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function boolConf(key, def) {
    const v = getStored(key, def);
    return typeof v === 'boolean' ? v : def;
  }

  let proMode = boolConf(CONFIG_KEY_PRO_MODE, true);
  let noAnalytics = boolConf(CONFIG_KEY_NO_ANALYTICS, true);
  let noUiAds = boolConf(CONFIG_KEY_NO_UI_ADS, true);
  let cleanUi = boolConf(CONFIG_KEY_CLEAN_UI, false);
  let copyPage1FromViewer = boolConf(CONFIG_KEY_COPY_PAGE1, true);
  let useShareApi = boolConf(CONFIG_KEY_USE_SHARE, false);
  let hideProUi = boolConf(CONFIG_KEY_HIDE_PRO_UI, true);

  let capturedPdfBuf = null;
  let capturedDocId = null;
  let lastSeenDocId = null;
  let seenPdfUrls = [];
  let isProcessing = false;
  let isDownloading = false;

  function getPdfLib() {
    try { if (typeof globalThis !== 'undefined' && globalThis['PDFLib']) return globalThis['PDFLib']; } catch (_) {}
    try { if (pageWin && pageWin['PDFLib']) return pageWin['PDFLib']; } catch (_) {}
    try { if (typeof window !== 'undefined' && window['PDFLib']) return window['PDFLib']; } catch (_) {}
    return null;
  }

  function isPdfBuffer(buf) {
    if (!buf || buf.byteLength < 5) return false;
    const u8 = new Uint8Array(buf, 0, 5);
    return u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46;
  }

  function isCompletePdfBuffer(buf) {
    if (!isPdfBuffer(buf) || buf.byteLength < 1024) return false;
    const u8 = new Uint8Array(buf);
    const tailLen = Math.min(2048, u8.length);
    const tailStart = u8.length - tailLen;
    let tailStr = '';
    for (let i = tailStart; i < u8.length; i++) {
      tailStr += String.fromCharCode(u8[i]);
    }
    return tailStr.includes('%%EOF');
  }

  function xor27WithLimit(buf, limit) {
    const u8 = new Uint8Array(buf.slice(0));
    const n = Math.min(limit, u8.length);
    for (let i = 0; i < n; i++) u8[i] ^= 27;
    return u8;
  }

  function looksLikeValidPdfBody(u8) {
    const checkLen = Math.min(u8.length, 2048);
    let s = '';
    for (let i = 5; i < checkLen; i++) {
      const c = u8[i];
      s += (c >= 32 && c <= 126) ? String.fromCharCode(c) : ' ';
    }
    return /(?:obj|Catalog|Pages|endobj)/.test(s);
  }

  function decodePdfBuffer(buf) {
    if (!buf || buf.byteLength < 5) return null;
    const u8 = new Uint8Array(buf);

    if (isPdfBuffer(buf) && looksLikeValidPdfBody(u8)) {
      return buf;
    }

    const dec1024 = xor27WithLimit(buf, 1024);
    if (isPdfBuffer(dec1024.buffer) && looksLikeValidPdfBody(dec1024)) {
      return dec1024.buffer;
    }

    if (isPdfBuffer(buf)) {
      const decBody = new Uint8Array(buf.slice(0));
      const limit = Math.min(1024, decBody.length);
      for (let i = 5; i < limit; i++) decBody[i] ^= 27;
      if (isPdfBuffer(decBody.buffer) && looksLikeValidPdfBody(decBody)) {
        return decBody.buffer;
      }
    }

    const dec100 = xor27WithLimit(buf, 100);
    if (isPdfBuffer(dec100.buffer)) {
      return dec100.buffer;
    }

    return null;
  }

  function replaceInvalidRefWithNull(u8, numStr, genStr) {
    const target = `${numStr} ${genStr} R`;
    const repStr = 'null'.padEnd(target.length, ' ');
    const tBytes = new TextEncoder().encode(target);
    const rBytes = new TextEncoder().encode(repStr);
    const out = new Uint8Array(u8);
    let replaced = 0;

    const isDigit = (b) => b >= 48 && b <= 57;
    const isAlphaNum = (b) => (b >= 48 && b <= 57) || (b >= 65 && b <= 90) || (b >= 97 && b <= 122);

    for (let i = 0; i <= out.length - tBytes.length; i++) {
      let match = true;
      for (let j = 0; j < tBytes.length; j++) {
        if (out[i + j] !== tBytes[j]) { match = false; break; }
      }
      if (match) {
        const prev = i > 0 ? out[i - 1] : 32;
        const next = i + tBytes.length < out.length ? out[i + tBytes.length] : 32;
        if (!isDigit(prev) && !isAlphaNum(next)) {
          out.set(rBytes, i);
          replaced++;
          i += tBytes.length - 1;
        }
      }
    }
    return { buf: out, replaced };
  }

  function extractDocIdFromText(text) {
    if (!text) return null;
    const s = String(text);
    let m = s.match(/\/(?:views\/)?documents?\/(\d+)/i);
    if (m) return m[1];
    m = s.match(/-pdf-(\d+)/i);
    if (m) return m[1];
    m = s.match(/documents\/(\d+)/i);
    if (m) return m[1];
    m = s.match(/-(\d{5,})(?:[-/?]|$)/);
    if (m) return m[1];
    return null;
  }

  function getCurrentDocId() {
    const fromUrl = extractDocIdFromText(location.pathname + location.search);
    if (fromUrl) { lastSeenDocId = fromUrl; return fromUrl; }
    if (lastSeenDocId) return lastSeenDocId;
    for (const u of seenPdfUrls) {
      const id = extractDocIdFromText(u);
      if (id) { lastSeenDocId = id; return id; }
    }
    for (const el of document.querySelectorAll('a[href*="-pdf-"], a[href*="/document"]')) {
      const id = extractDocIdFromText(el.getAttribute('href') || el.href);
      if (id) { lastSeenDocId = id; return id; }
    }
    return null;
  }

  function getDocumentNameFallback(docId) {
    for (const el of document.querySelectorAll('h1,h2,h3,h4,span,p,div,a')) {
      if (el.children.length > 0) continue;
      const t = (el.textContent || '').trim();
      if (/^[^\\/:*?"<>|]{1,120}\.pdf$/i.test(t)) return t;
    }
    const slugMatch = location.pathname.match(/\/([^/]+-pdf-\d+)/i);
    if (slugMatch && slugMatch[1]) {
      return slugMatch[1].replace(/-/g, ' ') + '.pdf';
    }
    return docId ? `apuntes-${docId}.pdf` : 'APUNTES.pdf';
  }

  function registerPdfUrl(url) {
    if (!url) return;
    if (/\.pdf(\?|$)/i.test(url) && !seenPdfUrls.includes(url)) {
      seenPdfUrls.push(url);
      log('URL PDF registrada:', url);
      const id = extractDocIdFromText(url);
      if (id) lastSeenDocId = id;
    }
  }

  function registerCapturedPdf(buf, source, url) {
    if (!buf || buf.byteLength < 1024) return;
    const candidate = decodePdfBuffer(buf);
    if (!candidate) return;
    if (!isCompletePdfBuffer(candidate)) {
      log(`Ignorado posible chunk parcial (${source}), bytes=${candidate.byteLength}`);
      return;
    }
    const id = extractDocIdFromText(url) || extractDocIdFromText(location.pathname);
    if (capturedPdfBuf && capturedDocId === id && capturedPdfBuf.byteLength > candidate.byteLength) return;
    capturedDocId = id;
    capturedPdfBuf = candidate.slice(0);
    log(`PDF completo capturado (${source}), bytes=${candidate.byteLength}`);
  }

  function findCdnPdfUrls(docId) {
    const urls = new Set();
    if (docId) {
      for (const u of seenPdfUrls) {
        if (u.includes(`/${docId}`) || extractDocIdFromText(u) === docId) urls.add(u);
      }
      try {
        for (const entry of performance.getEntriesByType('resource')) {
          if (/\.pdf(\?|$)/i.test(entry.name)) {
            if (entry.name.includes(`/${docId}`) || extractDocIdFromText(entry.name) === docId) urls.add(entry.name);
          }
        }
      } catch (_) {}
    }
    if (urls.size === 0) {
      for (const u of seenPdfUrls) urls.add(u);
      try {
        for (const entry of performance.getEntriesByType('resource')) {
          if (/\.pdf(\?|$)/i.test(entry.name)) urls.add(entry.name);
        }
      } catch (_) {}
    }
    const lista = Array.from(urls);
    if (docId && !lista.some(u => extractDocIdFromText(u) === docId)) lista.reverse();
    return lista;
  }

  function getPathname(urlStr) {
    try { return new URL(urlStr, location.origin).pathname; } catch (_) { return urlStr || ''; }
  }

  function patchJsonResponse(res, transform) {
    try { res.json = () => res.clone().json().then(transform); } catch (_) {}
  }

  function patchProFlagsDeep(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
    const out = { ...obj };
    if ('isPro' in out) out.isPro = true;
    if ('isProPlus' in out) out.isProPlus = true;
    if ('pro' in out && typeof out.pro === 'boolean') out.pro = true;
    if ('isProUser' in out) out.isProUser = true;
    if ('isPremium' in out) out.isPremium = true;
    if ('requiresPro' in out) out.requiresPro = false;
    if ('isProRequired' in out) out.isProRequired = false;
    if ('proRequired' in out) out.proRequired = false;
    if ('blocked' in out && typeof out.blocked === 'boolean') out.blocked = false;
    if ('isBlocked' in out && typeof out.isBlocked === 'boolean') out.isBlocked = false;
    if ('locked' in out && typeof out.locked === 'boolean') out.locked = false;
    if ('isLocked' in out && typeof out.isLocked === 'boolean') out.isLocked = false;
    if ('canDownload' in out && typeof out.canDownload === 'boolean') out.canDownload = true;
    if ('canView' in out && typeof out.canView === 'boolean') out.canView = true;
    if ('hasAccess' in out && typeof out.hasAccess === 'boolean') out.hasAccess = true;
    if (out.user && typeof out.user === 'object' && !Array.isArray(out.user)) {
      out.user = patchProFlagsDeep(out.user);
    }
    if (out.data && typeof out.data === 'object' && !Array.isArray(out.data)) {
      out.data = patchProFlagsDeep(out.data);
    }
    return out;
  }

  // =========================================================================
  // OCULTAR AVISOS NO-PRO, UPSELLS Y ANUNCIOS
  // =========================================================================
  let proUiStyleEl = null;
  let proUiCleanupTimer = null;

  function syncProUiStyle() {
    if (hideProUi) {
      if (!proUiStyleEl) {
        proUiStyleEl = document.createElement('style');
        proUiStyleEl.id = 'wuolah-pro-ui-style';
        proUiStyleEl.textContent = PRO_UI_CSS;
        (document.head || document.documentElement).appendChild(proUiStyleEl);
      }
    } else {
      if (proUiStyleEl) {
        proUiStyleEl.remove();
        proUiStyleEl = null;
      }
      document.querySelectorAll('[data-wb-pro-hidden="1"]').forEach(el => el.removeAttribute('data-wb-pro-hidden'));
    }
  }

  function normalizeUiText(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s+]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isExcludedFromProUi(el) {
    if (!el || !el.closest) return false;
    return !!el.closest('#wuolah-dl-button, #wuolah-dl-status, #wuolah-dl-progress, #wuolah-dl-style, .rpv-core__page-layer, .rpv-core__inner-container, canvas');
  }

  function markProHidden(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    if (el.getAttribute('data-wb-pro-hidden') === '1') return;
    el.setAttribute('data-wb-pro-hidden', '1');
  }

  function hideCardFor(el) {
    if (!el || isExcludedFromProUi(el)) return;
    let card = el;
    let cur = el;
    for (let depth = 0; depth < 6 && cur && cur.parentElement; depth++) {
      const p = cur.parentElement;
      if (!p || p === document.body || p === document.documentElement) break;
      if (isExcludedFromProUi(p)) break;
      const pTxt = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (pTxt.length > 450) break;
      card = p;
      cur = p;
      try {
        const cs = getComputedStyle(p);
        if (parseFloat(cs.borderRadius) > 0 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') {
          break;
        }
      } catch (_) {}
    }
    markProHidden(card);
  }

  function applyProUiCleanup() {
    if (!hideProUi || !document.body) return;

    // 1) iframes y contenedores de anuncios
    try {
      document.querySelectorAll('iframe').forEach(iframe => {
        const src = (iframe.getAttribute('src') || '').toLowerCase();
        if (/googlesyndication|doubleclick|imasdk|fundingchoices|nexx360|adservice|prebid/.test(src)) {
          markProHidden(iframe);
          const parent = iframe.parentElement;
          if (parent && !isExcludedFromProUi(parent) && parent.children.length <= 2 && (parent.textContent || '').trim().length < 80) {
            markProHidden(parent);
          }
        }
      });
      document.querySelectorAll('ins.adsbygoogle, [id^="google_ads_iframe"], [id*="div-gpt-ad"], [data-ad-slot], [data-google-query-id]').forEach(el => markProHidden(el));
    } catch (_) {}

    // 2) Botones, enlaces y textos de upsell
    try {
      const candidates = document.querySelectorAll('button, a, [role="button"], span, p, h1, h2, h3, h4, h5, h6, b, strong, small, label, li, div');
      candidates.forEach(el => {
        if (isExcludedFromProUi(el)) return;
        if (el.getAttribute('data-wb-pro-hidden') === '1') return;

        const isInteractive = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button';
        if (!isInteractive && el.children && el.children.length > 0) {
          // Permitir solo si todos los hijos son SVG/BR/PATH (botones con icono)
          const hasNonSvgChild = Array.from(el.children).some(c => !['SVG', 'PATH', 'BR'].includes(c.tagName));
          if (hasNonSvgChild) return;
        }

        const rawTxt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!rawTxt || rawTxt.length > 300) return;

        const cleanTxt = normalizeUiText(rawTxt);

        if (UPSELL_CLEAN_RE.test(cleanTxt)) {
          const btn = el.closest('button, a, [role="button"]');
          if (btn && !isExcludedFromProUi(btn)) {
            markProHidden(btn);
            return;
          }
          if (cleanTxt === 'free') {
            const ctx = normalizeUiText((el.parentElement ? el.parentElement.textContent : '') + ' ' + (el.parentElement && el.parentElement.parentElement ? el.parentElement.parentElement.textContent : ''));
            const inHeader = !!el.closest('header, nav');
            if (inHeader || /user \d+|@user /.test(ctx)) {
              markProHidden(el);
            }
            return;
          }
          markProHidden(el);
          return;
        }

        if (UPSELL_CONTAINS_RE.test(cleanTxt)) {
          if (cleanTxt.length <= 80) {
            const btn = el.closest('button, a, [role="button"]');
            if (btn && !isExcludedFromProUi(btn)) markProHidden(btn);
            else markProHidden(el);
          } else {
            hideCardFor(el);
          }
          return;
        }

        if (PAYWALL_CLEAN_RE.test(cleanTxt)) {
          hideCardFor(el);
        }
      });
    } catch (_) {}

    // 3) Anuncios con etiqueta "Publicidad" / "Anuncio"
    try {
      document.querySelectorAll('span, p, div, aside, section').forEach(el => {
        if (isExcludedFromProUi(el)) return;
        if (el.children && el.children.length > 0) return;
        const txt = normalizeUiText(el.textContent);
        if (txt === 'publicidad' || txt === 'anuncio' || txt === 'patrocinado') {
          const cont = el.closest('aside, section, div');
          if (cont && !isExcludedFromProUi(cont)) markProHidden(cont);
        }
      });
    } catch (_) {}

    // 4) Atributos aria-label / title de upsell
    try {
      document.querySelectorAll('[aria-label], [title]').forEach(el => {
        if (isExcludedFromProUi(el)) return;
        const a = normalizeUiText((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || ''));
        if (UPSELL_CONTAINS_RE.test(a)) {
          const btn = el.closest('button, a, [role="button"]');
          if (btn && !isExcludedFromProUi(btn)) markProHidden(btn);
        }
      });
    } catch (_) {}
  }

  function scheduleProUiCleanup() {
    if (!hideProUi) return;
    if (proUiCleanupTimer) return;
    proUiCleanupTimer = setTimeout(() => {
      proUiCleanupTimer = null;
      applyProUiCleanup();
    }, 250);
  }

  function installNetworkHooks() {
    try {
      const origFetch = pageWin.fetch;
      if (origFetch && !origFetch.__wuolahBetterHooked) {
        const wrappedFetch = function (input, init) {
          let url = '';
          try {
            url = typeof input === 'string' ? input : (input instanceof URL ? input.href : (input && input.url) || String(input));
            registerPdfUrl(url);
            const id = extractDocIdFromText(url);
            if (id) lastSeenDocId = id;
            if (noAnalytics && /\/v2\/events(\?|$)/.test(url) && init && init.body) {
              init.body = JSON.stringify({ events: [] });
            }
          } catch (_) {}
          const p = origFetch.apply(this, arguments);
          p.then((res) => {
            try {
              if (!res || !res.ok) return;
              const path = getPathname(res.url || url);
              const ct = (res.headers.get('content-type') || '').toLowerCase();

              if (proMode && /^\/v2\/me(\/|$)/.test(path)) {
                patchJsonResponse(res, (d) => ({ ...patchProFlagsDeep(d), isPro: true, isProPlus: true }));
              } else if (proMode && /^\/v2\/(documents?|views?|subjects?|community|files?)(\/|$)/.test(path) && ct.includes('json')) {
                patchJsonResponse(res, (d) => patchProFlagsDeep(d));
              }

              if (noUiAds && /^\/v2\/a-d-s(\/|$)/.test(path)) {
                patchJsonResponse(res, () => ({ items: [] }));
              }

              const cr = res.headers.get('content-range') || '';
              if (!cr && (ct.includes('pdf') || ct.includes('octet-stream') || /\.pdf(\?|$)/i.test(res.url || url))) {
                res.clone().arrayBuffer().then(buf => registerCapturedPdf(buf, 'fetch', res.url || url)).catch(() => {});
              }

              if (hideProUi && (ct.includes('json') || path.startsWith('/v2/'))) {
                scheduleProUiCleanup();
              }
            } catch (_) {}
          }).catch(() => {});
          return p;
        };
        wrappedFetch.__wuolahBetterHooked = true;
        pageWin.fetch = wrappedFetch;
        log('Hook fetch instalado');
      }
    } catch (e) { warn('No se pudo instalar hook fetch:', e); }

    try {
      const XHR = pageWin.XMLHttpRequest;
      if (XHR && !XHR.prototype.__wuolahBetterHooked) {
        const origOpen = XHR.prototype.open;
        const origSend = XHR.prototype.send;
        XHR.prototype.open = function (method, url) {
          try {
            this.__wbUrl = String(url || '');
            registerPdfUrl(this.__wbUrl);
            const id = extractDocIdFromText(this.__wbUrl);
            if (id) lastSeenDocId = id;
          } catch (_) {}
          return origOpen.apply(this, arguments);
        };
        XHR.prototype.send = function () {
          this.addEventListener('load', () => {
            try {
              if (this.status === 206) return;
              const u = this.__wbUrl || '';
              const ct = (this.getResponseHeader('content-type') || '').toLowerCase();
              if (ct.includes('pdf') || ct.includes('octet-stream') || /\.pdf(\?|$)/i.test(u)) {
                if (this.response instanceof ArrayBuffer) {
                  registerCapturedPdf(this.response, 'xhr', u);
                } else if (this.response instanceof Blob) {
                  this.response.arrayBuffer().then(b => registerCapturedPdf(b, 'xhr-blob', u)).catch(() => {});
                }
              }
              if (hideProUi) scheduleProUiCleanup();
            } catch (_) {}
          });
          return origSend.apply(this, arguments);
        };
        XHR.prototype.__wuolahBetterHooked = true;
        log('Hook XHR instalado');
      }
    } catch (_) {}

    try {
      const origCreate = pageWin.URL.createObjectURL.bind(pageWin.URL);
      if (!origCreate.__wuolahBetterHooked) {
        const wrappedCreate = function (obj) {
          try {
            if (!isDownloading && obj instanceof pageWin.Blob && obj.size > 1024) {
              const t = (obj.type || '').toLowerCase();
              if (t === 'application/octet-stream' || t === 'application/pdf' || t === '') {
                obj.arrayBuffer().then(buf => registerCapturedPdf(buf, 'createObjectURL')).catch(() => {});
              }
            }
          } catch (_) {}
          return origCreate(obj);
        };
        wrappedCreate.__wuolahBetterHooked = true;
        pageWin.URL.createObjectURL = wrappedCreate;
        log('Hook createObjectURL instalado');
      }
    } catch (_) {}
  }

  function applyCleanUi() {
    let styleEl = document.getElementById('wuolah-extra-clean-ui');
    if (cleanUi) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'wuolah-extra-clean-ui';
        styleEl.textContent = CLEAN_UI_CSS;
        (document.head || document.documentElement).appendChild(styleEl);
      }
    } else if (styleEl) {
      styleEl.remove();
    }
  }

  async function getResourceUrlSafe(name) {
    try {
      if (typeof GM !== 'undefined' && GM && typeof GM.getResourceUrl === 'function') {
        return await GM.getResourceUrl(name);
      }
    } catch (_) {}
    try {
      if (typeof GM_getResourceURL === 'function') {
        return GM_getResourceURL(name);
      }
    } catch (_) {}
    if (name === 'gulag-wasm') return GULAG_WASM_CDN;
    throw new Error('No se pudo obtener el recurso ' + name);
  }

  function gmRequest(options) {
    return new Promise((resolve, reject) => {
      const opts = {
        method: options.method || 'GET',
        url: options.url,
        headers: options.headers || {},
        data: options.body || null,
        responseType: options.responseType || 'arraybuffer',
        onload: (res) => {
          if (res.status >= 200 && res.status < 300) resolve(res.response);
          else reject(new Error(`HTTP ${res.status}`));
        },
        onerror: (e) => reject(new Error((e && e.error) || 'Error de red')),
        ontimeout: () => reject(new Error('Timeout')),
      };
      try {
        if (typeof GM_xmlhttpRequest === 'function') {
          GM_xmlhttpRequest(opts);
          return;
        }
      } catch (_) {}
      try {
        if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
          const ret = GM.xmlHttpRequest(opts);
          if (ret && typeof ret.then === 'function') {
            ret.then(res => {
              if (res.status >= 200 && res.status < 300) resolve(res.response);
              else reject(new Error(`HTTP ${res.status}`));
            }).catch(e => reject(new Error((e && e.error) || 'Error de red')));
          }
          return;
        }
      } catch (_) {}
      try {
        if (pageWin && typeof pageWin.GM_xmlhttpRequest === 'function') {
          pageWin.GM_xmlhttpRequest(opts);
          return;
        }
      } catch (_) {}
      const fetchOpts = { method: opts.method, credentials: 'include' };
      if (opts.headers) fetchOpts.headers = opts.headers;
      if (opts.body) fetchOpts.body = opts.body;
      fetch(opts.url, fetchOpts)
        .then(r => r.ok ? (opts.responseType === 'text' ? r.text() : r.arrayBuffer()) : Promise.reject(new Error(`HTTP ${r.status}`)))
        .then(resolve)
        .catch(reject);
    });
  }

  async function getPdfBuffer(docId) {
    if (capturedPdfBuf && (!docId || capturedDocId === docId) && isCompletePdfBuffer(capturedPdfBuf)) {
      log('Usando PDF capturado del visor');
      return capturedPdfBuf.slice(0);
    }
    for (const url of findCdnPdfUrls(docId)) {
      try {
        log('Descargando PDF desde CDN:', url);
        const raw = await gmRequest({ url, responseType: 'arraybuffer' });
        const decoded = decodePdfBuffer(raw);
        if (decoded) return decoded;
      } catch (e) {
        log('Fallo en', url, e.message);
      }
    }
    return null;
  }

  async function waitForViewerPageCanvas(pageIndex = 0, timeoutMs = 6000) {
    const start = Date.now();
    let scrolled = false;

    while (Date.now() - start < timeoutMs) {
      let layer =
        document.querySelector(`.rpv-core__page-layer[data-virtual-index="${pageIndex}"]`) ||
        document.querySelector(`[data-testid="core__page-layer-${pageIndex}"]`) ||
        (pageIndex === 0 ? document.querySelector('.rpv-core__page-layer') : null);

      if (!layer && !scrolled && pageIndex === 0) {
        scrolled = true;
        try {
          const scroller =
            document.querySelector('.rpv-core__inner-pages') ||
            document.querySelector('[data-testid="core__inner-pages"]') ||
            document.querySelector('.rpv-core__inner-container');
          if (scroller) scroller.scrollTop = 0;
          const allLayers = Array.from(document.querySelectorAll('.rpv-core__page-layer'));
          if (allLayers.length > 0) layer = allLayers[0];
        } catch (_) {}
        await new Promise(r => setTimeout(r, 500));
      }

      if (layer) {
        const canvases = Array.from(layer.querySelectorAll('canvas'));
        if (canvases.length > 0) {
          canvases.sort((a, b) => (b.width * b.height) - (a.width * a.height));
          const canvas = canvases[0];
          if (canvas && canvas.width > 50 && canvas.height > 50) {
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            return canvas;
          }
        }
      }
      await new Promise(r => setTimeout(r, 200));
    }
    return null;
  }

  function getCanvasForExport(canvas) {
    const maxDim = isMobileOrTablet ? 1400 : 2200;
    if (canvas.width <= maxDim && canvas.height <= maxDim) return canvas;
    const scale = Math.min(maxDim / canvas.width, maxDim / canvas.height);
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(canvas.width * scale));
    tmp.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = tmp.getContext('2d');
    ctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
    return tmp;
  }

  function canvasToPngBytes(canvas) {
    return new Promise((resolve, reject) => {
      try {
        const exportCanvas = getCanvasForExport(canvas);
        exportCanvas.toBlob((blob) => {
          if (!blob) {
            try {
              const dataUrl = exportCanvas.toDataURL('image/png');
              const b64 = dataUrl.split(',')[1];
              const bin = atob(b64);
              const arr = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
              resolve(arr.buffer);
            } catch (e) { reject(e); }
            return;
          }
          blob.arrayBuffer().then(resolve).catch(reject);
        }, 'image/png');
      } catch (e) { reject(e); }
    });
  }

  // =========================================================================
  // GULAGCLEANER WASM 0.12.2
  // =========================================================================
  let gulagWasm = undefined;
  let gulagBroken = false;
  let gulagModulePromise = null;
  let cachedUint8Memory0 = null;
  let cachedInt32Memory0 = null;
  let WASM_VECTOR_LEN = 0;

  function getUint8Memory0() {
    if (cachedUint8Memory0 === null || cachedUint8Memory0.byteLength === 0) {
      cachedUint8Memory0 = new Uint8Array(gulagWasm.memory.buffer);
    }
    return cachedUint8Memory0;
  }

  function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8Memory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
  }

  function getInt32Memory0() {
    if (cachedInt32Memory0 === null || cachedInt32Memory0.byteLength === 0) {
      cachedInt32Memory0 = new Int32Array(gulagWasm.memory.buffer);
    }
    return cachedInt32Memory0;
  }

  function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8Memory0().subarray(ptr / 1, ptr / 1 + len);
  }

  function gulag_clean_pdf(data, force_naive) {
    try {
      const retptr = gulagWasm.__wbindgen_add_to_stack_pointer(-16);
      const ptr0 = passArray8ToWasm0(data, gulagWasm.__wbindgen_malloc);
      const len0 = WASM_VECTOR_LEN;
      gulagWasm.clean_pdf(retptr, ptr0, len0, force_naive);
      var r0 = getInt32Memory0()[retptr / 4 + 0];
      var r1 = getInt32Memory0()[retptr / 4 + 1];
      var v2 = getArrayU8FromWasm0(r0, r1).slice();
      gulagWasm.__wbindgen_free(r0, r1 * 1, 1);
      return v2;
    } finally {
      gulagWasm.__wbindgen_add_to_stack_pointer(16);
    }
  }

  function gulag_initSync(module) {
    if (gulagWasm !== undefined) return gulagWasm;
    const imports = { wbg: {} };
    if (!(module instanceof WebAssembly.Module)) {
      module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    gulagWasm = instance.exports;
    cachedInt32Memory0 = null;
    cachedUint8Memory0 = null;
    return gulagWasm;
  }

  async function initGulagWasm() {
    if (gulagWasm !== undefined) return true;
    if (gulagBroken) return false;
    if (gulagModulePromise) return gulagModulePromise;
    gulagModulePromise = (async () => {
      try {
        const url = await getResourceUrlSafe('gulag-wasm');
        const buf = await gmRequest({ url, responseType: 'arraybuffer' });
        gulag_initSync(buf);
        log('GulagCleaner WASM inicializado');
        return true;
      } catch (e) {
        gulagBroken = true;
        warn('No se pudo inicializar GulagCleaner WASM:', e.message);
        return false;
      }
    })();
    return gulagModulePromise;
  }

  async function cleanWithGulag(buf) {
    if (gulagBroken || !buf || buf.byteLength > MAX_GULAG_SIZE) {
      if (buf && buf.byteLength > MAX_GULAG_SIZE) {
        log(`Archivo grande (${(buf.byteLength / 1048576).toFixed(1)} MB): se omite GulagCleaner`);
      }
      return null;
    }
    const ok = await initGulagWasm();
    if (!ok || gulagWasm === undefined) return null;

    try {
      const out = gulag_clean_pdf(new Uint8Array(buf), false);
      if (out && out.byteLength > 1024 && isPdfBuffer(out.buffer) && isCompletePdfBuffer(out.buffer)) {
        log('GulagCleaner (normal) OK');
        return out.buffer.slice(0);
      }
    } catch (e) {
      gulagBroken = true;
      warn('GulagCleaner normal fallo:', e.message);
    }

    if (!gulagBroken) {
      try {
        const out = gulag_clean_pdf(new Uint8Array(buf), true);
        if (out && out.byteLength > 1024 && isPdfBuffer(out.buffer) && isCompletePdfBuffer(out.buffer)) {
          log('GulagCleaner (force_naive) OK');
          return out.buffer.slice(0);
        }
      } catch (e) {
        gulagBroken = true;
        warn('GulagCleaner force_naive fallo:', e.message);
      }
    }

    return null;
  }

  // =========================================================================
  // PDF-LIB CON SANEAMIENTO SEGURO Y RECONSTRUCCION DE /Pages
  // =========================================================================
  function reconstruirIndicePaginas(pdfDoc, pdfLib) {
    const { PDFName, PDFDict, PDFPageLeaf, PDFPageTree, PDFNumber, PDFRef, PDFNull } = pdfLib;
    const ctx = pdfDoc.context;
    const refPages = pdfDoc.catalog.get(PDFName.of('Pages'));
    if (ctx.lookup(refPages) instanceof PDFDict) return 0;

    const hojas = ctx.enumerateIndirectObjects()
      .filter(([, obj]) => obj instanceof PDFPageLeaf)
      .sort(([a], [b]) => a.objectNumber - b.objectNumber);
    if (!hojas.length) return 0;

    const arbol = PDFPageTree.withContext(ctx);
    hojas.forEach(([ref]) => arbol.Kids().push(ref));
    arbol.set(PDFName.of('Count'), PDFNumber.of(hojas.length));
    ctx.assign(refPages, arbol);

    for (let n = 1; n <= ctx.largestObjectNumber; n++) {
      const ref = PDFRef.of(n);
      if (!ctx.lookup(ref)) ctx.assign(ref, PDFNull);
    }
    ctx.trailerInfo.Info = undefined;
    log(`Indice de paginas reconstruido: ${hojas.length} paginas`);
    return hojas.length;
  }

  async function loadPdfDocSanitized(decodedBuf) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) throw new Error('pdf-lib no esta disponible.');

    let u8 = new Uint8Array(decodedBuf);
    const replacedSet = new Set();

    for (let attempt = 0; attempt < 25; attempt++) {
      const origError = console.error;
      const origWarn = console.warn;
      const foundRefs = [];

      const captureRef = (args) => {
        const msg = args.map(String).join(' ');
        const m = msg.match(/Invalid object ref:\s*(\d+)\s+(\d+)\s+R/i);
        if (m) foundRefs.push({ num: m[1], gen: m[2] });
      };

      console.error = (...args) => { captureRef(args); origError.apply(console, args); };
      console.warn = (...args) => { captureRef(args); origWarn.apply(console, args); };

      let pdfDoc = null;
      let loadErr = null;

      try {
        pdfDoc = await pdfLib.PDFDocument.load(u8, {
          ignoreEncryption: true,
          throwOnInvalidObject: false,
          updateMetadata: false
        });
      } catch (e) {
        loadErr = e;
        captureRef([e && e.message ? e.message : String(e)]);
      } finally {
        console.error = origError;
        console.warn = origWarn;
      }

      if (foundRefs.length > 0) {
        let replacedAny = false;
        for (const ref of foundRefs) {
          if (ref.num === '2' && ref.gen === '0') continue;
          const key = `${ref.num} ${ref.gen} R`;
          if (replacedSet.has(key)) continue;
          replacedSet.add(key);
          const { buf, replaced } = replaceInvalidRefWithNull(u8, ref.num, ref.gen);
          if (replaced > 0) {
            log(`Sanando referencia invalida "${key}" -> null (${replaced} veces)`);
            u8 = buf;
            replacedAny = true;
          }
        }
        if (replacedAny) continue;
      }

      if (pdfDoc) {
        try {
          if (reconstruirIndicePaginas(pdfDoc, pdfLib)) pdfDoc.wbSinPagina1 = true;
          const count = pdfDoc.getPageCount();
          if (count > 0) {
            return pdfDoc;
          }
        } catch (e) {
          const msg = String(e && e.message ? e.message : e);
          if (/Expected instance of/i.test(msg)) {
            const key = '3 0 R';
            if (!replacedSet.has(key)) {
              const { buf, replaced } = replaceInvalidRefWithNull(u8, '3', '0');
              if (replaced > 0) {
                replacedSet.add(key);
                log(`Sanando pagina 1 invalida "3 0 R" -> null (${replaced} veces)`);
                u8 = buf;
                continue;
              }
            }
          }
        }
      }

      if (loadErr) {
        throw loadErr;
      }
      break;
    }

    throw new Error('pdf-lib no pudo cargar el PDF tras sanear referencias.');
  }

  function faltaPagina1(pdfDoc, pdfLib) {
    const { PDFName, PDFDict, PDFArray } = pdfLib;
    let nodo = pdfDoc.catalog.lookup(PDFName.of('Pages'));
    for (;;) {
      const kids = nodo.lookup(PDFName.of('Kids'));
      if (!(kids instanceof PDFArray)) return false;
      if (!kids.size()) return true;
      const primero = pdfDoc.context.lookup(kids.get(0));
      if (!(primero instanceof PDFDict)) return true;
      nodo = primero;
    }
  }

  async function processPdfWithCanvasPage1(inputBuf) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) {
      warn('pdf-lib no disponible; se devuelve el PDF tal cual.');
      return inputBuf;
    }

    let pdfDoc;
    try {
      pdfDoc = await loadPdfDocSanitized(inputBuf);
    } catch (e) {
      warn('No se pudo cargar el PDF en pdf-lib:', e.message);
      return inputBuf;
    }

    const pageCount = pdfDoc.getPageCount();
    log(`PDF cargado en pdf-lib: ${pageCount} paginas`);

    if (copyPage1FromViewer && pageCount >= 1) {
      const canvas = await waitForViewerPageCanvas(0);
      if (!canvas) {
        warn('No se encontro el canvas de la pagina 1 en el visor.');
      } else {
        try {
          log(`Canvas pagina 1 encontrado: ${canvas.width}x${canvas.height}`);
          const pngBytes = await canvasToPngBytes(canvas);
          const pngImage = await pdfDoc.embedPng(pngBytes);

          let width = 595.28, height = 841.89;
          try {
            const oldPage = pdfDoc.getPage(0);
            const size = oldPage.getSize();
            if (size && size.width > 0 && size.height > 0) {
              const girada = oldPage.getRotation().angle % 180 !== 0;
              width = girada ? size.height : size.width;
              height = girada ? size.width : size.height;
            }
          } catch (_) {}

          const perdida = pdfDoc.wbSinPagina1 || faltaPagina1(pdfDoc, pdfLib);
          const newPage = pdfDoc.insertPage(0, [width, height]);
          newPage.drawImage(pngImage, { x: 0, y: 0, width, height });
          if (perdida) log('La pagina 1 original no se podia leer: se inserta sin borrar ninguna.');
          else pdfDoc.removePage(1);
          log('Pagina 1 reemplazada con la captura del visor.');
        } catch (e) {
          warn('No se pudo incrustar el canvas de la pagina 1:', e.message);
        }
      }
    }

    try {
      const out = await pdfDoc.save({ useObjectStreams: false });
      log(`PDF final guardado por pdf-lib (${out.byteLength} bytes, ${pdfDoc.getPageCount()} paginas)`);
      return out.buffer;
    } catch (e) {
      warn('pdfDoc.save fallo:', e.message);
      return inputBuf;
    }
  }

  function setLoading(loading) {
    isProcessing = loading;
    const btn = document.getElementById('wuolah-dl-button');
    const bar = document.getElementById('wuolah-dl-progress');
    if (btn) {
      btn.disabled = loading;
      btn.classList.toggle('is-loading', loading);
    }
    if (bar) {
      bar.style.display = loading ? 'block' : 'none';
    }
  }

  function applySavedButtonPosition(btn) {
    const pos = getStored(CONFIG_KEY_BTN_POS, null);
    if (!pos || typeof pos.left !== 'number' || typeof pos.top !== 'number') return;
    const rect = btn.getBoundingClientRect();
    const maxLeft = Math.max(4, window.innerWidth - rect.width - 4);
    const maxTop = Math.max(4, window.innerHeight - rect.height - 4);
    const left = Math.min(Math.max(4, pos.left), maxLeft);
    const top = Math.min(Math.max(4, pos.top), maxTop);
    btn.style.left = left + 'px';
    btn.style.top = top + 'px';
    btn.style.right = 'auto';
    btn.style.bottom = 'auto';
  }

  function makeButtonDraggable(btn) {
    let pointerDown = false;
    let moved = false;
    let startX = 0, startY = 0;
    let startLeft = 0, startTop = 0;
    btn.addEventListener('pointerdown', (ev) => {
      if (btn.disabled) return;
      pointerDown = true;
      moved = false;
      startX = ev.clientX;
      startY = ev.clientY;
      const rect = btn.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      try { btn.setPointerCapture(ev.pointerId); } catch (_) {}
    });
    btn.addEventListener('pointermove', (ev) => {
      if (!pointerDown) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 12) moved = true;
      if (!moved) return;
      ev.preventDefault();
      const rect = btn.getBoundingClientRect();
      const left = Math.min(Math.max(4, startLeft + dx), window.innerWidth - rect.width - 4);
      const top = Math.min(Math.max(4, startTop + dy), window.innerHeight - rect.height - 4);
      btn.style.left = left + 'px';
      btn.style.top = top + 'px';
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
    });
    const endDrag = (ev) => {
      if (!pointerDown) return;
      pointerDown = false;
      try { btn.releasePointerCapture(ev.pointerId); } catch (_) {}
      if (moved) {
        const rect = btn.getBoundingClientRect();
        setStored(CONFIG_KEY_BTN_POS, { left: rect.left, top: rect.top });
      }
    };
    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', endDrag);
    return () => moved;
  }

  function ensureUI() {
    if (document.getElementById('wuolah-dl-button') || !document.body) return;
    const css = `
      #wuolah-dl-button {
        position: fixed !important;
        bottom: calc(20px + env(safe-area-inset-bottom, 0px)) !important;
        right: calc(16px + env(safe-area-inset-right, 0px)) !important;
        z-index: 2147483647 !important;
        min-width: 112px !important;
        height: 44px !important;
        padding: 0 18px !important;
        border-radius: 9999px !important;
        border: none !important;
        background: #1e88e5 !important;
        color: #fff !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 14px !important;
        font-weight: 600 !important;
        letter-spacing: 0.2px !important;
        box-shadow: 0 4px 14px rgba(0,0,0,0.35) !important;
        cursor: pointer !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box !important;
        user-select: none !important;
        touch-action: none !important;
        -webkit-tap-highlight-color: transparent !important;
        transition: background 0.15s ease, min-width 0.15s ease, width 0.15s ease, padding 0.15s ease !important;
      }
      #wuolah-dl-button:hover:not(:disabled) { background: #1565c0 !important; }
      #wuolah-dl-button:disabled { cursor: wait !important; background: #1565c0 !important; }
      #wuolah-dl-button .btn-label { display: inline-block; pointer-events: none; }
      #wuolah-dl-button.is-loading { min-width: 44px !important; width: 44px !important; padding: 0 !important; }
      #wuolah-dl-button.is-loading .btn-label { display: none; }
      #wuolah-dl-button .spinner {
        display: none;
        width: 22px;
        height: 22px;
        border: 3px solid rgba(255, 255, 255, 0.35);
        border-top-color: #ffffff;
        border-radius: 50%;
        animation: wuolah-dl-spin 0.8s linear infinite;
        box-sizing: border-box;
        pointer-events: none;
      }
      #wuolah-dl-button.is-loading .spinner { display: block; }
      @keyframes wuolah-dl-spin { to { transform: rotate(360deg); } }
      #wuolah-dl-progress {
        display: none;
        position: fixed !important;
        bottom: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: 4px !important;
        z-index: 2147483647 !important;
        background: rgba(30, 136, 229, 0.25) !important;
        overflow: hidden !important;
        pointer-events: none !important;
      }
      #wuolah-dl-progress::after {
        content: '';
        position: absolute;
        top: 0;
        left: -40%;
        width: 40%;
        height: 100%;
        background: #1e88e5;
        animation: wuolah-dl-bar 1.2s ease-in-out infinite;
      }
      @keyframes wuolah-dl-bar {
        0% { left: -40%; }
        100% { left: 100%; }
      }
      @media (max-width: 600px) {
        #wuolah-dl-button { height: 40px !important; min-width: 96px !important; font-size: 13px !important; padding: 0 14px !important; }
        #wuolah-dl-button.is-loading { width: 40px !important; height: 40px !important; min-width: 40px !important; }
        #wuolah-dl-button .spinner { width: 20px; height: 20px; }
      }
    `;
    const style = document.createElement('style');
    style.id = 'wuolah-dl-style';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);

    const btn = document.createElement('button');
    btn.id = 'wuolah-dl-button';
    btn.type = 'button';
    btn.title = 'Descargar PDF';
    btn.innerHTML = '<span class="btn-label">Descargar</span><span class="spinner"></span>';

    const wasMovedFn = makeButtonDraggable(btn);

    btn.addEventListener('click', (ev) => {
      if (wasMovedFn()) return;
      ev.preventDefault();
      ev.stopPropagation();
      log('Clic en boton Descargar detectado');
      handleDownloadClick();
    });

    const bar = document.createElement('div');
    bar.id = 'wuolah-dl-progress';

    document.body.appendChild(btn);
    document.body.appendChild(bar);

    applySavedButtonPosition(btn);
    window.addEventListener('resize', () => applySavedButtonPosition(btn));
  }

  async function triggerDownload(finalBuf, filename) {
    const blob = new Blob([finalBuf], { type: 'application/pdf' });

    if (useShareApi && isMobileOrTablet && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], filename, { type: 'application/pdf' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          log('Compartido via Web Share:', filename);
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') {
          log('Compartir cancelado por el usuario.');
          return;
        }
        warn('Web Share fallo, usando descarga directa:', e.message);
      }
    }

    isDownloading = true;
    const url = URL.createObjectURL(blob);
    isDownloading = false;

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      try { a.remove(); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 10 * 60 * 1000);

    log(`Descarga lanzada: ${filename}`);
  }

  async function handleDownloadClick() {
    if (isProcessing) {
      log('Ya hay una descarga en curso.');
      return;
    }
    const docId = getCurrentDocId();
    if (!docId && !capturedPdfBuf && seenPdfUrls.length === 0) {
      err('No se pudo identificar el documento.');
      return;
    }

    setLoading(true);
    try {
      log('Obteniendo PDF...');
      const decodedBuf = await getPdfBuffer(docId);
      if (!decodedBuf) {
        throw new Error('No se encontro el PDF. Espera a que el visor cargue el documento.');
      }

      let workingBuf = decodedBuf;
      try {
        const cleaned = await cleanWithGulag(decodedBuf);
        if (cleaned) {
          workingBuf = cleaned;
          log('Usando PDF limpio de GulagCleaner.');
        }
      } catch (e) {
        warn('GulagCleaner fallo:', e.message);
      }

      let finalBuf = workingBuf;
      try {
        finalBuf = await processPdfWithCanvasPage1(workingBuf);
      } catch (e) {
        warn('No se pudo incrustar pagina 1, se usa el buffer limpio:', e.message);
      }

      const baseName = getDocumentNameFallback(docId).replace(/\.pdf$/i, '');
      const filename = `${baseName}.pdf`;

      await triggerDownload(finalBuf, filename);
      capturedPdfBuf = null;
      log(`Proceso completado: ${filename}`);
    } catch (e) {
      err('Error en descarga:', e);
      try {
        const raw = await getPdfBuffer(docId);
        if (raw) {
          const fallbackName = getDocumentNameFallback(docId).replace(/\.pdf$/i, '') + '_desofuscado.pdf';
          await triggerDownload(raw, fallbackName);
          log('Descargado PDF desofuscado como ultimo recurso.');
        }
      } catch (_) {}
    } finally {
      setLoading(false);
    }
  }

  function registerMenus() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    GM_registerMenuCommand(`Modo Pro en cliente: ${proMode ? 'SI' : 'NO'}`, () => {
      proMode = !proMode;
      setStored(CONFIG_KEY_PRO_MODE, proMode);
      log(`Modo Pro: ${proMode ? 'SI' : 'NO'} (recarga la pagina)`);
    });

    GM_registerMenuCommand(`Bloquear analiticas: ${noAnalytics ? 'SI' : 'NO'}`, () => {
      noAnalytics = !noAnalytics;
      setStored(CONFIG_KEY_NO_ANALYTICS, noAnalytics);
      log(`Bloquear analiticas: ${noAnalytics ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Quitar anuncios de interfaz: ${noUiAds ? 'SI' : 'NO'}`, () => {
      noUiAds = !noUiAds;
      setStored(CONFIG_KEY_NO_UI_ADS, noUiAds);
      log(`Quitar anuncios de interfaz: ${noUiAds ? 'SI' : 'NO'} (recarga la pagina)`);
    });

    GM_registerMenuCommand(`Limpiar distracciones CSS: ${cleanUi ? 'SI' : 'NO'}`, () => {
      cleanUi = !cleanUi;
      setStored(CONFIG_KEY_CLEAN_UI, cleanUi);
      applyCleanUi();
      log(`Limpiar distracciones CSS: ${cleanUi ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Ocultar avisos no-PRO y anuncios: ${hideProUi ? 'SI' : 'NO'}`, () => {
      hideProUi = !hideProUi;
      setStored(CONFIG_KEY_HIDE_PRO_UI, hideProUi);
      syncProUiStyle();
      if (hideProUi) {
        applyProUiCleanup();
      }
      log(`Ocultar avisos no-PRO y anuncios: ${hideProUi ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Copiar pagina 1 del visor: ${copyPage1FromViewer ? 'SI' : 'NO'}`, () => {
      copyPage1FromViewer = !copyPage1FromViewer;
      setStored(CONFIG_KEY_COPY_PAGE1, copyPage1FromViewer);
      log(`Copiar pagina 1 del visor: ${copyPage1FromViewer ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Usar menu compartir movil: ${useShareApi ? 'SI' : 'NO'}`, () => {
      useShareApi = !useShareApi;
      setStored(CONFIG_KEY_USE_SHARE, useShareApi);
      log(`Usar menu compartir movil: ${useShareApi ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand('Restablecer posicion del boton', () => {
      setStored(CONFIG_KEY_BTN_POS, null);
      const btn = document.getElementById('wuolah-dl-button');
      if (btn) {
        btn.style.left = '';
        btn.style.top = '';
        btn.style.right = '';
        btn.style.bottom = '';
      }
      log('Posicion del boton restablecida');
    });
  }

  function init() {
    log('Iniciando WuolahBetter v1.2.8');
    installNetworkHooks();
    applyCleanUi();
    syncProUiStyle();
    registerMenus();

    const mount = () => {
      ensureUI();
      applyCleanUi();
      syncProUiStyle();
      scheduleProUiCleanup();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    } else {
      mount();
    }
    window.addEventListener('load', () => scheduleProUiCleanup());

    const obs = new MutationObserver((mutations) => {
      if (document.body && !document.getElementById('wuolah-dl-button')) ensureUI();
      const id = getCurrentDocId();
      if (id) lastSeenDocId = id;

      if (hideProUi) {
        let relevant = false;
        for (const m of mutations) {
          let node = m.target;
          if (node && node.nodeType === 3) node = node.parentElement;
          if (node && node.closest && node.closest('.rpv-core__page-layer, .rpv-core__inner-container, .rpv-core__document, canvas')) {
            continue;
          }
          if ((m.addedNodes && m.addedNodes.length) || m.type === 'characterData' || m.type === 'attributes') {
            relevant = true;
            break;
          }
        }
        if (relevant) scheduleProUiCleanup();
      }
    });
    if (document.documentElement) {
      obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title'] });
    }
  }

  init();
})();