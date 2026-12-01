'use strict';

/* ========== KONFIGURASI (ubah di sini) ========== */
const CONFIG = {
  wa: '6281111111111',
  address: 'Jl. Raya Condet No.99, Jakarta Timur',
  instagram: 'https://www.instagram.com/ud.gemakreatifdesain',
  tiktok: 'https://www.tiktok.com/@ud.gemakreatifdesain',
  googleClientId: 'GANTI_DENGAN_CLIENT_ID.apps.googleusercontent.com'
};

const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.address);
const GOOGLE_READY = CONFIG.googleClientId.endsWith('.apps.googleusercontent.com') && !CONFIG.googleClientId.startsWith('GANTI');

let WOODS = [];
let SUGGEST = [];

/* ===== Ambil data produk (dukung array & format CMS {produk:[...]}) ===== */
async function loadProducts() {
  const paths = ['data/produk.json', 'produk.json'];
  let lastErr;
  for (const p of paths) {
    try {
      const r = await fetch(p, { cache: 'no-store' });
      if (!r.ok) throw new Error(`${p}: ${r.status}`);
      return await r.json();
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Gagal memuat data');
}

async function fetchData() {
  try {
    const data = await loadProducts();
    WOODS = Array.isArray(data) ? data : (Array.isArray(data?.produk) ? data.produk : []);
    SUGGEST = [
      ...WOODS.map(w => ({ label: w.name, href: `etalase.html#${w.id}` })),
      { label: 'Pintu Kayu', href: 'etalase.html' },
      { label: 'Kusen (Frame) Kayu', href: 'etalase.html' }
    ];
  } catch (error) {
    console.error('Gagal mengambil data produk:', error);
  } finally {
    // Selalu jalankan agar form & tombol tetap terpasang walau data gagal
    renderEtalase();
    initOrder();
    updateAuth();
  }
}

const PRODUCT = { pintu: ['Pintu', 1], kusen: ['Kusen (Frame)', 0.7] };
const COND    = { baru: ['Baru', 1], second: ['Second (diperbarui)', 0.75] };

/* ===== ONGKIR ===== */
const SHIP = {
  dekat: ['Dekat (dalam kota)', 100000],
  jauh:  ['Jauh (luar kota)',   300000]
};

/* ===== METODE PEMBAYARAN ===== */
const PAY = [
  { name: 'BCA',     img: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg' },
  { name: 'BRI',     img: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/BRI_2025_%28with_full_name%29.svg' },
  { name: 'Mandiri', img: 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg' }
];

const NAV = [['index.html', 'Beranda', 'home'], ['etalase.html', 'Etalase Kayu', 'etalase'], ['pemesanan.html', 'Pemesanan', 'pemesanan']];

const POLICIES = {
  terms:    ['Ketentuan Layanan', 'Pesanan diproses setelah ukuran, jenis kayu, dan kondisi dikonfirmasi melalui WhatsApp. Harga di website adalah estimasi dan dapat berubah sesuai kondisi kayu dan tingkat kesulitan pengerjaan.'],
  privacy:  ['Kebijakan Privasi', 'Nama dan nomor HP (atau nama dan email jika masuk dengan Google) hanya digunakan untuk keperluan pemesanan dan keanggotaan. Data login member disimpan di perangkat Anda dan tidak dibagikan ke pihak lain.'],
  refund:   ['Kebijakan Retur Dana', 'Karena dibuat sesuai pesanan, retur dana hanya berlaku jika produk tidak sesuai kesepakatan atau rusak saat diterima. Hubungi kami melalui WhatsApp maksimal 2 hari setelah barang diterima.'],
  shipping: ['Kebijakan Pengiriman', 'Pengiriman tersedia untuk wilayah Jabodetabek dan sekitarnya. Biaya dan estimasi waktu disepakati sebelum pesanan dikirim.']
};

/* ========== UTIL ========== */
const $ = (s, r = document) => r.querySelector(s);
const rp = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const getUser = () => { try { return JSON.parse(localStorage.getItem('gk_member')); } catch { return null; } };
const setUser = u => { try { u ? localStorage.setItem('gk_member', JSON.stringify(u)) : localStorage.removeItem('gk_member'); } catch {} };
const getCart = () => { try { return JSON.parse(localStorage.getItem('gk_cart')) || []; } catch { return []; } };
const setCart = c => { try { localStorage.setItem('gk_cart', JSON.stringify(c)); updateCartUI(); } catch {} };

/* ========== IKON & HELPER ========== */
const ICON = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  wa: '<path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.5z"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  tt: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.3 2.4 1.9 4 4.5 4.2"/>'
};
const ico = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ========== LAYOUT BERSAMA ========== */
function renderLayout() {
  const page = document.body.dataset.page;
  const brand = '<span class="brand-t"><b>Gema Kreatif</b><small>Pintu &amp; kusen kayu</small></span>';
  const ext = 'target="_blank" rel="noopener"';

  $('#header').innerHTML = `
    <div class="topbar">Pintu &amp; Kusen Kayu Berkualitas &middot; <a href="pemesanan.html">hitung pesanan Anda</a></div>
    <div class="container bar">
      <button class="icon-btn" id="burger" type="button" aria-label="Buka menu" aria-expanded="false" aria-controls="drawer">${ico('menu', 24)}</button>
      <a class="brand" href="index.html" aria-label="UD. Gema Kreatif Desain, ke Beranda"><img src="img/logo.png" alt="UD. Gema Kreatif Desain" data-logo></a>
      <div class="search">
        ${ico('search')}
        <input id="q" type="search" placeholder="Cari kayu, pintu, atau kusen" autocomplete="off" aria-label="Cari produk">
        <ul id="dd" class="dd"></ul>
      </div>
      <button class="icon-btn" id="cartBtn" type="button" aria-label="Buka keranjang" style="position:relative;">
        ${ico('cart', 22)}
        <span id="cartBadge" style="position:absolute;top:0;right:0;background:#e53e3e;color:#fff;font-size:10px;font-weight:bold;padding:2px 6px;border-radius:99px;display:none;">0</span>
      </button>
      <button class="pill" id="authBtn" type="button"></button>
    </div>`;

  $('#footer').innerHTML = `
    <div class="container">
      <div class="fgrid">
        <div class="fbrand">${brand}
          <p>Pintu dan kusen kayu Jati, Mahoni, Meranti, dan Kamper.</p>
          <a class="addr" href="${MAPS}" ${ext}>${ico('pin')}<span>${CONFIG.address}</span></a>
        </div>
        <div><h4>Navigasi</h4><ul>
          ${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}
          <li><a href="${MAPS}" ${ext}>Kontak &amp; lokasi</a></li>
        </ul></div>
        <div><h4>Informasi</h4><ul>
          ${Object.entries(POLICIES).map(([k, [t]]) => `<li><button type="button" data-policy="${k}">${t}</button></li>`).join('')}
        </ul></div>
        <div><h4>Hubungi kami</h4><ul>
          <li><a href="https://wa.me/${CONFIG.wa}" ${ext}>${ico('wa')}WhatsApp</a></li>
          <li><a href="${CONFIG.instagram}" ${ext}>${ico('ig')}Instagram</a></li>
          <li><a href="${CONFIG.tiktok}" ${ext}>${ico('tt')}TikTok</a></li>
        </ul></div>
        <div class="fpay">
          <h4>Pembayaran</h4>
          <div class="pay-logos">
            ${PAY.map(p => `
              <span class="pay-logo" title="${esc(p.name)}" role="img" aria-label="Pembayaran ${esc(p.name)}">
                <img src="${esc(p.img)}" alt="Logo ${esc(p.name)}" loading="lazy" 
                     onerror="this.closest('.pay-logo').classList.add('no-img')">
                <span class="pay-logo-txt">${esc(p.name)}</span>
              </span>
            `).join('')}
          </div>
          <p class="pay-note">Instruksi pembayaran dikirim via WhatsApp setelah pesanan dikonfirmasi.</p>
        </div>
      </div>
      <div class="fbot"><span>&copy; ${new Date().getFullYear()} UD. Gema Kreatif Desain. Semua hak dilindungi.</span></div>
    </div>`;

  $('#modal-root').innerHTML = `
    <div class="scrim" id="scrim"></div>
    <aside class="drawer" id="drawer" aria-label="Menu utama" aria-hidden="true">
      <div class="drawer-h">${brand}<button class="icon-btn" id="dclose" type="button" aria-label="Tutup menu">${ico('close', 22)}</button></div>
      <nav>
        ${NAV.map(([h, l, p]) => `<a href="${h}"${p === page ? ' aria-current="page"' : ''}>${l}</a>`).join('')}
        <a href="${MAPS}" ${ext}>Kontak</a>
      </nav>
    </aside>

    <div class="modal" id="cartModal" hidden>
      <div class="box" style="max-width:600px;">
        <button class="x" type="button" aria-label="Tutup keranjang" onclick="document.getElementById('cartModal').hidden=true">&times;</button>
        <h2>Keranjang Belanja</h2>
        <div id="cartItems" class="cart-items"></div>
        <div id="cartTotal" class="cart-total"></div>
        <button class="btn btn-y btn-block" id="checkoutBtn" style="margin-top:20px;">Checkout via WhatsApp</button>
      </div>
    </div>

    <div class="modal" hidden><div class="box" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="Tutup">&times;</button><div id="mbody"></div></div></div>`;
}

function setupImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    if (img.dataset.fb) return;
    img.dataset.fb = '1';
    const fail = () => {
      if (img.hasAttribute('data-logo')) {
        const t = document.createElement('span');
        t.className = 'brand-t';
        t.innerHTML = '<b>Gema Kreatif</b><small>Pintu &amp; kusen kayu</small>';
        img.replaceWith(t);
      } else if (img.parentElement) {
        img.parentElement.classList.add('noimg');
      }
    };
    img.addEventListener('error', fail);
    if (img.complete && !img.naturalWidth) fail();
  });
}

/* ========== MODAL UMUM ========== */
const modal = () => $('.modal:not(#cartModal)');
function openModal(html) {
  $('#mbody').innerHTML = html;
  modal().hidden = false;
  const f = $('#mbody input, #mbody button');
  if (f) f.focus();
}
const closeModal = () => { const m = modal(); if (m) m.hidden = true; };

const loginHTML = `
  <h2>Login Member</h2>
  <p>Masuk untuk menyimpan profil Anda (opsional).</p>
  <div id="gbox" class="gbox"></div>
  <p class="or" id="gor">atau isi manual</p>
  <form id="loginForm" class="stack">
    <label>Nama <input name="name" required minlength="2" autocomplete="name"></label>
    <label>No. HP <input name="phone" type="tel" required pattern="(\\+62|62|0)8[0-9]{8,12}" placeholder="08xxxxxxxxxx" autocomplete="tel" title="Contoh: 081234567890"></label>
    <button class="btn" type="submit">Masuk</button>
  </form>`;

/* ========== LOGIKA KERANJANG ========== */
function addToCart(woodId) {
  const wood = WOODS.find(w => w.id === woodId);
  if (!wood) return;
  const cart = getCart();
  const existing = cart.find(item => item.id === woodId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: wood.id, name: wood.name, price: wood.price, qty: 1 });
  }
  setCart(cart);
  alert(`Berhasil menambahkan ${wood.name} ke keranjang!`);
}

