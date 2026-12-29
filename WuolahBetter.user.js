// ==UserScript==
// @name         WuolahBetter
// @namespace    https://github.com/Alesis124/WuolahBetter
// @version      1.1.7
// @description  Mejoras para Wuolah: pipeline hibrido de limpieza de PDF (gulag + naive + qpdf + pdflib), sustitucion garantizada de pagina 1 desde el visor, modo Pro y soporte movil/tablet.
// @author       Alesis124
// @license      MIT
// @homepageURL  https://github.com/Alesis124/WuolahBetter
// @supportURL   https://github.com/Alesis124/WuolahBetter/issues
// @updateURL    https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @downloadURL  https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @match        https://wuolah.com/*
// @match        https://www.wuolah.com/*
// @require      https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js
// @require      https://cdn.jsdelivr.net/npm/pako@2.1.0/dist/pako.min.js
// @resource     qpdf-wasm   https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm
// @resource     qpdf-js     https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.js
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
  const CONFIG_KEY_CLEAN_METHOD = 'wuolah_better_clean_method';

  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isMobileOrTablet = isTouchDevice || isMobileUA || Math.min(window.innerWidth, window.innerHeight) < 768;

  const QPDF_JS_CDN = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.js';
  const QPDF_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm';
  const GULAG_WASM_CDN = 'https://cdn.jsdelivr.net/npm/gulagcleaner_wasm@0.12.2/gulagcleaner_wasm_bg.wasm';

  const CLEAN_UI_CSS = `
    #social-community { display: none; }
    #community_layout main div.css-4p83pq,
    #community_layout main hr,
    #community_layout main div.chakra-stack.css-n21gh5,
    #community_layout main div.css-8nthb6 { display: none; }
    #subject_layout div.chakra-stack.css-vhl2wk,
    #subject_layout div.css-l0afcj { display: none; }
  `;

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
  let cleanMethod = getStored(CONFIG_KEY_CLEAN_METHOD, 'hybrid');
  if (!['hybrid', 'gulag', 'naive', 'params', 'none'].includes(cleanMethod)) {
    cleanMethod = 'hybrid';
  }

  let capturedPdfBuf = null;
  let lastSeenDocId = null;
  let seenPdfUrls = [];
  let isProcessing = false;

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

  function xor27HeaderOnly(buf) {
    const u8 = new Uint8Array(buf);
    const limit = Math.min(1024, u8.length);
    for (let i = 0; i < limit; i++) u8[i] ^= 27;
    return u8.buffer;
  }

  function decodePdfBuffer(buf) {
    if (isPdfBuffer(buf)) return buf;
    const dec = xor27HeaderOnly(buf);
    if (isPdfBuffer(dec)) return dec;
    return null;
  }

  function decompressFlateStreams(u8) {
    try {
      if (typeof pako === 'undefined') return u8.buffer;
      const text = new TextDecoder('latin1').decode(u8);
      const marker = 'stream\r\n';
      const altMarker = 'stream\n';
      const endMarker = 'endstream';
      const outParts = [];
      let pos = 0;

      while (pos < text.length) {
        let streamStart = text.indexOf(marker, pos);
        let markerLen = marker.length;
        if (streamStart === -1) {
          streamStart = text.indexOf(altMarker, pos);
          markerLen = altMarker.length;
        }
        if (streamStart === -1) break;

        const dataStart = streamStart + markerLen;
        const streamEnd = text.indexOf(endMarker, dataStart);
        if (streamEnd === -1) break;

        outParts.push(u8.slice(pos, dataStart));
        const compressed = u8.slice(dataStart, streamEnd);
        try {
          const decompressed = pako.inflate(compressed);
          outParts.push(decompressed);
        } catch (_) {
          outParts.push(compressed);
        }
        pos = streamEnd;
      }
      outParts.push(u8.slice(pos));

      const total = outParts.reduce((acc, p) => acc + p.length, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const p of outParts) {
        merged.set(p, offset);
        offset += p.length;
      }
      return merged.buffer;
    } catch (_) {
      return u8.buffer;
    }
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
    return Array.from(urls);
  }

  function getPathname(urlStr) {
    try { return new URL(urlStr, location.origin).pathname; } catch (_) { return urlStr || ''; }
  }

  function patchJsonResponse(res, transform) {
    try { res.json = () => res.clone().json().then(transform); } catch (_) {}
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
              if (proMode && /^\/v2\/me$/.test(path)) {
                patchJsonResponse(res, (d) => ({ ...d, isPro: true, isProPlus: true }));
              }
              if (noUiAds && /^\/v2\/a-d-s$/.test(path)) {
                patchJsonResponse(res, () => ({ items: [] }));
              }
              const ct = (res.headers.get('content-type') || '').toLowerCase();
              if (ct.includes('pdf') || /\.pdf(\?|$)/i.test(res.url || url)) {
                res.clone().arrayBuffer().then(buf => {
                  const dec = decodePdfBuffer(buf);
                  if (dec) capturedPdfBuf = dec;
                }).catch(() => {});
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
              const u = this.__wbUrl || '';
              const ct = (this.getResponseHeader('content-type') || '').toLowerCase();
              if (ct.includes('pdf') || /\.pdf(\?|$)/i.test(u)) {
                if (this.response instanceof ArrayBuffer) {
                  const dec = decodePdfBuffer(this.response);
                  if (dec) capturedPdfBuf = dec;
                } else if (this.response instanceof Blob) {
                  this.response.arrayBuffer().then(b => {
                    const dec = decodePdfBuffer(b);
                    if (dec) capturedPdfBuf = dec;
                  }).catch(() => {});
                }
              }
            } catch (_) {}
          });
          return origSend.apply(this, arguments);
        };
        XHR.prototype.__wuolahBetterHooked = true;
        log('Hook XHR instalado');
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
    if (name === 'qpdf-wasm') return QPDF_WASM_CDN;
    if (name === 'qpdf-js') return QPDF_JS_CDN;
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
    if (capturedPdfBuf) return capturedPdfBuf.slice(0);
    for (const url of findCdnPdfUrls(docId)) {
      try {
        log('Descargando desde CDN:', url);
        const raw = await gmRequest({ url, responseType: 'arraybuffer' });
        const decoded = decodePdfBuffer(raw);
        if (decoded) return decoded;
      } catch (e) {
        log('Fallo en', url, e.message);
      }
    }
    return null;
  }

  async function waitForViewerPageCanvas(pageIndex = 0, timeoutMs = null) {
    const waitMs = timeoutMs || (isMobileOrTablet ? 6500 : 5000);
    const start = Date.now();
    try {
      const scroller = document.querySelector('.rpv-core__inner-pages');
      if (scroller && scroller.scrollTop > 0) scroller.scrollTo(0, 0);
    } catch (_) {}
    while (Date.now() - start < waitMs) {
      const layer =
        document.querySelector(`.rpv-core__page-layer[data-virtual-index="${pageIndex}"]`) ||
        document.querySelector(`[data-testid="core__page-layer-${pageIndex}"]`) ||
        document.querySelector('.rpv-core__page-layer');
      if (layer) {
        const canvases = Array.from(layer.querySelectorAll('canvas'));
        if (canvases.length > 0) {
          canvases.sort((a, b) => (b.width * b.height) - (a.width * a.height));
          const canvas = canvases[0];
          if (canvas && canvas.width > 0 && canvas.height > 0) return canvas;
        }
      }
      await new Promise(r => setTimeout(r, 200));
    }
    return null;
  }

  function getCanvasForExport(canvas) {
    const maxDim = isMobileOrTablet ? 1200 : 2200;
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
    if (gulagModulePromise) return gulagModulePromise;
    gulagModulePromise = (async () => {
      try {
        const url = await getResourceUrlSafe('gulag-wasm');
        const buf = await gmRequest({ url, responseType: 'arraybuffer' });
        gulag_initSync(buf);
        log('GulagCleaner WASM inicializado');
        return true;
      } catch (e) {
        warn('No se pudo inicializar GulagCleaner WASM:', e.message);
        return false;
      }
    })();
    return gulagModulePromise;
  }

  // =========================================================================
  // QPDF-WASM
  // =========================================================================
  let qpdfModulePromise = null;

  function extractFactoryFromQpdfText(jsText) {
    const wrapped =
      jsText +
      '\n; if (typeof createModule === "function") return createModule;' +
      '\nif (typeof QpdfModule === "function") return QpdfModule;' +
      '\nif (typeof Module === "function") return Module;' +
      '\nif (typeof window !== "undefined" && typeof window.createModule === "function") return window.createModule;' +
      '\nreturn null;';
    const fn = new Function(wrapped);
    const res = fn();
    if (typeof res === 'function') return res;
    if (typeof pageWin.createModule === 'function') return pageWin.createModule;
    return null;
  }

  async function importQpdfFactoryFromText(jsText) {
    const cleanText = jsText.replace(/\bexport\s+default\s+/g, 'window.createModule = ');
    const blob = new Blob([cleanText], { type: 'text/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    try {
      const mod = await import(blobUrl);
      if (mod) {
        if (typeof mod.default === 'function') return mod.default;
        if (typeof mod.createModule === 'function') return mod.createModule;
        if (typeof pageWin.createModule === 'function') return pageWin.createModule;
      }
    } finally {
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    }
    throw new Error('No se pudo extraer createModule del modulo importado');
  }

  async function loadQpdfFactory() {
    try { if (pageWin && typeof pageWin.createModule === 'function') return pageWin.createModule; } catch (_) {}
    try { if (typeof createModule === 'function') return createModule; } catch (_) {}
    let jsText = null;
    try {
      const localJsUrl = await getResourceUrlSafe('qpdf-js');
      if (localJsUrl && /^https?:/i.test(localJsUrl)) {
        jsText = await gmRequest({ url: localJsUrl, responseType: 'text' });
      }
    } catch (_) {}
    if (!jsText) {
      try {
        jsText = await gmRequest({ url: QPDF_JS_CDN, responseType: 'text' });
      } catch (e) { warn('No se pudo descargar qpdf.js desde CDN:', e.message); }
    }
    if (jsText) {
      try {
        const factory = extractFactoryFromQpdfText(jsText);
        if (factory) return factory;
      } catch (e) { warn('Evaluacion directa de qpdf.js fallo, probando import() con Blob:', e.message); }
      try {
        const factory = await importQpdfFactoryFromText(jsText);
        if (factory) return factory;
      } catch (e) { warn('import() con Blob tambien fallo:', e.message); }
    }
    throw new Error('Modulo qpdf-wasm no disponible.');
  }

  async function loadQpdfWasmBinary() {
    try {
      const buf = await gmRequest({ url: QPDF_WASM_CDN, responseType: 'arraybuffer' });
      if (buf && buf.byteLength > 1000) return buf;
    } catch (e) { warn('Fallo descargando qpdf.wasm del CDN:', e.message); }
    try {
      const resUrl = await getResourceUrlSafe('qpdf-wasm');
      const buf = await gmRequest({ url: resUrl, responseType: 'arraybuffer' });
      if (buf && buf.byteLength > 1000) return buf;
    } catch (e) { warn('Fallo cargando qpdf.wasm desde recurso local:', e.message); }
    return null;
  }

  async function initQpdf() {
    if (qpdfModulePromise) return qpdfModulePromise;
    qpdfModulePromise = (async () => {
      const factory = await loadQpdfFactory();
      const wasmArrayBuffer = await loadQpdfWasmBinary();
      if (!wasmArrayBuffer) throw new Error('No se pudo obtener qpdf.wasm');
      const wasmU8 = new Uint8Array(wasmArrayBuffer);
      const wasmBlob = new Blob([wasmU8], { type: 'application/wasm' });
      const wasmBlobUrl = URL.createObjectURL(wasmBlob);
      const qpdf = await factory({
        wasmBinary: wasmU8,
        locateFile: (path) => {
          if (path && /\.wasm(\?|$)/i.test(path)) return wasmBlobUrl;
          return QPDF_WASM_CDN;
        },
        noInitialRun: true,
      });
      setTimeout(() => { try { URL.revokeObjectURL(wasmBlobUrl); } catch (_) {} }, 60000);
      log('qpdf-wasm inicializado correctamente');
      return qpdf;
    })();
    return qpdfModulePromise;
  }

  function safeUnlink(qpdf, path) {
    try {
      if (qpdf && qpdf.FS && typeof qpdf.FS.unlink === 'function') {
        qpdf.FS.unlink(path);
      }
    } catch (_) {}
  }

  async function repairWithQpdf(decodedBuf) {
    const qpdf = await initQpdf();
    const inPath = '/input.pdf';
    const outPath = '/output.pdf';
    safeUnlink(qpdf, inPath);
    safeUnlink(qpdf, outPath);

    try {
      const decompressed = decompressFlateStreams(new Uint8Array(decodedBuf));
      qpdf.FS.writeFile(inPath, new Uint8Array(decompressed));
      try {
        qpdf.callMain([inPath, '--pages', '.', '1-z', '--', outPath]);
      } catch (e) {
        warn('qpdf-wasm excepcion:', e);
      }
      let fixed = null;
      try { fixed = qpdf.FS.readFile(outPath); } catch (_) {}
      if (fixed && fixed.byteLength > 5 && isPdfBuffer(fixed.buffer)) {
        log(`qpdf-wasm OK (${fixed.byteLength} bytes)`);
        return fixed.buffer.slice(fixed.byteOffset, fixed.byteOffset + fixed.byteLength);
      }
      return null;
    } finally {
      safeUnlink(qpdf, inPath);
      safeUnlink(qpdf, outPath);
    }
  }

  // Crea un PDF de 1 pagina a partir del PNG del canvas (nunca falla porque es un doc nuevo)
  async function createCanvasPdfBuffer(pngBytes, width, height) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) return null;
    const doc = await pdfLib.PDFDocument.create();
    const pngImage = await doc.embedPng(pngBytes);
    const page = doc.addPage([width, height]);
    page.drawImage(pngImage, { x: 0, y: 0, width, height });
    const bytes = await doc.save({ useObjectStreams: false });
    return bytes.buffer;
  }

  // Empalma canvas.pdf (pagina 1) + rest.pdf (paginas 2-z) usando qpdf-wasm
  async function mergeCanvasWithRest(canvasBuf, restBuf) {
    const qpdf = await initQpdf();
    const canvasPath = '/canvas.pdf';
    const restPath = '/rest.pdf';
    const outPath = '/merged.pdf';
    safeUnlink(qpdf, canvasPath);
    safeUnlink(qpdf, restPath);
    safeUnlink(qpdf, outPath);

    try {
      qpdf.FS.writeFile(canvasPath, new Uint8Array(canvasBuf));
      qpdf.FS.writeFile(restPath, new Uint8Array(restBuf));

      try {
        qpdf.callMain(['--empty', '--pages', canvasPath, '1', restPath, '2-z', '--', outPath]);
      } catch (e) {
        warn('qpdf-wasm merge excepcion:', e);
      }

      let merged = null;
      try { merged = qpdf.FS.readFile(outPath); } catch (_) {}
      if (merged && merged.byteLength > 5 && isPdfBuffer(merged.buffer)) {
        log(`qpdf-wasm merge pagina 1 OK (${merged.byteLength} bytes)`);
        return merged.buffer.slice(merged.byteOffset, merged.byteOffset + merged.byteLength);
      }
      return null;
    } finally {
      safeUnlink(qpdf, canvasPath);
      safeUnlink(qpdf, restPath);
      safeUnlink(qpdf, outPath);
    }
  }

  async function fallbackPdfLibWithRefSanitize(decodedBuf) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) throw new Error('pdf-lib no esta disponible.');
    let u8 = new Uint8Array(decodedBuf);
    const replacedSet = new Set();
    for (let attempt = 0; attempt < 15; attempt++) {
      const origError = console.error;
      const origWarn = console.warn;
      let foundRef = null;
      console.error = (...args) => {
        const msg = args.map(String).join(' ');
        const m = msg.match(/Invalid object ref:\s*(\d+)\s+(\d+)\s+R/i);
        if (m) foundRef = { num: m[1], gen: m[2] };
        origError.apply(console, args);
      };
      console.warn = (...args) => {
        const msg = args.map(String).join(' ');
        const m = msg.match(/Invalid object ref:\s*(\d+)\s+(\d+)\s+R/i);
        if (m) foundRef = { num: m[1], gen: m[2] };
        origWarn.apply(console, args);
      };
      try {
        const pdfDoc = await pdfLib.PDFDocument.load(u8, {
          ignoreEncryption: true,
          throwOnInvalidObject: false,
          updateMetadata: false
        });
        console.error = origError;
        console.warn = origWarn;
        return { pdfDoc, sanitizedBuf: u8.buffer };
      } catch (e) {
        console.error = origError;
        console.warn = origWarn;
        if (!foundRef && e && e.message) {
          const m = String(e.message).match(/Invalid object ref:\s*(\d+)\s+(\d+)\s+R/i);
          if (m) foundRef = { num: m[1], gen: m[2] };
        }
        if (!foundRef) break;
        const key = `${foundRef.num} ${foundRef.gen} R`;
        if (replacedSet.has(key)) break;
        replacedSet.add(key);
        const { buf, replaced } = replaceInvalidRefWithNull(u8, foundRef.num, foundRef.gen);
        if (replaced === 0) break;
        u8 = buf;
      }
    }
    throw new Error('pdf-lib no pudo cargar el PDF tras sanear referencias.');
  }

  // =========================================================================
  // SUSTITUCION DE PAGINA 1 (v1.1.7 con respaldo qpdf merge)
  // =========================================================================
  async function processPdfWithCanvasPage1(inputBuf) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) {
      warn('pdf-lib no disponible; se devuelve el PDF tal cual.');
      return inputBuf;
    }

    // 1) Capturar canvas y PNG primero
    let pngBytes = null;
    let canvasWidth = 595.28;
    let canvasHeight = 841.89;
    let canvasAspect = 595.28 / 841.89;

    if (copyPage1FromViewer) {
      const canvas = await waitForViewerPageCanvas(0);
      if (canvas) {
        try {
          log(`Canvas pagina 1 encontrado: ${canvas.width}x${canvas.height}`);
          canvasAspect = canvas.width / Math.max(1, canvas.height);
          pngBytes = await canvasToPngBytes(canvas);
        } catch (e) {
          warn('No se pudo convertir canvas a PNG:', e.message);
        }
      } else {
        warn('No se encontro el canvas de la pagina 1 en el visor.');
      }
    }

    // 2) Intentar modificar directamente con pdf-lib SIN throwOnInvalidObject: false
    try {
      let pdfDoc = await pdfLib.PDFDocument.load(inputBuf, {
        ignoreEncryption: true,
        updateMetadata: false
      });

      const pageCount = pdfDoc.getPageCount();
      log(`PDF cargado en pdf-lib (estricto): ${pageCount} paginas`);

      if (pngBytes && pageCount >= 1) {
        const oldPage = pdfDoc.getPage(0);
        const size = oldPage.getSize();
        const width = (size && size.width > 0) ? size.width : canvasWidth;
        const height = (size && size.height > 0) ? size.height : canvasHeight;

        const pngImage = await pdfDoc.embedPng(pngBytes);
        pdfDoc.removePage(0);
        const newPage = pdfDoc.insertPage(0, [width, height]);
        newPage.drawImage(pngImage, { x: 0, y: 0, width, height });
        log('Pagina 1 reemplazada con pdf-lib directo.');
      }

      const out = await pdfDoc.save({ useObjectStreams: false });
      log(`PDF final guardado por pdf-lib (${out.byteLength} bytes)`);
      return out.buffer;
    } catch (e) {
      warn('pdf-lib directo fallo (se intentara reparacion/merge):', e.message);
    }

    // 3) Obtener dimensiones aproximadas de pagina 1 incluso si pdf-lib falla al guardar
    try {
      const probeDoc = await pdfLib.PDFDocument.load(inputBuf, {
        ignoreEncryption: true,
        throwOnInvalidObject: false,
        updateMetadata: false
      });
      if (probeDoc.getPageCount() >= 1) {
        const sz = probeDoc.getPage(0).getSize();
        if (sz && sz.width > 0 && sz.height > 0) {
          canvasWidth = sz.width;
          canvasHeight = sz.height;
        }
      }
    } catch (_) {
      canvasHeight = 841.89;
      canvasWidth = Math.round(841.89 * canvasAspect);
    }

    // 4) Plan B: crear canvas.pdf nuevo + empalmar con qpdf-wasm
    if (pngBytes) {
      try {
        const canvasBuf = await createCanvasPdfBuffer(pngBytes, canvasWidth, canvasHeight);
        if (canvasBuf && isPdfBuffer(canvasBuf)) {
          const merged = await mergeCanvasWithRest(canvasBuf, inputBuf);
          if (merged) {
            log('Pagina 1 incrustada mediante qpdf-wasm merge.');
            return merged;
          }
        }
      } catch (e) {
        warn('Plan B (canvas + qpdf merge) fallo:', e.message);
      }
    }

    // 5) Plan C: sanear referencias y reintentar pdf-lib
    try {
      const res = await fallbackPdfLibWithRefSanitize(inputBuf);
      const pdfDoc = res.pdfDoc;
      if (pngBytes && pdfDoc.getPageCount() >= 1) {
        const oldPage = pdfDoc.getPage(0);
        const size = oldPage.getSize();
        const width = (size && size.width > 0) ? size.width : canvasWidth;
        const height = (size && size.height > 0) ? size.height : canvasHeight;
        const pngImage = await pdfDoc.embedPng(pngBytes);
        pdfDoc.removePage(0);
        const newPage = pdfDoc.insertPage(0, [width, height]);
        newPage.drawImage(pngImage, { x: 0, y: 0, width, height });
      }
      const out = await pdfDoc.save({ useObjectStreams: false });
      log(`PDF final guardado por pdf-lib saneado (${out.byteLength} bytes)`);
      return out.buffer;
    } catch (e2) {
      warn('Plan C (pdf-lib saneado) fallo:', e2.message);
    }

    warn('No se pudo incrustar pagina 1; se devuelve el buffer del pipeline.');
    return inputBuf;
  }

  // =========================================================================
  // PIPELINE HIBRIDO DE LIMPIEZA
  // =========================================================================
  async function runHybridPipeline(decodedBuf) {
    // 1) GulagCleaner normal
    if (cleanMethod === 'hybrid' || cleanMethod === 'gulag') {
      const ok = await initGulagWasm();
      if (ok) {
        try {
          const out = gulag_clean_pdf(new Uint8Array(decodedBuf), false);
          if (out && out.byteLength > 5 && isPdfBuffer(out.buffer)) {
            log('Pipeline: GulagCleaner (normal) OK');
            return { buf: out.buffer.slice(0), source: 'gulag' };
          }
        } catch (e) {
          warn('GulagCleaner normal fallo:', e.message);
        }
      }
    }

    // 2) GulagCleaner force_naive
    if (cleanMethod === 'hybrid' || cleanMethod === 'naive') {
      const ok = await initGulagWasm();
      if (ok) {
        try {
          const out = gulag_clean_pdf(new Uint8Array(decodedBuf), true);
          if (out && out.byteLength > 5 && isPdfBuffer(out.buffer)) {
            log('Pipeline: GulagCleaner (force_naive) OK');
            return { buf: out.buffer.slice(0), source: 'gulag_naive' };
          }
        } catch (e) {
          warn('GulagCleaner force_naive fallo:', e.message);
        }
      }
    }

    // 3) qpdf-wasm
    try {
      const repaired = await repairWithQpdf(decodedBuf);
      if (repaired) {
        log('Pipeline: qpdf-wasm OK');
        return { buf: repaired, source: 'qpdf' };
      }
    } catch (e) {
      warn('qpdf-wasm fallo en pipeline:', e.message);
    }

    // 4) pdf-lib
    try {
      const pdfLib = getPdfLib();
      if (pdfLib && pdfLib.PDFDocument) {
        const pdfDoc = await pdfLib.PDFDocument.load(decodedBuf, {
          ignoreEncryption: true,
          updateMetadata: false
        });
        if (pdfDoc.getPageCount() > 0) {
          log('Pipeline: pdf-lib OK');
          return { buf: await pdfDoc.save({ useObjectStreams: false }), source: 'pdflib' };
        }
      }
    } catch (e) {
      warn('pdf-lib fallo en pipeline:', e.message);
    }

    // 5) Original desofuscado
    log('Pipeline: usando PDF desofuscado original');
    return { buf: decodedBuf, source: 'original' };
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

  function triggerGMDownload(url, filename) {
    return new Promise((resolve) => {
      try {
        if (typeof GM_download === 'function') {
          GM_download({
            url,
            name: filename,
            saveAs: false,
            onload: () => resolve(true),
            onerror: () => resolve(false),
            ontimeout: () => resolve(false),
          });
          return;
        }
      } catch (_) {}
      resolve(false);
    });
  }

  async function triggerDownload(finalBuf, filename) {
    const blob = new Blob([finalBuf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    const gmOk = await triggerGMDownload(url, filename);
    if (gmOk) {
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 15000);
      log(`Descarga lanzada via GM_download: ${filename}`);
      return;
    }

    if (useShareApi && isMobileOrTablet && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], filename, { type: 'application/pdf' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          log('Compartido via Web Share:', filename);
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 5000);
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
    }, 15000);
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

      if (cleanMethod === 'params' && docId) {
        log('Metodo params: redirigiendo a descarga directa');
        const a = document.createElement('a');
        a.href = `https://api.wuolah.com/v2/documents/${docId}/download`;
        a.target = '_blank';
        a.click();
        return;
      }

      let finalBuf = decodedBuf;
      if (cleanMethod !== 'none') {
        const result = await runHybridPipeline(decodedBuf);
        finalBuf = result.buf;
        log(`Pipeline completado con fuente: ${result.source}`);
      }

      try {
        finalBuf = await processPdfWithCanvasPage1(finalBuf);
      } catch (e) {
        warn('No se pudo incrustar pagina 1, se usa el buffer del pipeline:', e.message);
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

    const methods = ['hybrid', 'gulag', 'naive', 'params', 'none'];
    const nextMethod = methods[(methods.indexOf(cleanMethod) + 1) % methods.length];
    GM_registerMenuCommand(`Metodo limpieza: ${cleanMethod} (clic para cambiar)`, () => {
      cleanMethod = nextMethod;
      setStored(CONFIG_KEY_CLEAN_METHOD, cleanMethod);
      log(`Metodo de limpieza cambiado a: ${cleanMethod}`);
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
    log('Iniciando WuolahBetter v1.1.7');
    installNetworkHooks();
    applyCleanUi();
    registerMenus();

    const mount = () => {
      ensureUI();
      applyCleanUi();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount);
    } else {
      mount();
    }
    const obs = new MutationObserver(() => {
      if (document.body && !document.getElementById('wuolah-dl-button')) ensureUI();
      const id = getCurrentDocId();
      if (id) lastSeenDocId = id;
    });
    if (document.documentElement) {
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  init();
})();