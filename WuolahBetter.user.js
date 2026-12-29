// ==UserScript==
// @name         WuolahBetter
// @namespace    https://github.com/Alesis124/WuolahBetter
// @version      1.0.0
// @author       Alesis124
// @description  Acceso a la descarga oficial del visor, vista sencilla y copia opcional sin primera página vacía.
// @license      MIT
// @homepageURL  https://github.com/Alesis124/WuolahBetter
// @match        https://wuolah.com/*
// @match        https://www.wuolah.com/*
// @require      https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

// Adaptaciones de Wuolah PDF Downloader 1.0.0 (Alesis124) y
// WuolahExtra 1.4.2 (Pablo Ferreiro, MIT). Véase LICENSE.
(() => {
  'use strict';
  if (!document.body || document.getElementById('wuolahbetter')) return;

  // Preferencias de Tampermonkey. La vista simplificada es opcional.
  const key = 'wb.simple';
  const style = document.createElement('style');
  style.textContent = `
    html.wb-simple #social-community,
    html.wb-simple #community_layout main div.css-4p83pq,
    html.wb-simple #community_layout main div.chakra-stack.css-n21gh5,
    html.wb-simple #community_layout main div.css-8nthb6,
    html.wb-simple #subject_layout div.chakra-stack.css-vhl2wk,
    html.wb-simple #subject_layout div.css-l0afcj { display: none !important }
  `;
  document.head.append(style);
  document.documentElement.classList.toggle('wb-simple', GM_getValue(key, false));
  GM_registerMenuCommand('Activar o desactivar la vista sencilla', () => {
    GM_setValue(key, document.documentElement.classList.toggle('wb-simple'));
  });

  const host = document.createElement('div');
  host.id = 'wuolahbetter';
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483646';
  host.hidden = true;
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `
    <style>
      section{font:14px/1.45 system-ui,sans-serif;background:#fff;color:#152341;
        width:min(255px,calc(100vw - 64px));border-radius:16px;padding:14px;
        border:1px solid #d5dfea;box-shadow:0 6px 26px #10245226}
      header{display:flex;align-items:center;justify-content:space-between}
      p{font-size:13px;color:#42546a;margin:6px 0 12px}
      button{cursor:pointer;font:600 14px system-ui;border:none;border-radius:10px;
        padding:10px;background:#1655c4;color:white;width:100%}
      button:disabled{background:#e5eaf2;color:#56607a;cursor:default}
      button:focus-visible{outline:3px solid #e69413;outline-offset:2px}
      #fold{width:30px;padding:3px;font-size:18px;background:#eef3fb;color:#113e83}
      #copy{background:#edf4ff;color:#113e83;margin-top:6px}
      section.mini{width:auto;padding:6px 10px} .mini header{gap:12px}
    </style>
    <section aria-label="WuolahBetter">
      <header><strong>WuolahBetter</strong><button id="fold" aria-expanded="true" aria-label="Mostrar u ocultar controles">−</button></header>
      <div id="body">
        <p role="status" aria-live="polite"></p>
        <button id="download" disabled>Descargar PDF</button>
        <button id="copy" hidden>Omitir primera página vacía</button>
      </div>
    </section>`;
  document.body.append(host);
  const el = s => ui.querySelector(s);
  const main = el('#download'), copy = el('#copy'), status = el('p');
  el('#fold').onclick = () => {
    const folded = el('section').classList.toggle('mini');
    el('#body').hidden = folded;
    el('#fold').textContent = folded ? '+' : '−';
    el('#fold').setAttribute('aria-expanded', String(!folded));
  };

  const pages = '.rpv-core__page-layer,[data-testid^="core__page-layer-"]';
  const visible = node => node.getClientRects().length > 0 &&
    getComputedStyle(node).visibility === 'visible' && !node.closest('[hidden],[aria-hidden=true],[inert]');
  const matches = node => [node.innerText, node.getAttribute('aria-label'), node.title]
    .some(t => /^(descargar|download)( (el )?(pdf|documento|archivo))?$/i.test((t || '').trim()));

  // Solo se comprueba la presencia del lienzo. No se leen sus píxeles.
  function inspect() {
    const layers = [...document.querySelectorAll(pages)].filter(visible);
    const ready = layers.some(p => !p.closest('[aria-busy=true]') &&
      [...p.querySelectorAll('canvas')].some(c => c.width && c.height && visible(c)));
    if (!ready) return { show: !!layers.length || !!document.querySelector('.rpv-core__viewer'),
      msg: 'Espera a que se cargue la vista previa del PDF.' };
    const actions = [...document.querySelectorAll('button,a[href],[role="button"]')]
      .filter(n => matches(n) && visible(n) && !n.closest(':disabled,[aria-disabled=true],[aria-busy=true]'));
    if (actions.length !== 1) return { show: true, msg: actions.length ?
      'Hay varias descargas. Elige la del documento en Wuolah.' :
      'No se detecta un botón de descarga habilitado en Wuolah.' };
    const action = actions[0];
    let direct = false;
    if (action.matches('a[download][href]') && action.getAttribute('href').trim()) {
      try {
        const url = new URL(action.href);
        direct = url.origin === location.origin && ['https:', 'blob:'].includes(url.protocol)
          && (/\.pdf$/i.test(action.download) || /\.pdf$/i.test(url.pathname) || action.type === 'application/pdf');
      } catch { /* El botón normal sigue a cargo del sitio. */ }
    }
    return { show: true, action, direct, msg: 'Vista previa detectada. Wuolah gestionará la descarga.' };
  }

  let working = false, note = '', until = 0, page = location.href;
  function refresh() {
    if (page !== location.href) { page = location.href; until = 0; }
    const s = inspect();
    host.hidden = !s.show;
    main.disabled = working || !s.action;
    copy.hidden = !s.direct || working;
    const message = working ? 'Procesando…' : Date.now() < until ? note : s.msg;
    if (status.textContent !== message) status.textContent = message;
  }

  // Adaptado del tratamiento de PDF de WuolahExtra. Solo se elimina una
  // página si no tiene flujos de contenido ni anotaciones. Ante dudas se conserva.
  async function saveCopy(action) {
    const href = action.href, startPage = location.href;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(href, { redirect: 'error', credentials: 'same-origin', signal: controller.signal });
      if (res.status !== 200 || !/^application\/(pdf|octet-stream)\b/i.test(res.headers.get('Content-Type') || ''))
        return 'El enlace no ha entregado un PDF. Usa la descarga oficial.';
      const buf = await res.arrayBuffer();
      if (String.fromCharCode(...new Uint8Array(buf, 0, Math.min(buf.byteLength, 5))) !== '%PDF-')
        return 'El archivo recibido no es un PDF válido.';
      const doc = await PDFLib.PDFDocument.load(buf, { updateMetadata: false });
      if (doc.getPageCount() < 2) return 'El PDF solo tiene una página. Se conserva el original.';
      const first = doc.getPage(0).node;
      const content = first.Contents();
      if ((content && !(content instanceof PDFLib.PDFArray && content.size() === 0)) ||
          first.Annots()?.size()) return 'No se puede confirmar que esté vacía. Usa Descargar PDF para guardar el original.';
      doc.removePage(0);
      const bytes = await doc.save();
      const current = inspect();
      if (startPage !== location.href || current.action !== action || !current.direct || action.href !== href)
        return 'El documento ha cambiado. Se ha cancelado la copia.';
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      link.download = (action.download || 'Documento').replace(/\.pdf$/i, '') + '-sin-portada.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      return 'Copia sin la primera página enviada al navegador.';
    } finally { clearTimeout(timer); }
  }

  async function run(makeCopy) {
    if (working) return;
    const s = inspect();
    if (!s.action || (makeCopy && !s.direct)) { until = 0; refresh(); return; }
    working = true;
    refresh();
    try {
      if (makeCopy) note = await saveCopy(s.action);
      else {
        s.action.click();
        await new Promise(resolve => setTimeout(resolve, 900));
        note = 'Solicitud enviada a Wuolah. Comprueba los avisos del sitio.';
      }
    } catch (error) {
      console.warn('[WuolahBetter]', error.name);
      note = 'No se pudo completar la operación. Usa el botón original de Wuolah.';
    } finally {
      working = false;
      until = Date.now() + 5500;
      refresh();
    }
  }
  main.onclick = () => run(false);
  copy.onclick = () => run(true);
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 800);
})();