function updateCartUI() {
  const cart = getCart();
  const badge = $('#cartBadge');
  if (!badge) return;
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  if (totalQty > 0) {
    badge.textContent = totalQty;
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

function changeQty(index, delta) {
  const cart = getCart();
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  setCart(cart);
  openCart();
}

function openCart() {
  const cart = getCart();
  const container = $('#cartItems');
  const totalEl = $('#cartTotal');

  if (!container || !totalEl) return;

  if (cart.length === 0) {
    container.innerHTML = '<p style="text-align:center; padding:20px; color:#666;">Keranjang Anda masih kosong.</p>';
    totalEl.innerHTML = '';
    $('#checkoutBtn').style.display = 'none';
  } else {
    let total = 0;
    container.innerHTML = cart.map((item, index) => {
      total += item.price * item.qty;
      return `
        <div class="cart-item">
          <div class="ci-info">
            <strong>Kayu ${esc(item.name)}</strong>
            <small>${rp(item.price)} / unit</small>
          </div>
          <div class="ci-controls">
            <button class="qty-btn" type="button" aria-label="Kurangi ${esc(item.name)}" onclick="changeQty(${index}, -1)">&minus;</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" type="button" aria-label="Tambah ${esc(item.name)}" onclick="changeQty(${index}, 1)">+</button>
            <span class="ci-subtotal">${rp(item.price * item.qty)}</span>
            <button class="ci-remove" type="button" aria-label="Hapus ${esc(item.name)}" onclick="removeFromCart(${index})">${ico('trash', 16)}</button>
          </div>
        </div>
      `;
    }).join('');

    totalEl.innerHTML = `<div style="display:flex; justify-content:space-between; font-weight:bold; font-size:18px; margin-top:20px; border-top:2px #ddd; padding-top:10px;">
      <span>Total:</span>
      <span>${rp(total)}</span>
    </div>`;

    $('#checkoutBtn').style.display = 'block';
    $('#checkoutBtn').onclick = () => checkoutWA(cart, total);
  }
  $('#cartModal').hidden = false;
}

function removeFromCart(index) {
  const cart = getCart();
  cart.splice(index, 1);
  setCart(cart);
  openCart();
}

function checkoutWA(cart, total) {
  const user = getUser();
  const L = [
    '*Pesanan Baru (Via Keranjang) - UD. Gema Kreatif Desain*', '',
    user ? `Nama: ${user.name}` : 'Status: Tamu (Belum Login)',
    user ? `Kontak: ${user.phone || user.email || '-'}` : '', '',
    '*Rincian Pesanan:*'
  ];
  cart.forEach(item => {
    L.push(`- Kayu ${item.name} (${item.qty} unit) : ${rp(item.price * item.qty)}`);
  });
  L.push('', `*Total Estimasi:* ${rp(total)}`);
  L.push('', 'Mohon konfirmasi ketersediaan dan estimasi pengerjaan. Terima kasih.');
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(L.join('\n').trim())}`, '_blank', 'noopener');
}

/* ========== LOGIN MEMBER ========== */
function prefillCustomer() {
  const f = $('#orderForm');
  if (!f) return;
  const u = getUser();
  if (!u) return;
  const E = f.elements;
  if (E.custName && !E.custName.value) E.custName.value = u.name || '';
  if (E.custPhone && !E.custPhone.value && u.phone) E.custPhone.value = u.phone;
}

function updateAuth() {
  const u = getUser(), b = $('#authBtn');
  if (!b) return;
  const av = document.createElement('span'), pn = document.createElement('span');
  av.className = 'av'; pn.className = 'pn';
  if (u) { av.textContent = (u.name.trim()[0] || 'M').toUpperCase(); pn.textContent = u.name; }
  else { av.innerHTML = ico('user', 16); pn.textContent = 'Login Member'; }
  b.replaceChildren(av, pn);
  b.setAttribute('aria-label', u ? `Akun member ${u.name}` : 'Login Member');
  if (typeof prefillCustomer === 'function') prefillCustomer();
  if (typeof renderOrder === 'function') renderOrder();
}

/* ========== LOGIN GOOGLE ========== */
let gsiPromise;
const loadGSI = () => gsiPromise ||= new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true; s.onload = ok; s.onerror = fail;
  document.head.appendChild(s);
});

function parseJwt(token) {
  const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(atob(b64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
  return JSON.parse(json);
}

function hideGoogle() { const b = $('#gbox'); if (b) b.remove(); const o = $('#gor'); if (o) o.remove(); }

async function initGoogleButton() {
  const box = $('#gbox');
  if (!box) return;
  if (!GOOGLE_READY) return hideGoogle();
  try {
    await loadGSI();
    google.accounts.id.initialize({ client_id: CONFIG.googleClientId, callback: onGoogle });
    google.accounts.id.renderButton(box, {
      theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id',
      width: Math.max(200, Math.min(320, $('#mbody').clientWidth))
    });
  } catch { hideGoogle(); }
}

function onGoogle(resp) {
  try {
    const p = parseJwt(resp.credential);
    setUser({ name: p.name || p.email, email: p.email, picture: p.picture, via: 'google' });
    closeModal();
    updateAuth();
  } catch {}
}

/* ========== PENCARIAN ========== */
function initSearch() {
  const q = $('#q'), dd = $('#dd');
  if (!q) return;
  const show = () => {
    const v = q.value.trim().toLowerCase();
    if (v.length < 2) return dd.classList.remove('open');
    const r = SUGGEST.filter(s => s.label.toLowerCase().includes(v));
    dd.innerHTML = r.length
      ? r.map(s => `<li><a href="${s.href}">${s.label}</a></li>`).join('')
      : '<li class="none">Produk tidak ditemukan</li>';
    dd.classList.add('open');
  };
  q.addEventListener('input', show);
  q.addEventListener('focus', show);
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape') dd.classList.remove('open');
    if (e.key === 'Enter') {
      e.preventDefault();
      const a = dd.classList.contains('open') && $('#dd a');
      location.href = a ? a.getAttribute('href') : 'etalase.html';
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) dd.classList.remove('open'); });
}

/* ========== ETALASE ========== */
function renderEtalase() {
  const g = $('#grid');
  if (!g) return;

  if (!WOODS.length) {
    g.innerHTML = '<p class="muted">Data produk belum tersedia. Pastikan file <code>data/produk.json</code> (atau <code>produk.json</code>) ada dan buka halaman melalui server (mis. Live Server).</p>';
    return;
  }

  g.innerHTML = WOODS.map(w => `
    <article class="card" id="${esc(w.id)}">
      <div class="card-img" style="--c:${esc(w.color)}">
        <img src="img/${esc(w.id)}.jpg" alt="Kayu ${esc(w.name)}" loading="lazy" onerror="this.parentElement.classList.add('noimg')">
        <span class="ph">${esc(w.name)}</span>
      </div>
      <div class="card-b">
        <h3>Kayu ${esc(w.name)}</h3>
        <p>${esc(w.desc)}</p>
        <p class="from">Pintu baru mulai ${rp(w.price)}/m²</p>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button class="btn btn-y btn-s" onclick="addToCart('${esc(w.id)}')" style="flex:1;">+ Keranjang</button>
          <a class="btn btn-o btn-s" href="pemesanan.html?kayu=${encodeURIComponent(w.id)}">Custom</a>
        </div>
      </div>
    </article>`).join('');

  const hl = () => {
    document.querySelectorAll('.card.hit').forEach(c => c.classList.remove('hit'));
    const t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.classList.contains('card')) { t.classList.add('hit'); t.scrollIntoView({ block: 'center' }); }
  };
  hl();
  addEventListener('hashchange', hl);
}

/* ========== KALKULATOR PEMESANAN ========== */
function calc() {
  const f = $('#orderForm');
  if (!f) return null;
  const E = f.elements;
  const w = +E.width.value, h = +E.height.value, q = +E.qty.value;
  if (!(w > 0 && h > 0 && q > 0)) return null;
  if (!WOODS.length) return null;
  const wood = WOODS.find(x => x.id === E.wood.value);
  if (!wood) return null;

  const area = (w * h) / 10000;
  const normal = Math.round(area * wood.price * PRODUCT[E.product.value][1] * COND[E.cond.value][1] * q);
  const shipKey = (E.ship && E.ship.value) || 'dekat';
  const shipLabel = (SHIP[shipKey] || SHIP.dekat)[0];
  const shipFee   = (SHIP[shipKey] || SHIP.dekat)[1];
  return {
    wood, area, w, h, q, normal, shipLabel, shipFee, total: normal + shipFee,
    productLabel: PRODUCT[E.product.value][0],
    condLabel: COND[E.cond.value][0]
  };
}

function renderOrder() {
  const f = $('#orderForm');
  if (!f) return;
  const s = $('#summary'), btn = $('#waBtn');

  if (!WOODS.length) {
    if (s) s.innerHTML = '<p class="muted">Data produk belum tersedia. Muat ulang halaman atau jalankan melalui Live Server.</p>';
    if (btn) btn.disabled = true;
    return;
  }

  const c = calc();
  if (!c) {
    if (s) s.innerHTML = '<p class="muted">Isi ukuran dan jumlah untuk melihat estimasi harga.</p>';
    if (btn) btn.disabled = true;
    return;
  }

  if (btn) btn.disabled = false;
  if (s) {
    s.innerHTML =
      `<div class="row"><span>Produk</span><span>${esc(c.productLabel)}</span></div>` +
      `<div class="row"><span>Kayu</span><span>${esc(c.wood.name)}</span></div>` +
      `<div class="row"><span>Kondisi</span><span>${esc(c.condLabel)}</span></div>` +
      `<div class="row"><span>Ukuran</span><span>${c.w} × ${c.h} cm</span></div>` +
      `<div class="row"><span>Jumlah</span><span>${c.q} unit</span></div>` +
      `<div class="row"><span>Luas per unit</span><span>${c.area.toFixed(2)} m²</span></div>` +
      `<div class="row"><span>Harga Normal</span><span>${rp(c.normal)}</span></div>` +
      `<div class="row"><span>Ongkir (${esc(c.shipLabel)})</span><span>${rp(c.shipFee)}</span></div>` +
      `<div class="row total"><span>Total Akhir</span><span>${rp(c.total)}</span></div>`;
  }
}

function sendWA() {
  const c = calc();
  if (!c) return;
  const E = $('#orderForm').elements;
  const u = getUser();

  const name  = (E.custName?.value || '').trim() || (u?.name || '');
  const phone = (E.custPhone?.value || '').trim() || (u?.phone || '');
  const email = u?.email || '';

  if (!name) { alert('Mohon isi Nama Pemesan terlebih dahulu.'); E.custName?.focus(); return; }
  if (!phone && !email) { alert('Mohon isi No. HP/WhatsApp terlebih dahulu.'); E.custPhone?.focus(); return; }

  const contact = phone || email;
  const L = [
    '*Pesanan Baru - UD. Gema Kreatif Desain*', '',
    `Nama: ${name}`,
    `Kontak: ${contact}`, '',
    `Produk: ${c.productLabel}`,
    `Jenis Kayu: ${c.wood.name}`,
    `Kondisi: ${c.condLabel}`,
    `Ukuran: ${c.w} x ${c.h} cm`,
    `Jumlah: ${c.q} unit`,
    `Ongkir (${c.shipLabel}): ${rp(c.shipFee)}`, '',
    `*Total Akhir: ${rp(c.total)}*`, '',
    'Mohon konfirmasi ketersediaan dan estimasi pengerjaan. Terima kasih.'
  ];
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(L.join('\n'))}`, '_blank', 'noopener');
}

