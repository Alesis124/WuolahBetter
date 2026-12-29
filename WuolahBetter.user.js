// ==UserScript==
// @name         WuolahBetter
// @namespace    https://github.com/Alesis124/WuolahBetter
// @version      1.0.2
// @description  Mejoras para Wuolah, procesamiento y reparación de PDF, personalización de interfaz y privacidad.
// @author       Alesis124
// @license      MIT
// @homepageURL  https://github.com/Alesis124/WuolahBetter
// @supportURL   https://github.com/Alesis124/WuolahBetter/issues
// @updateURL    https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @downloadURL  https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
// @match        https://wuolah.com/*
// @match        https://www.wuolah.com/*
// @require      https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js
// @require      https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.js
// @resource     qpdf-wasm  https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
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
 *
 * Copyright (c) 2026 Alesis124
 * https://github.com/Alesis124/WuolahBetter
 *
 * Autor y mantenimiento:
 * - Alesis124
 *
 * Créditos:
 * - Pablo Ferreiro, autor original de WuolahExtra v1.4.2.
 * - Este proyecto incorpora y adapta código de WuolahExtra.
 * - https://github.com/pablouser1/WuolahExtra
 *
 * Dependencias:
 * - pdf-lib
 * - qpdf-wasm
 *
 * Licencia MIT. Se conservan los derechos y avisos de
 * copyright correspondientes a los autores originales.
 *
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

  const MAX_QPDF_SIZE = 150 * 1024 * 1024;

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
    return u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46; // %PDF
  }

  // XOR-27 solo en cabecera (primeros 1024 bytes)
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

  function extractDocIdFromText(text) {
    if (!text) return null;
    const s = String(text);
    const m1 = s.match(/apuntes-pdf-(\d+)/i);
    if (m1) return m1[1];
    const m2 = s.match(/\/documents\/(\d+)/i);
    if (m2) return m2[1];
    return null;
  }

  function getCurrentDocId() {
    const fromUrl = extractDocIdFromText(location.pathname + location.search);
    if (fromUrl) {
      lastSeenDocId = fromUrl;
      return fromUrl;
    }
    return lastSeenDocId;
  }

  function getDocumentNameFallback(docId) {
    for (const el of document.querySelectorAll('h1,h2,h3,h4,span,p,div,a')) {
      if (el.children.length > 0) continue;
      const t = (el.textContent || '').trim();
      if (/^[^\\/:*?"<>|]{1,120}\.pdf$/i.test(t)) return t;
    }
    return docId ? `apuntes-${docId}.pdf` : 'documento.pdf';
  }

  function registerPdfUrl(url) {
    if (!url) return;
    if (/\.pdf(\?|$)/i.test(url) && !seenPdfUrls.includes(url)) {
      seenPdfUrls.push(url);
      log('URL PDF registrada:', url);
    }
  }

  function findCdnPdfUrls(docId) {
    const urls = new Set();
    for (const u of seenPdfUrls) {
      if (!docId || u.includes(`/${docId}/`) || extractDocIdFromText(u) === docId) {
        urls.add(u);
      }
    }
    try {
      for (const entry of performance.getEntriesByType('resource')) {
        if (/\.pdf(\?|$)/i.test(entry.name)) {
          if (!docId || entry.name.includes(`/${docId}/`) || extractDocIdFromText(entry.name) === docId) {
            urls.add(entry.name);
          }
        }
      }
    } catch (_) {}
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

  // =========================================================================
  // Hooks de red (adaptados de WuolahExtra: modo Pro, anuncios, analiticas)
  // =========================================================================
  function getPathname(urlStr) {
    try { return new URL(urlStr, location.origin).pathname; } catch (_) { return urlStr || ''; }
  }

  function patchJsonResponse(res, transform) {
    try {
      res.json = () => res.clone().json().then(transform);
    } catch (_) {}
  }

  function installNetworkHooks() {
    try {
      const origFetch = pageWin.fetch;
      if (origFetch && !origFetch.__wuolahBetterHooked) {
        const wrappedFetch = function (input, init) {
          let url = '';
          try {
            url = typeof input === 'string'
              ? input
              : (input instanceof URL ? input.href : (input && input.url) || String(input));
            registerPdfUrl(url);
            const id = extractDocIdFromText(url);
            if (id) lastSeenDocId = id;

            // Bloqueo de analiticas (/v2/events)
            if (noAnalytics && /\/v2\/events(\?|$)/.test(url) && init && init.body) {
              init.body = JSON.stringify({ events: [] });
            }
          } catch (_) {}

          const p = origFetch.apply(this, arguments);
          p.then((res) => {
            try {
              if (!res || !res.ok) return;
              const path = getPathname(res.url || url);

              // Modo Pro en cliente (/v2/me -> isPro: true)
              if (proMode && /^\/v2\/me$/.test(path)) {
                patchJsonResponse(res, (d) => ({ ...d, isPro: true, isProPlus: true }));
              }

              // Quitar anuncios de interfaz (/v2/a-d-s -> items: [])
              if (noUiAds && /^\/v2\/a-d-s$/.test(path)) {
                patchJsonResponse(res, () => ({ items: [] }));
              }

              // Captura pasiva si ya viniera un PDF por fetch
              const ct = (res.headers.get('content-type') || '').toLowerCase();
              if (ct.includes('pdf') || /\.pdf(\?|$)/i.test(res.url || url)) {
                res.clone().arrayBuffer().then(buf => {
                  if (isPdfBuffer(buf)) capturedPdfBuf = buf;
                }).catch(() => {});
              }
            } catch (_) {}
          }).catch(() => {});

          return p;
        };
        wrappedFetch.__wuolahBetterHooked = true;
        pageWin.fetch = wrappedFetch;
        log('Hooks de red instalados (modo Pro / anuncios / analiticas)');
      }
    } catch (e) {
      warn('No se pudo instalar hook fetch:', e);
    }
  }

  // =========================================================================
  // Limpieza CSS opcional de WuolahExtra
  // =========================================================================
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

  // =========================================================================
  // Descarga de PDF (qpdf-wasm + pdf-lib + canvas pagina 1)
  // =========================================================================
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
    throw new Error('No se pudo obtener el recurso ' + name);
  }

  function gmFetchBuffer(url) {
    return new Promise((resolve, reject) => {
      const options = {
        method: 'GET',
        url,
        responseType: 'arraybuffer',
        onload: (res) => {
          if (res.status >= 200 && res.status < 300) resolve(res.response);
          else reject(new Error(`HTTP ${res.status}`));
        },
        onerror: (e) => reject(new Error((e && e.error) || 'Error de red')),
        ontimeout: () => reject(new Error('Timeout')),
      };

      try {
        if (typeof GM_xmlhttpRequest === 'function') {
          GM_xmlhttpRequest(options);
          return;
        }
      } catch (_) {}

      try {
        if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
          GM.xmlHttpRequest(options);
          return;
        }
      } catch (_) {}

      try {
        if (pageWin && typeof pageWin.GM_xmlhttpRequest === 'function') {
          pageWin.GM_xmlhttpRequest(options);
          return;
        }
      } catch (_) {}

      // Ultimo recurso: fetch normal (puede fallar por CORS)
      fetch(url, { credentials: 'include' })
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`)))
        .then(resolve)
        .catch(reject);
    });
  }

  async function getPdfBuffer(docId) {
    if (capturedPdfBuf) return capturedPdfBuf.slice(0);
    for (const url of findCdnPdfUrls(docId)) {
      try {
        log('Descargando desde CDN:', url);
        const raw = await gmFetchBuffer(url);
        const decoded = decodePdfBuffer(raw);
        if (decoded) return decoded;
      } catch (e) {
        log('Fallo en', url, e.message);
      }
    }
    return null;
  }

  async function waitForViewerPageCanvas(pageIndex = 0, timeoutMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const layer =
        document.querySelector(`.rpv-core__page-layer[data-virtual-index="${pageIndex}"]`) ||
        document.querySelector(`[data-testid="core__page-layer-${pageIndex}"]`) ||
        document.querySelector('.rpv-core__page-layer');

      if (layer) {
        const canvases = Array.from(layer.querySelectorAll('canvas'));
        if (canvases.length > 0) {
          canvases.sort((a, b) => (b.width * b.height) - (a.width * a.height));
          const canvas = canvases[0];
          if (canvas && canvas.width > 0 && canvas.height > 0) {
            return canvas;
          }
        }
      }
      await new Promise(r => setTimeout(r, 200));
    }
    return null;
  }

  function canvasToPngBytes(canvas) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (!blob) {
            try {
              const dataUrl = canvas.toDataURL('image/png');
              const b64 = dataUrl.split(',')[1];
              const bin = atob(b64);
              const arr = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
              resolve(arr.buffer);
            } catch (e) {
              reject(e);
            }
            return;
          }
          blob.arrayBuffer().then(resolve).catch(reject);
        }, 'image/png');
      } catch (e) {
        reject(e);
      }
    });
  }

  let qpdfModulePromise = null;

  async function initQpdf() {
    if (qpdfModulePromise) return qpdfModulePromise;
    qpdfModulePromise = (async () => {
      const wasmUrl = await getResourceUrlSafe('qpdf-wasm');

      let qpdfFactory = null;
      try {
        if (pageWin && typeof pageWin.createModule === 'function') {
          qpdfFactory = pageWin.createModule;
        }
      } catch (_) {}

      if (!qpdfFactory) {
        try {
          if (typeof createModule === 'function') {
            qpdfFactory = createModule;
          }
        } catch (_) {}
      }

      if (!qpdfFactory) {
        throw new Error('Modulo qpdf-wasm no disponible.');
      }

      const qpdf = await qpdfFactory({
        locateFile: () => wasmUrl,
        noInitialRun: true,
      });
      log('qpdf-wasm inicializado');
      return qpdf;
    })();
    return qpdfModulePromise;
  }

  function safeUnlink(qpdf, path) {
    try { if (qpdf.FS.analyzePath(path).exists) qpdf.FS.unlink(path); } catch (_) {}
  }

  async function repairWithQpdf(decodedBuf) {
    const qpdf = await initQpdf();
    const inPath = '/input.pdf';
    const outPath = '/output.pdf';

    safeUnlink(qpdf, inPath);
    safeUnlink(qpdf, outPath);

    qpdf.FS.writeFile(inPath, new Uint8Array(decodedBuf));

    try {
      qpdf.callMain(['--recover', inPath, outPath]);
    } catch (e) {
      warn('qpdf-wasm (--recover) excepcion:', e);
    }

    let fixed = null;
    try {
      fixed = qpdf.FS.readFile(outPath);
    } catch (_) {}

    if (fixed && fixed.byteLength > 5 && isPdfBuffer(fixed.buffer)) {
      log(`qpdf-wasm --recover OK (${fixed.byteLength} bytes)`);
      return fixed.buffer.slice(fixed.byteOffset, fixed.byteOffset + fixed.byteLength);
    }
    return null;
  }

  async function processPdfWithCanvasPage1(inputBuf) {
    const pdfLib = getPdfLib();
    if (!pdfLib || !pdfLib.PDFDocument) throw new Error('pdf-lib no esta disponible.');

    const pdfDoc = await pdfLib.PDFDocument.load(inputBuf, {
      ignoreEncryption: true,
      throwOnInvalidObject: false,
      updateMetadata: false
    });

    const pageCount = pdfDoc.getPageCount();
    log(`PDF cargado en pdf-lib: ${pageCount} paginas`);

    if (copyPage1FromViewer && pageCount >= 1) {
      const canvas = await waitForViewerPageCanvas(0, 4000);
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
              width = size.width;
              height = size.height;
            }
          } catch (_) {}

          pdfDoc.removePage(0);
          const newPage = pdfDoc.insertPage(0, [width, height]);
          newPage.drawImage(pngImage, { x: 0, y: 0, width, height });
          log('Pagina 1 reemplazada con la captura del visor.');
        } catch (e) {
          warn('No se pudo incrustar el canvas de la pagina 1:', e.message);
        }
      }
    }

    const out = await pdfDoc.save({ useObjectStreams: false });
    log(`PDF final guardado por pdf-lib (${out.byteLength} bytes)`);
    return out.buffer;
  }

  // =========================================================================
  // Interfaz (boton Descargar + spinner + barra de progreso)
  // =========================================================================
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

  function ensureUI() {
    if (document.getElementById('wuolah-dl-button') || !document.body) return;

    const css = `
      #wuolah-dl-button {
        position: fixed !important;
        bottom: 24px !important;
        right: 24px !important;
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
        transition: background 0.15s ease, min-width 0.15s ease, width 0.15s ease, padding 0.15s ease !important;
      }
      #wuolah-dl-button:hover:not(:disabled) {
        background: #1565c0 !important;
      }
      #wuolah-dl-button:disabled {
        cursor: wait !important;
        background: #1565c0 !important;
      }
      #wuolah-dl-button .btn-label {
        display: inline-block;
      }
      #wuolah-dl-button.is-loading {
        min-width: 44px !important;
        width: 44px !important;
        padding: 0 !important;
      }
      #wuolah-dl-button.is-loading .btn-label {
        display: none;
      }
      #wuolah-dl-button .spinner {
        display: none;
        width: 22px;
        height: 22px;
        border: 3px solid rgba(255, 255, 255, 0.35);
        border-top-color: #ffffff;
        border-radius: 50%;
        animation: wuolah-dl-spin 0.8s linear infinite;
        box-sizing: border-box;
      }
      #wuolah-dl-button.is-loading .spinner {
        display: block;
      }
      @keyframes wuolah-dl-spin {
        to { transform: rotate(360deg); }
      }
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

    const style = document.createElement('style');
    style.id = 'wuolah-dl-style';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);

    const btn = document.createElement('button');
    btn.id = 'wuolah-dl-button';
    btn.type = 'button';
    btn.title = 'Descargar PDF';
    btn.innerHTML = '<span class="btn-label">Descargar</span><span class="spinner"></span>';
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      handleDownloadClick();
    });

    const bar = document.createElement('div');
    bar.id = 'wuolah-dl-progress';

    document.body.appendChild(btn);
    document.body.appendChild(bar);
  }

  async function handleDownloadClick() {
    if (isProcessing) return;

    const docId = getCurrentDocId();
    if (!docId) {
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

      if (decodedBuf.byteLength <= MAX_QPDF_SIZE) {
        try {
          const repaired = await repairWithQpdf(decodedBuf);
          if (repaired) {
            workingBuf = repaired;
            log('Usando PDF reparado por qpdf-wasm.');
          }
        } catch (e) {
          warn('qpdf-wasm fallo, se continua con pdf-lib:', e.message);
        }
      }

      const finalBuf = await processPdfWithCanvasPage1(workingBuf);
      const filename = getDocumentNameFallback(docId);

      const blob = new Blob([finalBuf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      log(`Descargado: ${filename}`);
    } catch (e) {
      err('Error en descarga:', e);
    } finally {
      setLoading(false);
    }
  }

  // =========================================================================
  // Menu de configuracion y arranque
  // =========================================================================
  function registerMenus() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    GM_registerMenuCommand(`Modo Pro en cliente: ${proMode ? 'SI' : 'NO'}`, () => {
      proMode = !proMode;
      setStored(CONFIG_KEY_PRO_MODE, proMode);
      log(`Modo Pro: ${proMode ? 'SI' : 'NO'} (recarga la pagina para aplicar)`);
    });

    GM_registerMenuCommand(`Bloquear analiticas: ${noAnalytics ? 'SI' : 'NO'}`, () => {
      noAnalytics = !noAnalytics;
      setStored(CONFIG_KEY_NO_ANALYTICS, noAnalytics);
      log(`Bloquear analiticas: ${noAnalytics ? 'SI' : 'NO'}`);
    });

    GM_registerMenuCommand(`Quitar anuncios de interfaz: ${noUiAds ? 'SI' : 'NO'}`, () => {
      noUiAds = !noUiAds;
      setStored(CONFIG_KEY_NO_UI_ADS, noUiAds);
      log(`Quitar anuncios de interfaz: ${noUiAds ? 'SI' : 'NO'} (recarga la pagina para aplicar)`);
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
  }

  function init() {
    log('Iniciando WuolahBetter v1.0.2');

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