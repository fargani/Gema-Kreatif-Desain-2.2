/* =====================================================================
   Al-Fargani CMS — cms-editor.js  (dipasang di folder website klien)

   Aktif HANYA bila halaman dibuka di dalam iframe CMS dengan ?mode=edit
   (atau ?mode=preview). Untuk pengunjung biasa file ini tidak melakukan apa pun.

   Pemasangan di setiap halaman (sebelum </body>):
     <script src="cms-editor.js" data-cms-origin="https://cms.contoh.com"></script>
   data-cms-origin = alamat CMS (scheme + host [+ port], tanpa path).

   Elemen yang bisa diedit ditandai atribut:
     data-field="hero-title"      kunci unik di halaman (wajib)
     data-type="text|textarea|price|image"   (opsional, default text)
     data-label="Judul utama"     nama di dialog (opsional)
   Gunakan elemen "daun" (tanpa elemen anak): isinya diganti lewat textContent.

   Protokol postMessage
     iframe → CMS : CMS_READY, SAVE_DATA, UPLOAD_IMAGE
     CMS → iframe : APPLY_EDITS, UPLOAD_RESULT
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Aktivasi ---------- */
  var params = new URLSearchParams(window.location.search);
  var MODE = params.get('mode');
  if (MODE !== 'edit' && MODE !== 'preview') return;
  if (window.parent === window) return;          // bukan di dalam iframe
  if (window.__alfarganiCmsEditor) return;       // cegah pemuatan ganda
  window.__alfarganiCmsEditor = true;

  var scriptTag = document.currentScript;
  var CMS_ORIGIN = toOrigin((scriptTag && scriptTag.getAttribute('data-cms-origin')) || 'http://localhost');
  var MAX_IMAGE_BYTES = 500 * 1024;

  var draft = {};                       // field → nilai (perubahan yang dikirim CMS / diketik user)
  var decorated = new WeakSet();
  var pencils = new Map();              // elemen → tombol pensil
  var pendingUploads = {};
  var PAGE = currentPageUrl();
  var host, root, layer, backdrop, form, titleEl, bodyEl, errEl, lastFocus = null;
  var readySent = false, settleTimer = 0, rafId = 0;

  /* ---------- Util ---------- */
  function toOrigin(value) {
    try { return new URL(value).origin; } catch (e) { return ''; }
  }

  // "/", "/index.html", "/x/etalase.html?a=1" → "index.html", "index.html", "etalase.html"
  // Fungsi yang SAMA dipakai script website klien saat mode publik (lihat cmsPageUrl()).
  function currentPageUrl() {
    var last = window.location.pathname.split('/').pop();
    return last || 'index.html';
  }

  function post(message, transfer) {
    if (!CMS_ORIGIN) return;
    window.parent.postMessage(message, CMS_ORIGIN, transfer || []);
  }

  function isSafeUrl(value) {
    try {
      var u = new URL(String(value), window.location.href);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) { return false; }
  }

  function formatRupiah(value) {
    var digits = String(value).replace(/\D/g, '');
    return digits ? 'Rp ' + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  }

  function typeOf(el) { return el.getAttribute('data-type') || 'text'; }
  function labelOf(el) { return el.getAttribute('data-label') || el.getAttribute('data-field'); }
  function imgOf(el) { return el.tagName === 'IMG' ? el : el.querySelector('img'); }

  function getValue(el) {
    var type = typeOf(el);
    if (type === 'image') {
      var img = imgOf(el);
      return img ? (img.getAttribute('src') || '') : '';
    }
    var text = el.textContent.trim();
    return type === 'price' ? text.replace(/\D/g, '') : text;
  }

  function setValue(el, value) {
    var type = typeOf(el);
    if (type === 'image') {
      var img = imgOf(el);
      if (img && isSafeUrl(value)) { img.removeAttribute('srcset'); img.src = value; }
      return;
    }
    el.textContent = type === 'price' ? formatRupiah(value) : String(value);  // textContent → aman dari XSS
  }

  function applyDraftTo(el) {
    var key = el.getAttribute('data-field');
    if (!Object.prototype.hasOwnProperty.call(draft, key)) return;
    if (getValue(el) !== draft[key]) setValue(el, draft[key]);
  }

  /* ---------- Gaya outline di halaman (tidak memengaruhi layout) ---------- */
  function injectPageStyle() {
    var css = document.createElement('style');
    css.textContent =
      '[data-cms-edit]{outline:2px dashed #e11d48 !important;outline-offset:3px;cursor:pointer}' +
      '[data-cms-edit]:hover{outline-style:solid !important}';
    document.head.appendChild(css);
  }

  /* ---------- UI di dalam Shadow DOM (terisolasi dari CSS website klien) ---------- */
  function mountUi() {
    host = document.createElement('div');
    host.id = 'cms-editor-root';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<style>' +
      ':host{all:initial}*{box-sizing:border-box}' +
      '.layer{position:fixed;inset:0;pointer-events:none;z-index:2147483000}' +
      '.pencil{position:absolute;left:0;top:0;width:28px;height:28px;padding:0;border:2px solid #fff;border-radius:50%;' +
      'background:#e11d48;color:#fff;font:700 15px/1 system-ui,sans-serif;display:grid;place-items:center;cursor:pointer;' +
      'pointer-events:auto;box-shadow:0 2px 8px rgba(0,0,0,.35)}' +
      '.pencil[hidden]{display:none}.pencil:focus-visible{outline:3px solid #111;outline-offset:2px}' +
      '.backdrop{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;' +
      'font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111}' +
      '.backdrop[hidden]{display:none}' +
      '.box{width:min(480px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:12px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.35)}' +
      'h2{margin:0 0 14px;font-size:1.15rem}' +
      'input[type=text],textarea{width:100%;padding:10px 12px;border:1px solid #9a9a9a;border-radius:8px;font:inherit;background:#fff;color:#111}' +
      'textarea{resize:vertical;min-height:96px}' +
      'input:focus-visible,textarea:focus-visible{outline:3px solid #2563eb;outline-offset:1px}' +
      'input[type=file]{margin-top:10px;font:inherit;max-width:100%}' +
      '.hint{margin:6px 0 0;font-size:.85rem;color:#555}' +
      '.preview{display:block;max-width:100%;max-height:180px;margin-top:10px;border-radius:8px;border:1px solid #ddd}' +
      '.err{margin:10px 0 0;color:#b91c1c;font-size:.9rem}.err[hidden]{display:none}' +
      '.actions{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}' +
      '.btn{padding:10px 20px;border-radius:999px;border:2px solid #e11d48;background:#e11d48;color:#fff;font:600 .95rem system-ui,sans-serif;cursor:pointer}' +
      '.btn.ghost{background:#fff;color:#e11d48}.btn:disabled{opacity:.5;cursor:wait}' +
      '</style>' +
      '<div class="layer"></div>' +
      '<div class="backdrop" hidden>' +
      '<form class="box" role="dialog" aria-modal="true" aria-labelledby="cms-title" novalidate>' +
      '<h2 id="cms-title"></h2><div class="body"></div><p class="err" role="alert" hidden></p>' +
      '<div class="actions"><button type="button" class="btn ghost" data-act="cancel">Batal</button>' +
      '<button type="submit" class="btn" data-act="save">Simpan</button></div>' +
      '</form></div>';

    layer = root.querySelector('.layer');
    backdrop = root.querySelector('.backdrop');
    form = root.querySelector('form');
    titleEl = root.querySelector('h2');
    bodyEl = root.querySelector('.body');
    errEl = root.querySelector('.err');
    document.body.appendChild(host);

    root.querySelector('[data-act="cancel"]').addEventListener('click', closeModal);
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) closeModal(); });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !backdrop.hidden) closeModal(); });
  }

  /* ---------- Pensil ---------- */
  function addPencil(el) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pencil';
    btn.textContent = '\u270E';
    btn.setAttribute('aria-label', 'Ubah ' + labelOf(el));
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openModal(el);
    });
    layer.appendChild(btn);
    pencils.set(el, btn);
  }

  function reposition() {
    pencils.forEach(function (btn, el) {
      if (!el.isConnected) { btn.remove(); pencils.delete(el); return; }
      var r = el.getBoundingClientRect();
      var visible = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight &&
                    r.right > 0 && r.left < window.innerWidth;
      btn.hidden = !visible;
      if (!visible) return;
      var x = Math.min(Math.max(r.right - 14, 0), window.innerWidth - 30);
      var y = Math.min(Math.max(r.top - 14, 0), window.innerHeight - 30);
      btn.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });
  }

  function scheduleReposition() {
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; reposition(); });
  }

  /* ---------- Pemindaian elemen [data-field] (termasuk yang dibuat belakangan oleh JS situs) ---------- */
  function decorate(el) {
    if (decorated.has(el)) return;
    decorated.add(el);
    if (MODE === 'edit') {
      el.setAttribute('data-cms-edit', '');
      addPencil(el);
    }
    applyDraftTo(el);
  }

  function scan() {
    document.querySelectorAll('[data-field]').forEach(decorate);
  }

  function applyAll() {
    document.querySelectorAll('[data-field]').forEach(applyDraftTo);
    scheduleReposition();
  }

  /* ---------- Modal ---------- */
  function openModal(el) {
    var type = typeOf(el);
    var key = el.getAttribute('data-field');
    var current = getValue(el);
    lastFocus = document.activeElement;

    titleEl.textContent = 'Ubah ' + labelOf(el);
    bodyEl.replaceChildren();
    errEl.hidden = true;

    var input;
    if (type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 4;
    } else {
      input = document.createElement('input');
      input.type = 'text';
      if (type === 'price') { input.inputMode = 'numeric'; input.placeholder = 'Contoh: 1500000'; }
      if (type === 'image') { input.placeholder = 'https://… atau unggah file di bawah'; }
    }
    input.value = current;
    input.setAttribute('aria-label', 'Nilai baru untuk ' + labelOf(el));
    bodyEl.appendChild(input);

    var hint = null, preview = null;
    if (type === 'price') {
      hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = 'Masukkan angka saja; tampil otomatis sebagai Rupiah (mis. Rp 1.500.000).';
      bodyEl.appendChild(hint);
    }
    if (type === 'image') {
      preview = document.createElement('img');
      preview.className = 'preview';
      preview.alt = 'Pratinjau gambar';
      if (current && isSafeUrl(current)) preview.src = current; else preview.hidden = true;
      bodyEl.appendChild(preview);

      var file = document.createElement('input');
      file.type = 'file';
      file.accept = 'image/jpeg,image/png,image/webp,image/gif';
      bodyEl.appendChild(file);

      hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = 'Maksimal 500 KB (JPG, PNG, WebP, GIF).';
      bodyEl.appendChild(hint);

      file.addEventListener('change', function () {
        var f = file.files[0];
        if (!f) return;
        if (f.size > MAX_IMAGE_BYTES) { hint.textContent = 'Ukuran gambar melebihi 500 KB.'; file.value = ''; return; }
        hint.textContent = 'Mengunggah…';
        uploadImage(f).then(function (url) {
          input.value = url;
          preview.src = url;
          preview.hidden = false;
          hint.textContent = 'Unggahan berhasil. Klik Simpan pada dialog ini.';
        }).catch(function (err) {
          hint.textContent = err.message;
        });
      });
    }

    form.onsubmit = function (e) {
      e.preventDefault();
      var value = input.value.trim();
      if (type === 'price') value = value.replace(/\D/g, '');
      if (!value) { showError('Nilai tidak boleh kosong.'); return; }
      if (type === 'image' && !isSafeUrl(value)) { showError('URL gambar harus diawali http:// atau https://.'); return; }

      draft[key] = value;
      setValue(el, value);
      post({ type: 'SAVE_DATA', field: key, value: value, page_url: PAGE });
      closeModal();
      scheduleReposition();
    };

    backdrop.hidden = false;
    input.focus();
    input.select && input.select();
  }

  function showError(message) {
    errEl.textContent = message;
    errEl.hidden = false;
  }

  function closeModal() {
    backdrop.hidden = true;
    form.onsubmit = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- Unggah gambar (diteruskan ke CMS, yang memegang sesi login) ---------- */
  function uploadImage(file) {
    return new Promise(function (resolve, reject) {
      var requestId = 'up' + Date.now() + Math.random().toString(36).slice(2);
      var timer = setTimeout(function () {
        delete pendingUploads[requestId];
        reject(new Error('Unggahan melebihi batas waktu.'));
      }, 30000);
      pendingUploads[requestId] = { resolve: resolve, reject: reject, timer: timer };

      file.arrayBuffer().then(function (buffer) {
        post({ type: 'UPLOAD_IMAGE', requestId: requestId, name: file.name, mime: file.type, buffer: buffer }, [buffer]);
      }).catch(function () {
        clearTimeout(timer);
        delete pendingUploads[requestId];
        reject(new Error('Gagal membaca file.'));
      });
    });
  }

  /* ---------- Pesan dari CMS ---------- */
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || e.origin !== CMS_ORIGIN) return;
    var d = e.data;
    if (!d || typeof d !== 'object') return;

    if (d.type === 'APPLY_EDITS') {
      if (d.page_url && d.page_url !== PAGE) return;
      if (d.edits && typeof d.edits === 'object') {
        Object.keys(d.edits).forEach(function (k) {
          if (typeof d.edits[k] === 'string') draft[k] = d.edits[k];
        });
        applyAll();
      }
    }

    if (d.type === 'UPLOAD_RESULT' && pendingUploads[d.requestId]) {
      var p = pendingUploads[d.requestId];
      clearTimeout(p.timer);
      delete pendingUploads[d.requestId];
      if (d.url && isSafeUrl(d.url)) p.resolve(d.url);
      else p.reject(new Error(d.error || 'Unggahan gagal.'));
    }
  });

  /* ---------- Navigasi: pertahankan ?mode=… antar halaman, jangan keluar dari iframe ---------- */
  document.addEventListener('click', function (e) {
    if (e.target === host) return;                       // klik di UI editor
    var target = e.target;
    if (!target || !target.closest) return;

    var field = target.closest('[data-field]');
    if (MODE === 'edit' && field) {
      e.preventDefault();
      e.stopPropagation();
      openModal(field);
      return;
    }

    var a = target.closest('a[href]');
    if (!a) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.hasAttribute('download')) return;

    var url;
    try { url = new URL(a.getAttribute('href'), window.location.href); } catch (err) { return; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;   // mailto:, tel:, dll. dibiarkan

    e.preventDefault();
    if (url.origin !== window.location.origin) {          // tautan luar (WhatsApp, Instagram, dll.)
      window.open(url.href, '_blank', 'noopener');
      return;
    }
    url.searchParams.set('mode', MODE);
    if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) {
      window.location.hash = url.hash;                   // lompat ke bagian di halaman yang sama
      return;
    }
    window.location.assign(url.href);
  }, true);

  /* ---------- Kabari CMS bila halaman sudah "tenang" (semua elemen dari JS sudah dirender) ---------- */
  function sendReady() {
    if (readySent) return;
    readySent = true;
    var fields = [];
    document.querySelectorAll('[data-field]').forEach(function (el) {
      fields.push({ field: el.getAttribute('data-field'), type: typeOf(el), label: labelOf(el) });
    });
    post({ type: 'CMS_READY', page_url: PAGE, mode: MODE, fields: fields });
  }

  function armSettle() {
    if (readySent) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(sendReady, 400);
  }

  /* ---------- Mulai ---------- */
  function start() {
    if (MODE === 'edit') { injectPageStyle(); }
    mountUi();
    scan();

    new MutationObserver(function () {
      scan();
      scheduleReposition();
      armSettle();
    }).observe(document.body, { childList: true, subtree: true });

    window.addEventListener('scroll', scheduleReposition, true);
    window.addEventListener('resize', scheduleReposition);
    window.addEventListener('load', function () { armSettle(); scheduleReposition(); });
    setInterval(scheduleReposition, 500);                // gambar/carousel dapat menggeser layout
    setTimeout(sendReady, 5000);                         // batas atas menunggu
    armSettle();
    reposition();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