function initOrder() {
  const f = $('#orderForm');
  if (!f) return;
  const E = f.elements;

  if (WOODS.length) {
    E.wood.innerHTML = WOODS.map(w => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('');
    const p = new URLSearchParams(location.search).get('kayu');
    if (WOODS.some(w => w.id === p)) E.wood.value = p;
  } else {
    E.wood.innerHTML = '<option value="">(data belum tersedia)</option>';
  }

  // Hindari listener ganda
  if (!f.dataset.bound) {
    f.dataset.bound = '1';
    f.addEventListener('input', renderOrder);
    f.addEventListener('change', renderOrder);
    if ($('#waBtn')) $('#waBtn').addEventListener('click', sendWA);
  }

  prefillCustomer();
  renderOrder();
}

/* ========== EVENT GLOBAL ========== */
function bindEvents() {
  const drawer = $('#drawer'), scrim = $('#scrim'), burger = $('#burger'), dclose = $('#dclose');

  if (burger && drawer && scrim) {
    const toggle = open => {
      drawer.classList.toggle('open', open);
      scrim.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', !open);
      burger.setAttribute('aria-expanded', open);
      if (open && dclose) dclose.focus();
    };
    burger.addEventListener('click', () => toggle(true));
    if (dclose) dclose.addEventListener('click', () => toggle(false));
    scrim.addEventListener('click', () => toggle(false));
    drawer.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  }

  if ($('#cartBtn')) $('#cartBtn').addEventListener('click', openCart);

  if ($('#authBtn')) {
    $('#authBtn').addEventListener('click', () => {
      const u = getUser();
      if (!u) { openModal(loginHTML); initGoogleButton(); return; }
      openModal(`<h2>Akun member</h2><p>${esc(u.name)}${u.email ? ' &middot; ' + esc(u.email) : ''}</p><div class="stack"><button class="btn" type="button" data-logout>Keluar</button></div>`);
    });
  }

  document.addEventListener('click', e => {
    const pol = e.target.closest('[data-policy]');
    if (pol) { const [t, body] = POLICIES[pol.dataset.policy]; openModal(`<h2>${t}</h2><p>${body}</p>`); }
    if (e.target.closest('[data-logout]')) {
      setUser(null);
      if (window.google) google.accounts.id.disableAutoSelect();
      closeModal();
      updateAuth();
    }
    if (e.target.id === 'cartModal') e.target.hidden = true; // klik backdrop keranjang
    if (e.target.closest('.x') || e.target === modal()) closeModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      const cModal = $('#cartModal'); if (cModal) cModal.hidden = true;
      if (drawer && scrim) { drawer.classList.remove('open'); scrim.classList.remove('open'); }
    }
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'loginForm') return;
    e.preventDefault();
    const d = new FormData(e.target);
    setUser({ name: d.get('name').trim(), phone: d.get('phone').trim() });
    closeModal();
    updateAuth();
  });
}

