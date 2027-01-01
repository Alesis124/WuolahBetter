// ==UserScript==
// @name         WuolahBetter
// @namespace    https://github.com/Alesis124/WuolahBetter
// @version      1.3.4
// @description  Mejoras para Wuolah: sustituye el boton nativo de descarga (PC y movil), bloqueado hasta que cargue la vista previa, con limpieza/reparacion de PDF, pagina 1 del visor, maqueta de Super Wuolah sin desenfoque y marcada como tal, modo Pro en cliente y bloqueo de anuncios/analiticas.
// @author       Alesis124
// @license      GPL-3.0-only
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
 * Copyright (c) 2026-2027 Alesis124
 * https://github.com/Alesis124/WuolahBetter
 *
 * Autor y mantenimiento: Alesis124
 * Creditos: Pablo Ferreiro (WuolahExtra v1.4.2) - https://github.com/pablouser1/WuolahExtra
 * GulagCleaner (YM162, GPL-3.0) - https://github.com/YM162/gulag-cleaner-cli
 * SPDX-License-Identifier: GPL-3.0-only
 * Avisos de terceros: THIRD_PARTY_NOTICES.md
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
  const CONFIG_KEY_USE_SHARE = 'wuolah_better_use_share';
  const CONFIG_KEY_HIDE_PRO_UI = 'wuolah_better_hide_pro_ui';
  const CONFIG_KEY_VER_MAQUETA = 'wuolah_better_ver_maqueta';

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
    [data-wb-pro-hidden="1"],
    [data-wb-submenu-hidden="1"],
    [data-wb-arrow-hidden="1"] { display: none !important; }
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
    button[data-wuolah-better="1"].wb-loading,
    a[data-wuolah-better="1"].wb-loading,
    [role="button"][data-wuolah-better="1"].wb-loading {
      pointer-events: none !important;
      opacity: 0.88 !important;
      position: relative !important;
      cursor: wait !important;
    }
    button[data-wuolah-better="1"].wb-loading > *,
    a[data-wuolah-better="1"].wb-loading > *,
    [role="button"][data-wuolah-better="1"].wb-loading > * {
      visibility: hidden !important;
    }
    button[data-wuolah-better="1"].wb-loading::after,
    a[data-wuolah-better="1"].wb-loading::after,
    [role="button"][data-wuolah-better="1"].wb-loading::after {
      content: '' !important;
      position: absolute !important;
      top: 50% !important;
      left: 50% !important;
      width: 18px !important;
      height: 18px !important;
      margin: -9px 0 0 -9px !important;
      border: 2px solid rgba(255, 255, 255, 0.4) !important;
      border-top-color: #ffffff !important;
      border-radius: 50% !important;
      animation: wuolah-dl-spin 0.8s linear infinite !important;
      box-sizing: border-box !important;
      z-index: 2 !important;
    }
  `;

  const UPSELL_CLEAN_RE = /^(hazte pro(\+)?|hazte super(\+)?|comprar super wuolah|super wuolah|hazte pro plus|pro plus|pro\+|pasate a pro(\+)?|pasate a super(\+)?|actualiza a pro(\+)?|actualiza a super(\+)?|mejora a pro(\+)?|mejora a super(\+)?|desbloquea con pro(\+)?|desbloquea con super(\+)?|desbloquea el pro(\+)?|free)$/;
  const UPSELL_CONTAINS_RE = /\b(hazte pro(\+)?|hazte super(\+)?|comprar super wuolah|super wuolah|pasate a pro(\+)?|pasate a super(\+)?|actualiza a pro(\+)?|actualiza a super(\+)?|mejora a pro(\+)?|mejora a super(\+)?|pro plus)\b/;
  const PAYWALL_CLEAN_RE = /(acceso limitado a este documento|limitamos los archivos|pidele al creador|para asegurar la maxima velocidad|desbloquea este documento|solo para (usuarios )?(pro|super)|hazte pro para|hazte super para|documento disponible solo para pro|documento disponible solo para super|sube el documento en varias partes|una app que te guia para aprobar|sigue con tu tutor ia|comprar super wuolah|desde 16,00)/;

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
  let verMaqueta = boolConf(CONFIG_KEY_VER_MAQUETA, true);

  let capturedPdfBuf = null;
  let capturedDocId = null;
  let lastSeenDocId = null;
  let seenPdfUrls = [];
  let isProcessing = false;
  let isDownloading = false;
  let pendingAction = null;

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

  async function primerStreamOk(u8) {
    const texto = (a, b) => String.fromCharCode.apply(null, u8.subarray(a, b));
    const m = /<<([^<>]*\/FlateDecode[^<>]*)>>\s*stream\r?\n/.exec(texto(0, 1024));
    if (!m) return null;
    const ini = m.index + m[0].length;
    const len = /\/Length\s+(\d+)\b(?!\s+\d+\s+R)/.exec(m[1]);
    let fin = len ? ini + Number(len[1]) : -1;
    if (!len) {
      const marca = new TextEncoder().encode('endstream');
      for (let i = ini; i <= u8.length - marca.length; i++) {
        if (marca.every((c, j) => u8[i + j] === c)) { fin = i; break; }
      }
      if (u8[fin - 1] === 10) fin--;
      if (u8[fin - 1] === 13) fin--;
    }
    if (fin <= ini) return false;
    try {
      const ds = new Blob([u8.slice(ini, fin)]).stream().pipeThrough(new DecompressionStream('deflate'));
      await new Response(ds).arrayBuffer();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function decodePdfBuffer(buf) {
    if (!buf || buf.byteLength < 5) return null;
    const u8 = new Uint8Array(buf.slice(0));
    let cifrados = 0;
    const probarCon = (n) => {
      const meta = Math.min(n, u8.length);
      while (cifrados < meta) u8[cifrados++] ^= 27;
      while (cifrados > meta) u8[--cifrados] ^= 27;
      return isPdfBuffer(u8.buffer);
    };

    let mejor = null, puntos = -1;
    for (const n of [0, 128, 1024]) {
      if (!probarCon(n)) continue;
      const ok = await primerStreamOk(u8);
      if (ok === true) {
        log('PDF valido con XOR de', n, 'bytes');
        return u8.buffer;
      }
      if (ok === null) {
        const inicio = String.fromCharCode.apply(null, u8.subarray(0, 1024));
        const total = (inicio.match(/endobj|endstream|\/Type|\/Filter|\/Length|\/Parent/g) || []).length;
        if (total > puntos) { puntos = total; mejor = n; }
      }
    }

    for (let n = 1023; n >= 5; n--) {
      if (probarCon(n) && (await primerStreamOk(u8)) === true) {
        log('PDF valido con XOR de', n, 'bytes');
        return u8.buffer;
      }
    }

    if (mejor !== null) {
      probarCon(mejor);
      log('PDF descifrado con XOR de', mejor, 'bytes (sin stream de comprobacion)');
      return u8.buffer;
    }
    warn('No se pudo verificar el descifrado; se usa el metodo antiguo.');
    return decodePorCabecera(buf);
  }

  function decodePorCabecera(buf) {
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
    if (nombreDesdeLista) return nombreDesdeLista;
    const slug = location.pathname.match(/\/([^/]+)-pdf-\d+/i);
    if (slug) return decodeURIComponent(slug[1]).replace(/-/g, ' ') + '.pdf';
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

  async function registerCapturedPdf(buf, source, url) {
    if (!buf || buf.byteLength < 1024) return;
    const id = extractDocIdFromText(url) || extractDocIdFromText(location.pathname);
    const candidate = await decodePdfBuffer(buf);
    if (!candidate) return;
    if (!isCompletePdfBuffer(candidate)) {
      log(`Ignorado posible chunk parcial (${source}), bytes=${candidate.byteLength}`);
      return;
    }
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

  function getPrimaryPdfUrl(docId) {
    const urls = findCdnPdfUrls(docId);
    if (urls.length > 0) return urls[0];
    for (const u of seenPdfUrls) {
      if (!docId || extractDocIdFromText(u) === docId) return u;
    }
    return seenPdfUrls[0] || null;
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
      document.querySelectorAll('[data-wb-pro-hidden="1"], [data-wb-submenu-hidden="1"], [data-wb-arrow-hidden="1"]').forEach(el => {
        el.removeAttribute('data-wb-pro-hidden');
        el.removeAttribute('data-wb-submenu-hidden');
        el.removeAttribute('data-wb-arrow-hidden');
      });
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

  function getCleanLabel(el) {
    if (!el) return '';
    try {
      const clone = el.cloneNode(true);
      clone.querySelectorAll(
        'svg, .material-symbols-outlined, [class*="material-symbols"], [class*="iconContainer"], [class*="itemIcon"]'
      ).forEach(n => n.remove());
      let txt = (clone.textContent || '').trim();
      txt = txt.replace(
        /\b(arrow_right|arrow_left|arrow_drop_down|arrow_drop_up|chevron_right|chevron_left|keyboard_arrow_right|keyboard_arrow_left|download|share|more_vert|more_horiz|north_east|expand_more|expand_less)\b/gi,
        ''
      ).replace(/\s+/g, ' ').trim();
      if (txt) return normalizeUiText(txt);
    } catch (_) {}
    return normalizeUiText((el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'))) || el.textContent || '');
  }

  function isExcludedFromProUi(el) {
    if (!el || !el.closest) return false;
    return !!el.closest('#wuolah-dl-progress, #wuolah-dl-style, .rpv-core__page-layer, .rpv-core__inner-container, canvas, [class*="PlaceholderDocumentPage"], [class*="PreviewViewer"], [class*="PreviewPages"], [class*="SubjectSuperWuolahPreviewModal"], [data-wb-ui]');
  }

  function elementContainsDownloadButton(el) {
    if (!el || !el.querySelector) return false;
    if (el.querySelector('button[data-wuolah-better="1"], [data-wb-ui]')) return true;
    const btns = el.querySelectorAll('button, a, [role="button"]');
    for (const b of btns) {
      if (isNativeWuolahDownloadButton(b)) return true;
    }
    return false;
  }

  function markProHidden(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    if (elementContainsDownloadButton(el)) return;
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
      if (elementContainsDownloadButton(p)) break;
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

    try {
      // Ocultar submenu "Sin publi / Con publi" si por lo que sea llegara a renderizarse
      document.querySelectorAll('[class*="MaterialBaseUIMenu_popup"], [role="menu"]').forEach(menu => {
        if (menu.getAttribute('data-wb-submenu-hidden') === '1') return;
        const items = menu.querySelectorAll('[role="menuitem"]');
        if (!items.length) return;
        const txt = normalizeUiText(menu.textContent);
        if (txt.includes('sin publi') || txt.includes('con publi')) {
          menu.setAttribute('data-wb-submenu-hidden', '1');
        }
      });

      // Ocultar SOLO la flechita arrow_right de los items del menu, sin tocar iconos ni texto
      document.querySelectorAll('[role="menuitem"] span.material-symbols-outlined').forEach(sp => {
        const t = (sp.textContent || '').trim();
        if (t === 'arrow_right' || t === 'chevron_right' || t === 'keyboard_arrow_right' || t === 'arrow_drop_down') {
          sp.setAttribute('data-wb-arrow-hidden', '1');
        }
      });
    } catch (_) {}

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

    try {
      const candidates = document.querySelectorAll('button, a, [role="button"], span, p, h1, h2, h3, h4, h5, h6, b, strong, small, label, li, div');
      candidates.forEach(el => {
        if (isExcludedFromProUi(el)) return;
        if (el.getAttribute('data-wb-pro-hidden') === '1') return;
        if (isNativeWuolahDownloadButton(el)) return;

        const isInteractive = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button';
        if (!isInteractive && el.children && el.children.length > 0) {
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
    }, 100);
  }

  // =========================================================================
  // DETECCION DE VISTA PREVIA LISTA Y BOTON NATIVO DE DESCARGA
  // =========================================================================
  function isDocumentViewerPresent() {
    if (!document.body) return false;
    return !!document.querySelector(
      '.rpv-core__document, .rpv-core__inner-container, .rpv-core__page-layer, ' +
      '[class*="DocumentPreview"], [class*="documentPreview"], [data-testid*="document-preview"]'
    );
  }

  function isPreviewReady() {
    if (!document.body) return false;
    const canvases = document.querySelectorAll(
      '.rpv-core__page-layer canvas, [data-testid^="core__page-layer"] canvas, ' +
      '.rpv-core__document canvas, [class*="DocumentPreview"] canvas'
    );
    for (const c of canvases) {
      if (c && c.width > 50 && c.height > 50) return true;
    }
    const layers = document.querySelectorAll('.rpv-core__page-layer, [data-testid^="core__page-layer"]');
    for (const l of layers) {
      if (l.querySelector('canvas, .rpv-core__text-layer, .rpv-core__annotation-layer')) return true;
    }
    return false;
  }

  // =========================================================================
  // DESCARGA DESDE LAS LISTAS (feed, comunidades)
  // =========================================================================
  const CLAVE_PENDIENTE = 'wuolah_better_pendiente';
  let nombreDesdeLista = null;

  function enPaginaDeDocumento() {
    return /-pdf-\d+/i.test(location.pathname);
  }

  function aviso(texto) {
    log(texto);
    let caja = document.getElementById('wb-aviso');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'wb-aviso';
      caja.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:320px;' +
        'padding:10px 14px;border-radius:8px;background:#1e88e5;color:#fff;font:14px sans-serif;pointer-events:none';
      (document.body || document.documentElement).appendChild(caja);
    }
    caja.textContent = 'WuolahBetter: ' + texto;
    clearTimeout(caja.wbTimer);
    caja.wbTimer = setTimeout(() => caja.remove(), 6000);
  }

  function esBotonDeLista(btn) {
    if (btn.getAttribute('data-testid') === 'timeline-download-button') return true;
    if (btn.closest && btn.closest('[role="menu"], [class*="MaterialBaseUIMenu"]')) return false;
    return !enPaginaDeDocumento() &&
      !document.querySelector('.rpv-core__page-layer') &&
      normalizeUiText(btn.textContent) === 'descargar';
  }

  function buscarTarjeta(btn) {
    for (let el = btn.parentElement; el && el !== document.body; el = el.parentElement) {
      const descargas = Array.from(el.querySelectorAll('button, a, [role="button"]'))
        .filter(b => normalizeUiText(b.textContent) === 'descargar');
      if (descargas.length > 1) return null;
      if (el.querySelector('a[href*="-pdf-"]')) return el;
    }
    for (let el = btn.parentElement; el && el !== document.body; el = el.parentElement) {
      if (/\.pdf/i.test(el.textContent)) return el;
    }
    return null;
  }

  function abrirYDescargar(btn, tarjeta) {
    const titulo = Array.from(tarjeta.querySelectorAll('*'))
      .find(el => !el.children.length && /\.pdf\s*$/i.test(el.textContent));
    const nombre = titulo
      ? titulo.textContent.trim().replace(/^.*:\s*/, '').replace(/^Apuntes\s*-\s*/i, '').replace(/[\\/:*?"<>|]/g, '')
      : null;
    sessionStorage.setItem(CLAVE_PENDIENTE, JSON.stringify({ t: Date.now(), nombre }));
    aviso('abriendo el documento...');

    const enlace = tarjeta.querySelector('a[href*="-pdf-"]') || tarjeta.closest('a[href*="-pdf-"]');
    if (enlace) {
      location.assign(enlace.href);
      return;
    }

    const antes = location.pathname;
    (titulo || tarjeta).click();
    setTimeout(() => {
      if (location.pathname !== antes) return;
      sessionStorage.removeItem(CLAVE_PENDIENTE);
      aviso('no pude abrir el documento; uso la descarga de Wuolah.');
      btn.setAttribute('data-wb-nativo', '1');
      btn.click();
      btn.removeAttribute('data-wb-nativo');
    }, 4000);
  }

  function descargarSiVengoDeLista() {
    if (!enPaginaDeDocumento()) return;
    const p = JSON.parse(sessionStorage.getItem(CLAVE_PENDIENTE) || 'null');
    if (!p || Date.now() - p.t > 60000) return;
    sessionStorage.removeItem(CLAVE_PENDIENTE);
    nombreDesdeLista = p.nombre;
    const inicio = Date.now();
    const timer = setInterval(() => {
      if (document.body) aviso('esperando la vista previa...');
      const espera = Date.now() - inicio;
      if (espera > 30000) {
        clearInterval(timer);
        aviso('la vista previa no cargo; pulsa Descargar a mano.');
        return;
      }
      const hayPdf = capturedPdfBuf || seenPdfUrls.length || espera > 8000;
      if (isProcessing || !isPreviewReady() || !hayPdf) return;
      clearInterval(timer);
      aviso('preparando el PDF...');
      handleDownloadClick(null);
    }, 500);
  }

  function isNativeWuolahDownloadButton(btn) {
    if (!btn || !(btn instanceof Element)) return false;
    if (btn.closest && btn.closest('#wuolah-dl-progress, #wuolah-dl-style, [data-wb-ui]')) return false;
    if (btn.closest && btn.closest('[role="menu"], [role="dialog"], [class*="MaterialBaseUIMenu"], [class*="ArtifactMenuDrawer"], [class*="ModalPopup"]')) return false;
    if (esBotonDeLista(btn)) return false;

    const rawTxt = (btn.textContent || btn.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    const cleanTxt = normalizeUiText(rawTxt);
    if (!cleanTxt) return false;
    if (!/^(descargar|download)(\s+pdf)?$/.test(cleanTxt) && !(cleanTxt.includes('descargar') && cleanTxt.length <= 25)) {
      return false;
    }
    const href = (btn.getAttribute('href') || '').toLowerCase();
    if (href.includes('play.google') || href.includes('apps.apple') || cleanTxt.includes('app')) return false;
    if (btn.closest && btn.closest('footer')) return false;

    const cls = ((btn.className && typeof btn.className === 'string') ? btn.className : '') + ' ' +
      (btn.parentElement && typeof btn.parentElement.className === 'string' ? btn.parentElement.className : '');
    const ancestorHint = !!(btn.closest && btn.closest(
      '[class*="documentDownload"], [class*="DocumentDownload"], ' +
      '[class*="documentPreviewButtons"], [class*="DocumentPreviewButtons"], ' +
      '[class*="floatingButtons"], [class*="FloatingButtons"], ' +
      '[class*="DocumentPreviewDetails"], [class*="NewDocumentPreview"]'
    ));
    const materialHint = /MaterialButton|Button_|btn/i.test(cls);

    if (ancestorHint) return true;
    if (isDocumentViewerPresent() && (materialHint || btn.tagName === 'BUTTON')) return true;
    return false;
  }

  function findNativeDownloadButtons() {
    if (!document.body) return [];
    const res = [];
    const buttons = document.querySelectorAll('button, a, [role="button"]');
    buttons.forEach(btn => {
      if (isNativeWuolahDownloadButton(btn)) res.push(btn);
    });
    return res;
  }

  function setBtnBusy(btn, busy, waiting) {
    if (!btn || !(btn instanceof Element)) return;
    if (busy) {
      btn.classList.add('wb-loading');
      btn.setAttribute('aria-busy', 'true');
      if (waiting) btn.setAttribute('data-wb-waiting', '1');
      else btn.removeAttribute('data-wb-waiting');
      if (btn.tagName === 'BUTTON') btn.disabled = true;
      else btn.setAttribute('aria-disabled', 'true');
    } else {
      btn.classList.remove('wb-loading');
      btn.removeAttribute('aria-busy');
      btn.removeAttribute('data-wb-waiting');
      if (btn.tagName === 'BUTTON') btn.disabled = false;
      else btn.removeAttribute('aria-disabled');
    }
  }

  let previewPollTimer = null;

  function clearPreviewPolling() {
    if (previewPollTimer) {
      clearInterval(previewPollTimer);
      previewPollTimer = null;
    }
  }

  function ensurePreviewPolling() {
    if (previewPollTimer) return;
    previewPollTimer = setInterval(() => {
      const nativeBtns = findNativeDownloadButtons();
      if (!nativeBtns.length && !pendingAction) {
        clearPreviewPolling();
        return;
      }
      if (isProcessing) return;
      if (isPreviewReady()) {
        clearPreviewPolling();
        syncNativeButtonsState();
        if (pendingAction) {
          const act = pendingAction;
          pendingAction = null;
          if (act.type === 'download') handleDownloadClick(act.btn);
          else if (act.type === 'share') handleShareClick(act.btn);
        }
      } else {
        nativeBtns.forEach(btn => setBtnBusy(btn, true, true));
      }
    }, 300);
  }

  function syncNativeButtonsState() {
    const oldFab = document.getElementById('wuolah-dl-button');
    if (oldFab) oldFab.remove();

    const nativeBtns = findNativeDownloadButtons();
    nativeBtns.forEach(btn => {
      if (btn.getAttribute('data-wuolah-better') !== '1') {
        btn.setAttribute('data-wuolah-better', '1');
      }
      const desiredTitle = 'Descargar PDF (WuolahBetter)';
      if (btn.getAttribute('title') !== desiredTitle) {
        btn.setAttribute('title', desiredTitle);
      }
      if (isProcessing) {
        setBtnBusy(btn, true, false);
      } else if (!isPreviewReady()) {
        setBtnBusy(btn, true, true);
      } else {
        setBtnBusy(btn, false, false);
      }
    });

    if (!isProcessing && !isPreviewReady() && (nativeBtns.length > 0 || pendingAction)) {
      ensurePreviewPolling();
    } else {
      clearPreviewPolling();
    }
  }

  let nativeSyncTimer = null;
  function scheduleNativeStateSync() {
    if (nativeSyncTimer) return;
    nativeSyncTimer = setTimeout(() => {
      nativeSyncTimer = null;
      syncNativeButtonsState();
    }, 100);
  }

  // =========================================================================
  // MAQUETAS DE SUPER WUOLAH
  // =========================================================================
  const MAQUETA_CSS = `
    [class*="ContinueWithSuperWuolah_paywall"] { display: none !important; }
    [class*="PreviewViewer"], [class*="PreviewPages"], [class*="PlaceholderDocumentPage"] {
      filter: none !important;
      -webkit-filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    [class*="PlaceholderDocumentPage"][aria-hidden="true"],
    [class*="PlaceholderDocumentPage"] [aria-hidden="true"] {
      visibility: visible !important;
      opacity: 1 !important;
      display: flex !important;
    }
  `;

  function syncMaquetaStyle() {
    let estilo = document.getElementById('wb-maqueta-style');
    if (verMaqueta && !estilo) {
      estilo = document.createElement('style');
      estilo.id = 'wb-maqueta-style';
      estilo.textContent = MAQUETA_CSS;
      (document.head || document.documentElement).appendChild(estilo);
    } else if (!verMaqueta && estilo) {
      estilo.remove();
    }
  }

  function irAApuntesReales(contexto, boton) {
    let asignatura = location.pathname.startsWith('/apuntes/') ? location.pathname.replace(/\/$/, '') : null;
    if (!asignatura) {
      const enlace = Array.from(contexto.querySelectorAll('a[href*="/apuntes/"]'))
        .find(a => !/-pdf-\d+/i.test(a.getAttribute('href')));
      if (enlace) asignatura = new URL(enlace.href, location.href).pathname.replace(/\/$/, '');
    }
    const real = asignatura && Array.from(document.querySelectorAll('a[href*="-pdf-"]'))
      .find(a => new URL(a.href, location.href).pathname.startsWith(asignatura + '/'));
    if (real) location.assign(real.href);
    else if (asignatura && asignatura !== location.pathname) location.assign(asignatura);
    else boton.textContent = 'No veo apuntes de esta asignatura';
  }

  function crearBloqueMaqueta(contexto, enLateral) {
    const bloque = document.createElement('div');
    bloque.setAttribute('data-wb-ui', '1');
    bloque.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0;width:100%';

    const nota = document.createElement('span');
    nota.textContent = 'Maqueta de PDF: el texto es de relleno, no son apuntes reales.';
    nota.style.cssText = 'color:#d97706;font-size:13px;font-weight:600';

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = 'Ver apuntes reales';
    boton.style.cssText = 'border:0;border-radius:999px;background:#1e88e5;color:#fff;font:600 14px inherit;' +
      'font-family:inherit;cursor:pointer;padding:' + (enLateral ? '10px 16px;width:100%' : '6px 14px');
    boton.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      irAApuntesReales(contexto, boton);
    });

    bloque.append(nota, boton);
    return bloque;
  }

  function insertarTras(ancla, contexto, enLateral) {
    if (ancla.parentElement.querySelector(':scope > [data-wb-ui]')) return;
    ancla.after(crearBloqueMaqueta(contexto, enLateral));
  }

  function sellarVistaPrevia(tarjeta) {
    const cuerpo = tarjeta.querySelector('[class*="TimelineArtifact_bodyMain"]') || tarjeta;
    const caja = Array.from(cuerpo.children)
      .find(h => !h.hasAttribute('data-wb-ui') && /\d+\s*p[aá]ginas?/i.test(h.textContent)) || cuerpo;
    const abrir = caja && caja.querySelector('[class*="ExtendedPinnedArtifact_buttonContainer"]');
    if (abrir) {
      if (getComputedStyle(abrir).position === 'static') abrir.style.position = 'relative';
      abrir.style.zIndex = '6';
    }
    if (!caja || caja.querySelector(':scope > [data-wb-sello]')) return;
    if (getComputedStyle(caja).position === 'static' || !getComputedStyle(caja).position) {
      caja.style.position = 'relative';
    }

    const sello = document.createElement('div');
    sello.setAttribute('data-wb-ui', '1');
    sello.setAttribute('data-wb-sello', '1');
    sello.style.cssText = 'position:absolute;inset:0;z-index:5;display:flex;align-items:flex-end;padding-bottom:28px;box-sizing:border-box;' +
      'justify-content:center;pointer-events:none;overflow:hidden;background:rgba(0,0,0,.18)';

    const marco = document.createElement('div');
    marco.style.cssText = 'transform:rotate(-6deg);text-align:center;padding:10px 24px;max-width:85%;' +
      'border:3px solid #f5a623;border-radius:12px;background:rgba(17,17,17,.88);' +
      'box-shadow:0 10px 30px rgba(0,0,0,.45);color:#f5a623;font-family:inherit';

    const titulo = document.createElement('div');
    titulo.textContent = 'MAQUETA';
    titulo.style.cssText = 'font-size:clamp(22px,3vw,38px);font-weight:800;letter-spacing:.18em;line-height:1.1';
    const detalle = document.createElement('div');
    detalle.textContent = 'Texto de relleno \u00b7 No son apuntes reales';
    detalle.style.cssText = 'margin-top:4px;font-size:14px;font-weight:600;color:#fff';

    marco.append(titulo, detalle);
    sello.appendChild(marco);
    caja.appendChild(sello);
  }

  function marcarMaquetas() {
    if (!document.body) return;

    document.querySelectorAll('[data-testid="super-wuolah-pinned-artifact"]').forEach(tarjeta => {
      const estado = tarjeta.querySelector('[class*="TimelineArtifact_bodyDocumentStatus"]') ||
        tarjeta.querySelector('[class*="TimelineArtifact_bodyTitle"]');
      if (estado) insertarTras(estado, tarjeta, false);
      sellarVistaPrevia(tarjeta);
    });

    const MAQUETA = '[class*="PlaceholderDocumentPage"]';
    if (!document.querySelector(MAQUETA)) return;
    Array.from(document.querySelectorAll('button, a')).filter(b =>
      normalizeUiText(b.textContent) === 'comprar super wuolah' &&
      !b.closest(MAQUETA + ', [class*="ContinueWithSuperWuolah"], [class*="paywall"], [data-testid="super-wuolah-pinned-artifact"]'))
      .forEach(b => {
        const precio = b.nextElementSibling;
        const ancla = precio && normalizeUiText(precio.textContent).startsWith('desde') ? precio : b;
        insertarTras(ancla, document, true);
      });
  }

  let maquetaTimer = null;
  function scheduleMaquetas() {
    if (maquetaTimer) return;
    maquetaTimer = setTimeout(() => {
      maquetaTimer = null;
      marcarMaquetas();
    }, 300);
  }

  function scheduleDomSync() {
    scheduleMaquetas();
    scheduleNativeStateSync();
    if (hideProUi) scheduleProUiCleanup();
  }

  // =========================================================================
  // MENU DE TRES PUNTOS (Descargar / Compartir) Y BOTONES DE COMPARTIR
  // =========================================================================
  const MENU_CONTAINER_SEL = '[role="menu"], [class*="MaterialBaseUIMenu"], [class*="Menu_popup"]';

  function closeOpenMenus() {
    try {
      const openMenus = document.querySelectorAll('[role="menu"]');
      openMenus.forEach(m => {
        try {
          m.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Escape', code: 'Escape', key: 'Esc', keyCode: 27, which: 27, bubbles: true, cancelable: true
          }));
        } catch (_) {}
      });
    } catch (_) {}

    try {
      const target = document.activeElement || document.body || document.documentElement;
      const mk = () => new KeyboardEvent('keydown', {
        key: 'Escape', code: 'Escape', key: 'Esc', keyCode: 27, which: 27, bubbles: true, cancelable: true
      });
      target.dispatchEvent(mk());
      document.dispatchEvent(mk());
      window.dispatchEvent(mk());
    } catch (_) {}
  }

  function isMenuDownloadItem(el) {
    if (!el || el.closest('#wuolah-dl-progress, #wuolah-dl-style, [data-wb-ui]')) return false;
    if (!el.closest(MENU_CONTAINER_SEL)) return false;
    if (el.getAttribute && (el.getAttribute('role') === 'menu' || el.getAttribute('role') === 'presentation')) return false;

    const label = getCleanLabel(el);
    const rawTxt = normalizeUiText(el.textContent || '');
    const ariaLabel = normalizeUiText(el.getAttribute('aria-label') || '');
    const title = normalizeUiText(el.getAttribute('title') || '');
    const href = (el.getAttribute('href') || '').toLowerCase();

    // "Descargar app" lleva a la tienda: no es el PDF
    if (/play\.google|apps\.apple/.test(href) || /\b(app|aplicacion)\b/.test(`${label} ${rawTxt} ${ariaLabel} ${title}`)) return false;

    if (/^(sin publi|con publi)\b/.test(label)) return true;
    if (/^(sin publi|con publi)\b/.test(rawTxt)) return true;

    if (/^(descargar|download)\b/.test(label)) return true;
    if (/^(descargar|download)\b/.test(rawTxt)) return true;
    if (/^(descargar|download)\b/.test(ariaLabel)) return true;
    if (/^(descargar|download)\b/.test(title)) return true;

    return false;
  }

  function isMenuShareItem(el) {
    if (!el || el.closest('#wuolah-dl-progress, #wuolah-dl-style, [data-wb-ui]')) return false;
    if (!el.closest(MENU_CONTAINER_SEL)) return false;
    if (el.getAttribute && (el.getAttribute('role') === 'menu' || el.getAttribute('role') === 'presentation')) return false;
    if (el.getAttribute('data-testid') === 'share-document') return true;

    const label = getCleanLabel(el);
    const rawTxt = normalizeUiText(el.textContent || '');
    const ariaLabel = normalizeUiText(el.getAttribute('aria-label') || '');
    return /^(compartir|share)\b/.test(label) ||
           /^(compartir|share)\b/.test(rawTxt) ||
           /^(compartir|share)\b/.test(ariaLabel);
  }

  function isFloatingShareButton(el) {
    if (!el || el.closest('#wuolah-dl-progress, #wuolah-dl-style, [data-wb-ui]')) return false;
    if (el.closest(MENU_CONTAINER_SEL)) return false;
    if (el.closest('[class*="RecommendedDocuments"], [class*="TimelineArtifact"], [class*="SocialCommunity"], [class*="CommunityFeed"]')) return false;

    const testId = (el.getAttribute('data-testid') || '').toLowerCase();
    if (testId === 'share-document' || testId.includes('share')) return true;

    const cls = (typeof el.className === 'string' ? el.className : '');
    if (/share/i.test(cls)) return true;

    const href = (el.getAttribute('href') || '').toLowerCase();
    if (/wa\.me|whatsapp\.com|t\.me|telegram|twitter\.com\/intent|facebook\.com\/sharer|linkedin\.com\/share/i.test(href)) return true;

    const meta = normalizeUiText([
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.getAttribute('data-testid')
    ].join(' '));
    if (/\bshare\b/.test(meta) || meta.includes('compartir')) {
      const inPreview = !!el.closest('[class*="DocumentPreview"], [class*="FloatingButtons"], [class*="NavigationRail"], [class*="ArtifactMenu"], [class*="DocumentSummaryCard"], [class*="DocumentActions"], [class*="DocumentHeader"], header, nav');
      if (inPreview) return true;
    }

    const iconSpans = el.querySelectorAll('.material-symbols-outlined, [class*="material-symbols"]');
    let iconTxt = '';
    iconSpans.forEach(s => { iconTxt += ' ' + normalizeUiText(s.textContent); });
    iconTxt = iconTxt.trim();
    const normAll = normalizeUiText(el.textContent);
    const looksLikeShareIcon = /\b(share|ios share|ios_share|upload|file upload|forward|reply)\b/.test(iconTxt) ||
      /(^|\s)(share|ios share|upload)(\s|$)/.test(normAll) ||
      /^ios\s?share/.test(normAll);

    if (looksLikeShareIcon) {
      const inPreviewArea = !!el.closest(
        '[class*="DocumentPreview"], [class*="FloatingButtons"], [class*="NavigationRail"], ' +
        '[class*="ArtifactMenu"], [class*="DocumentSummaryCard"], [class*="DocumentActions"], [class*="DocumentHeader"]'
      );
      if (inPreviewArea) return true;
    }

    return false;
  }

  // =========================================================================
  // PREPARACION DE PDF (desofuscar, GulagCleaner, pagina 1)
  // =========================================================================
  async function preparePdfBuffer(docId) {
    log('Obteniendo PDF...');
    const decodedBuf = await getPdfBuffer(docId);
    if (!decodedBuf) {
      throw new Error('No se encontro el PDF. Espera a que el visor cargue el documento.');
    }

    let workingBuf = decodedBuf;
    try {
      const cleaned = await cleanWithGulag(decodedBuf);
      if (cleaned && (await limpiezaValida(decodedBuf, cleaned))) {
        workingBuf = cleaned;
        log('Usando PDF limpio de GulagCleaner.');
      } else if (cleaned) {
        warn('GulagCleaner perdio paginas; se descarga el PDF sin limpiar.');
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

    return {
      finalBuf,
      decodedBuf,
      pdfUrl: getPrimaryPdfUrl(docId)
    };
  }

  function buildShareText(pdfUrl) {
    if (pdfUrl) return pdfUrl;
    return location.href || '';
  }

  async function handleShareClick(triggerBtn) {
    if (isProcessing) {
      log('Ya hay una descarga/compartir en curso.');
      return;
    }
    if (!isPreviewReady()) {
      pendingAction = { type: 'share', btn: triggerBtn || null };
      if (triggerBtn && triggerBtn instanceof Element) setBtnBusy(triggerBtn, true, true);
      ensurePreviewPolling();
      aviso('esperando la vista previa para compartir...');
      log('Vista previa aun cargando; no se inicia el compartir.');
      return;
    }

    const docId = getCurrentDocId();
    if (!docId && !capturedPdfBuf && seenPdfUrls.length === 0) {
      err('No se pudo identificar el documento.');
      return;
    }

    setLoading(true, triggerBtn);
    try {
      aviso('preparando el PDF para compartir...');
      const { finalBuf, pdfUrl } = await preparePdfBuffer(docId);
      const baseName = getDocumentNameFallback(docId).replace(/\.pdf$/i, '');
      const filename = `${baseName}.pdf`;
      const shareText = buildShareText(pdfUrl);
      const blob = new Blob([finalBuf], { type: 'application/pdf' });

      let shared = false;

      if (typeof navigator.share === 'function') {
        try {
          const file = new File([blob], filename, { type: 'application/pdf' });
          const fileShareData = { files: [file], title: filename, text: shareText };
          if (!navigator.canShare || navigator.canShare(fileShareData)) {
            await navigator.share(fileShareData);
            shared = true;
            log('Compartido PDF procesado:', filename);
          }
        } catch (e) {
          if (e && e.name === 'AbortError') {
            log('Compartir cancelado por el usuario.');
            return;
          }
          warn('Web Share con archivo fallo:', e.message);
        }

        if (!shared) {
          try {
            await navigator.share({ title: filename, text: shareText });
            shared = true;
            log('Compartido enlace del PDF.');
          } catch (e) {
            if (e && e.name === 'AbortError') {
              log('Compartir cancelado por el usuario.');
              return;
            }
            warn('Web Share de enlace fallo:', e.message);
          }
        }
      }

      if (!shared) {
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareText);
            copied = true;
          }
        } catch (_) {}
        if (copied) aviso('enlace copiado; descargando PDF limpio...');
        await triggerDownload(finalBuf, filename);
        if (!copied) aviso('descargando PDF limpio...');
      }

      capturedPdfBuf = null;
      log(`Compartir completado: ${filename}`);
    } catch (e) {
      err('Error al compartir:', e);
      aviso('error al preparar para compartir: ' + e.message);
      try {
        const fallbackText = buildShareText(getPrimaryPdfUrl(docId));
        if (typeof navigator.share === 'function') {
          await navigator.share({ title: 'Documento Wuolah', text: fallbackText });
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(fallbackText);
          aviso('enlace copiado al portapapeles.');
        }
      } catch (_) {}
    } finally {
      setLoading(false, triggerBtn);
    }
  }

  function installNativeDownloadInterceptor() {
    if (window.__wuolahBetterNativeClickBound) return;
    window.__wuolahBetterNativeClickBound = true;

    let lastMenuActionTime = 0;

    const MENU_EVENTS = [
      'pointerenter', 'mouseenter', 'pointerover', 'mouseover',
      'pointermove', 'mousemove',
      'pointerdown', 'mousedown', 'pointerup', 'mouseup',
      'click'
    ];

    const handleMenuCapture = (ev) => {
      try {
        let target = ev.target;
        if (target && target.nodeType === 3) target = target.parentElement;
        if (!target || !target.closest) return;

        const menuItem = target.closest('[role="menuitem"], button, a, [role="button"]');
        if (!menuItem) return;

        if (isMenuDownloadItem(menuItem)) {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();

          if (ev.type === 'pointerdown' || ev.type === 'mousedown' || ev.type === 'click') {
            const now = Date.now();
            if (now - lastMenuActionTime < 600) return;
            lastMenuActionTime = now;

            closeOpenMenus();
            setTimeout(closeOpenMenus, 50);

            if (isProcessing) {
              log('Descarga ya en curso; clic de menu ignorado.');
              return;
            }
            log('Interceptado Descargar del menu de tres puntos (descarga directa, sin submenu)');
            handleDownloadClick(menuItem);
          }
          return;
        }

        if (isMenuShareItem(menuItem)) {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();

          if (ev.type === 'pointerdown' || ev.type === 'mousedown' || ev.type === 'click') {
            const now = Date.now();
            if (now - lastMenuActionTime < 600) return;
            lastMenuActionTime = now;

            closeOpenMenus();
            setTimeout(closeOpenMenus, 50);

            log('Interceptado Compartir del menu de tres puntos');
            handleShareClick(menuItem);
          }
          return;
        }
      } catch (_) {}
    };

    MENU_EVENTS.forEach(evType => {
      window.addEventListener(evType, handleMenuCapture, true);
    });

    document.addEventListener('click', (ev) => {
      try {
        let target = ev.target;
        if (target && target.nodeType === 3) target = target.parentElement;
        if (!target || !target.closest) return;

        const btn = target.closest('button, a, [role="button"], [role="menuitem"]');
        if (!btn) return;

        if (isFloatingShareButton(btn)) {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();
          log('Interceptado boton flotante de compartir');
          handleShareClick(btn);
          return;
        }

        if (esBotonDeLista(btn) && btn.getAttribute('data-wb-nativo') !== '1') {
          const tarjeta = buscarTarjeta(btn);
          if (!tarjeta) return;
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();
          abrirYDescargar(btn, tarjeta);
          return;
        }

        if (!isNativeWuolahDownloadButton(btn)) return;

        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();

        if (isProcessing) {
          log('Descarga ya en curso; clic ignorado.');
          return;
        }
        if (!isPreviewReady()) {
          setBtnBusy(btn, true, true);
          pendingAction = { type: 'download', btn: btn || null };
          ensurePreviewPolling();
          log('Vista previa aun cargando; descarga bloqueada hasta que el visor este listo.');
          return;
        }
        log('Interceptado boton nativo Descargar de Wuolah');
        handleDownloadClick(btn);
      } catch (_) {}
    }, true);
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

              if (hideProUi || path.startsWith('/v2/')) {
                scheduleDomSync();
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
              if (hideProUi) scheduleDomSync();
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
        const decoded = await decodePdfBuffer(raw);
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

  async function limpiezaValida(original, limpio) {
    const contar = async (buf) => {
      try { return (await loadPdfDocSanitized(buf.slice(0))).getPageCount(); } catch (_) { return 0; }
    };
    const antes = await contar(original);
    const despues = await contar(limpio);
    log(`Paginas antes de limpiar: ${antes}, despues: ${despues}`);
    return despues > 0 && despues >= antes / 3;
  }

  function paginaConContenido(pdfDoc, pdfLib) {
    const { PDFName, PDFDict, PDFArray } = pdfLib;
    try {
      const nodo = pdfDoc.getPage(0).node;
      const contents = nodo.Contents();
      const streams = contents instanceof PDFArray
        ? contents.asArray().map(r => pdfDoc.context.lookup(r))
        : [contents];
      const bytes = streams.reduce((n, st) => n + (st && st.contents ? st.contents.length : 0), 0);
      const recursos = nodo.Resources();
      const tiene = (tipo) => {
        const d = recursos && recursos.lookup(PDFName.of(tipo));
        return d instanceof PDFDict && d.keys().length > 0;
      };
      return bytes > 20 && (tiene('Font') || tiene('XObject'));
    } catch (_) {
      return false;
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

    const perdida = pdfDoc.wbSinPagina1 || faltaPagina1(pdfDoc, pdfLib);
    const hayQueCopiar = perdida || !paginaConContenido(pdfDoc, pdfLib);
    if (!hayQueCopiar) log('La pagina 1 original esta bien: se conserva sin capturar.');

    if (copyPage1FromViewer && pageCount >= 1 && hayQueCopiar) {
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

  function setLoading(loading, triggerBtn) {
    isProcessing = loading;
    const bar = document.getElementById('wuolah-dl-progress');
    if (bar) {
      bar.style.display = loading ? 'block' : 'none';
    }

    if (loading) {
      const btns = new Set(findNativeDownloadButtons());
      if (triggerBtn && triggerBtn instanceof Element) btns.add(triggerBtn);
      btns.forEach(btn => setBtnBusy(btn, true, false));
      clearPreviewPolling();
    } else {
      syncNativeButtonsState();
    }
  }

  function ensureProgressBar() {
    if (document.getElementById('wuolah-dl-progress')) return;
    const style = document.createElement('style');
    style.id = 'wuolah-dl-style';
    style.textContent = `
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
    `;
    (document.head || document.documentElement).appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'wuolah-dl-progress';
    document.body.appendChild(bar);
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

  async function handleDownloadClick(triggerBtn) {
    if (isProcessing) {
      log('Ya hay una descarga en curso.');
      return;
    }
    if (!isPreviewReady()) {
      pendingAction = { type: 'download', btn: triggerBtn || null };
      if (triggerBtn && triggerBtn instanceof Element) setBtnBusy(triggerBtn, true, true);
      ensurePreviewPolling();
      aviso('esperando la vista previa...');
      log('Vista previa aun cargando; no se inicia la descarga.');
      return;
    }
    const docId = getCurrentDocId();
    if (!docId && !capturedPdfBuf && seenPdfUrls.length === 0) {
      err('No se pudo identificar el documento.');
      return;
    }

    setLoading(true, triggerBtn);
    try {
      const { finalBuf } = await preparePdfBuffer(docId);
      const baseName = getDocumentNameFallback(docId).replace(/\.pdf$/i, '');
      const filename = `${baseName}.pdf`;

      await triggerDownload(finalBuf, filename);
      if (nombreDesdeLista) aviso('descarga lanzada: ' + filename);
      capturedPdfBuf = null;
      log(`Proceso completado: ${filename}`);
    } catch (e) {
      err('Error en descarga:', e);
      aviso('error al descargar: ' + e.message);
      try {
        const raw = await getPdfBuffer(docId);
        if (raw) {
          const fallbackName = getDocumentNameFallback(docId).replace(/\.pdf$/i, '') + '_desofuscado.pdf';
          await triggerDownload(raw, fallbackName);
          log('Descargado PDF desofuscado como ultimo recurso.');
        }
      } catch (_) {}
    } finally {
      setLoading(false, triggerBtn);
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

    GM_registerMenuCommand(`Ver maqueta de Super sin desenfoque: ${verMaqueta ? 'SI' : 'NO'}`, () => {
      verMaqueta = !verMaqueta;
      setStored(CONFIG_KEY_VER_MAQUETA, verMaqueta);
      syncMaquetaStyle();
    });

    GM_registerMenuCommand(`Copiar pagina 1 del visor: ${copyPage1FromViewer ? 'SI' : 'NO'}`, () => {
      copyPage1FromViewer = !copyPage1FromViewer;
      setStored(CONFIG_KEY_COPY_PAGE1, copyPage1FromViewer);
      log(`Copiar pagina 1 del visor: ${copyPage1FromViewer ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Usar menu compartir movil al descargar: ${useShareApi ? 'SI' : 'NO'}`, () => {
      useShareApi = !useShareApi;
      setStored(CONFIG_KEY_USE_SHARE, useShareApi);
      log(`Usar menu compartir movil al descargar: ${useShareApi ? 'SI' : 'NO'}`);
    });
  }

  function recargarAlCambiarDeDocumento() {
    const inicial = extractDocIdFromText(location.pathname);
    setInterval(() => {
      const actual = extractDocIdFromText(location.pathname);
      if (actual && actual !== inicial) location.reload();
    }, 300);
  }

  function init() {
    recargarAlCambiarDeDocumento();
    descargarSiVengoDeLista();
    log('Iniciando WuolahBetter v1.3.3');
    installNetworkHooks();
    installNativeDownloadInterceptor();
    applyCleanUi();
    syncProUiStyle();
    syncMaquetaStyle();
    registerMenus();

    const mount = () => {
      ensureProgressBar();
      applyCleanUi();
      syncProUiStyle();
      scheduleDomSync();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    } else {
      mount();
    }
    window.addEventListener('load', () => scheduleDomSync());

    const obs = new MutationObserver((mutations) => {
      const id = getCurrentDocId();
      if (id) lastSeenDocId = id;

      let needsNativeSync = false;
      let needsProCleanup = false;
      for (const m of mutations) {
        let node = m.target;
        if (node && node.nodeType === 3) node = node.parentElement;
        const inViewer = !!(node && node.closest && node.closest('.rpv-core__page-layer, .rpv-core__inner-container, .rpv-core__document, canvas'));
        if (inViewer) {
          needsNativeSync = true;
          continue;
        }
        if ((m.addedNodes && m.addedNodes.length) || m.type === 'characterData' || m.type === 'attributes') {
          needsNativeSync = true;
          needsProCleanup = true;
        }
      }
      if (needsNativeSync) scheduleNativeStateSync();
      if (needsProCleanup && hideProUi) scheduleProUiCleanup();
      if (needsProCleanup) scheduleMaquetas();
    });
    if (document.documentElement) {
      obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title'] });
    }
  }

  init();
})();