/* ========== HERO CAROUSEL ========== */
function initHeroCarousel() {
  const root = document.getElementById('heroCarousel');
  if (!root) return;
  const track  = root.querySelector('.hc-track');
  const slides = Array.from(root.querySelectorAll('.hc-slide'));
  const dotsBox = root.querySelector('.hc-dots');
  const prevBtn = root.querySelector('.hc-prev');
  const nextBtn = root.querySelector('.hc-next');
  if (!track || !slides.length || !dotsBox) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, timer = null;

  slides.forEach((_, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hc-dot';
    b.setAttribute('aria-label', `Gambar ${idx + 1}`);
    b.addEventListener('click', () => go(idx, true));
    dotsBox.appendChild(b);
  });
  const dots = Array.from(dotsBox.children);

  function go(n, userClick) {
    i = (n + slides.length) % slides.length;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.forEach((d, k) => d.classList.toggle('active', k === i));
    if (userClick) restart();
  }
  function start() {
    if (reduce) return;
    stop();
    timer = setInterval(() => go(i + 1), 5000);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function restart() { start(); }

  if (nextBtn) nextBtn.addEventListener('click', () => go(i + 1, true));
  if (prevBtn) prevBtn.addEventListener('click', () => go(i - 1, true));

  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);

  root.tabIndex = 0;
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); go(i - 1, true); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1, true); }
  });

  go(0);
  start();
}

/* ========== INIT ========== */
renderLayout();
setupImageFallbacks();
initSearch();
bindEvents();
updateCartUI();
initHeroCarousel();
fetchData();