'use strict';

/* ========== KONFIGURASI (ubah di sini) ========== */
const CONFIG = {
  wa: '6281234567890',               // ganti dengan nomor WhatsApp usaha (format 62...)
  address: 'Jl. Raya Condet No.99, Jakarta Timur',
  instagram: 'https://www.instagram.com/ud.gemakreatifdesain',   
  tiktok: 'https://www.tiktok.com/@ud.gemakreatifdesain',        
  googleClientId: 'GANTI_DENGAN_CLIENT_ID.apps.googleusercontent.com' 
};

const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.address);
const GOOGLE_READY = CONFIG.googleClientId.endsWith('.apps.googleusercontent.com') && !CONFIG.googleClientId.startsWith('GANTI');

const WOODS = [
  { id: 'jati',   name: 'Jati',   price: 3500000, color: '#a9743d', desc: 'Sangat awet, tahan rayap dan cuaca, dengan serat yang indah. Cocok untuk pintu utama dan kusen jangka panjang.' },
  { id: 'mahoni', name: 'Mahoni', price: 2200000, color: '#8b3f2b', desc: 'Warna cokelat kemerahan yang hangat, serat halus, kuat dan stabil. Pilihan seimbang antara kualitas dan harga.' },
  { id: 'meranti',name: 'Meranti',price: 1500000, color: '#b4693f', desc: 'Ringan, mudah dikerjakan, dan ekonomis. Cocok untuk pintu dan kusen ruang dalam.' },
  { id: 'kamper', name: 'Kamper', price: 1800000, color: '#c9a066', desc: 'Keras dan tahan serangga. Pilihan populer untuk kusen yang kokoh.' }
];
const PRODUCT = { pintu: ['Pintu', 1], kusen: ['Kusen (Frame)', 0.7] };      
const COND    = { baru: ['Baru', 1], second: ['Second (diperbarui)', 0.75] };

const NAV = [['index.html', 'Beranda', 'home'], ['etalase.html', 'Etalase Kayu', 'etalase'], ['pemesanan.html', 'Pemesanan', 'pemesanan']];

const SUGGEST = [
  ...WOODS.map(w => ({ label: w.name, href: `etalase.html#${w.id}` })),
  { label: 'Pintu Kayu Solid', href: 'etalase.html' },
  { label: 'Kusen (Frame) Kayu Solid', href: 'etalase.html' }
];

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
  const brand = '<span class="brand-t"><b>Gema Kreatif</b><small>Pintu &amp; kusen kayu solid</small></span>';
  const ext = 'target="_blank" rel="noopener"';
  
  $('#header').innerHTML = `
    <div class="topbar">Pintu &amp; Kusen Kayu Solid Berkualitas &middot; <a href="pemesanan.html">hitung pesanan Anda</a></div>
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
          <p>Pintu dan kusen kayu solid Jati, Mahoni, Meranti, dan Kamper.</p>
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
    const fail = () => {
      if (img.hasAttribute('data-logo')) {
        const t = document.createElement('span');
        t.className = 'brand-t';
        t.innerHTML = '<b>Gema Kreatif</b><small>Pintu &amp; kusen kayu solid</small>';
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
const closeModal = () => { const m = modal(); if(m) m.hidden = true; };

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

  let cart = getCart();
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

function openCart() {
  const cart = getCart();
  const container = $('#cartItems');
  const totalEl = $('#cartTotal');
  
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
          <div>
            <strong>Kayu ${esc(item.name)}</strong><br>
            <small>${rp(item.price)} x ${item.qty}</small>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span>${rp(item.price * item.qty)}</span>
            <button onclick="removeFromCart(${index})" style="background:none; border:none; color:red; cursor:pointer;">${ico('trash', 18)}</button>
          </div>
        </div>
      `;
    }).join('');
    
    totalEl.innerHTML = `<div style="display:flex; justify-content:space-between; font-weight:bold; font-size:18px; margin-top:20px; border-top:2px solid #ddd; padding-top:10px;">
      <span>Total:</span>
      <span>${rp(total)}</span>
    </div>`;
    
    $('#checkoutBtn').style.display = 'block';
    $('#checkoutBtn').onclick = () => checkoutWA(cart, total);
  }
  
  $('#cartModal').hidden = false;
}

function removeFromCart(index) {
  let cart = getCart();
  cart.splice(index, 1);
  setCart(cart);
  openCart(); 
}

function checkoutWA(cart, total) {
  // Langsung checkout tanpa memaksa login
  const user = getUser();
  
  const L = [
    '*Pesanan Baru (Via Keranjang) - UD. Gema Kreatif Desain*', '',
    user ? `Nama: ${esc(user.name)}` : 'Status: Tamu (Belum Login)',
    user ? `Kontak: ${esc(user.email || user.phone)}` : '', '',
    '*Rincian Pesanan:*'
  ];
  
  cart.forEach(item => {
    L.push(`- Kayu ${esc(item.name)} (${item.qty} unit) : ${rp(item.price * item.qty)}`);
  });
  
  L.push('', `*Total Estimasi:* ${rp(total)}`);
  L.push('', 'Mohon konfirmasi ketersediaan dan estimasi pengerjaan. Terima kasih.');
  
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(L.join('\n').trim())}`, '_blank', 'noopener');
}

/* ========== LOGIN MEMBER ========== */
function updateAuth() {
  const u = getUser(), b = $('#authBtn');
  if (!b) return;
  const av = document.createElement('span'), pn = document.createElement('span');
  av.className = 'av'; pn.className = 'pn';
  if (u) { av.textContent = (u.name.trim()[0] || 'M').toUpperCase(); pn.textContent = u.name; }
  else { av.innerHTML = ico('user', 16); pn.textContent = 'Login Member'; }
  b.replaceChildren(av, pn);
  b.setAttribute('aria-label', u ? `Akun member ${u.name}` : 'Login Member');
  renderOrder();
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
  } catch { /* token tidak valid */ }
}

/* ========== PENCARIAN ========== */
function initSearch() {
  const q = $('#q'), dd = $('#dd');
  if (!q) return;
  const show = () => {
    const v = q.value.trim().toLowerCase();
    if (v.length < 2) return dd.classList.remove('open');
    const r = SUGGEST.filter(s => s.label.toLowerCase().split(/[^a-z]+/).some(w => w.startsWith(v)));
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
  
  g.innerHTML = WOODS.map(w => `
    <article class="card" id="${w.id}">
      <div class="card-img" style="--c:${w.color}"><img src="img/${w.id}.jpg" alt="Kayu ${w.name}" loading="lazy"><span class="ph">${w.name}</span></div>
      <div class="card-b">
        <h3>Kayu ${w.name}</h3>
        <p>${w.desc}</p>
        <p class="from">Pintu baru mulai ${rp(w.price)}/m²</p>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button class="btn btn-y btn-s" onclick="addToCart('${w.id}')" style="flex:1;">+ Keranjang</button>
          <a class="btn btn-o btn-s" href="pemesanan.html?kayu=${w.id}">Custom</a>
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
  const E = $('#orderForm').elements;
  const w = +E.width.value, h = +E.height.value, q = +E.qty.value;
  if (!(w > 0 && h > 0 && q > 0)) return null;
  const wood = WOODS.find(x => x.id === E.wood.value);
  const area = (w * h) / 10000;                                   
  const normal = Math.round(area * wood.price * PRODUCT[E.product.value][1] * COND[E.cond.value][1] * q);
  
  // Logika diskon dihapus, total = normal
  return { wood, area, w, h, q, normal, total: normal };
}

function renderOrder() {
  if (!$('#orderForm')) return;
  const c = calc(), s = $('#summary'), btn = $('#waBtn');
  if (!c) {
    s.innerHTML = '<p class="muted">Isi ukuran dan jumlah untuk melihat estimasi harga.</p>';
    btn.disabled = true;
    return;
  }
  btn.disabled = false;
  s.innerHTML =
    `<div class="row"><span>Luas per unit</span><span>${c.area.toFixed(2)} m²</span></div>` +
    `<div class="row"><span>Harga Normal</span><span>${rp(c.normal)}</span></div>` +
    `<div class="row total"><span>Total Akhir</span><span>${rp(c.total)}</span></div>`;
}

function sendWA() {
  const c = calc();
  if (!c) return;
  const E = $('#orderForm').elements, u = getUser();
  const L = [
    '*Pesanan Baru - UD. Gema Kreatif Desain*', '',
    `Produk: ${PRODUCT[E.product.value][0]}`,
    `Jenis Kayu: ${c.wood.name}`,
    `Kondisi: ${COND[E.cond.value][0]}`,
    `Ukuran: ${c.w} x ${c.h} cm`,
    `Jumlah: ${c.q}`, '',
    `*Total Akhir: ${rp(c.total)}*`
  ];
  if (u) L.push('', `Member: ${u.name} (${u.phone || u.email})`);
  L.push('', 'Mohon konfirmasi ketersediaan dan estimasi pengerjaan. Terima kasih.');
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(L.join('\n'))}`, '_blank', 'noopener');
}

function initOrder() {
  const f = $('#orderForm');
  if (!f) return;
  f.elements.wood.innerHTML = WOODS.map(w => `<option value="${w.id}">${w.name}</option>`).join('');
  const p = new URLSearchParams(location.search).get('kayu');
  if (WOODS.some(w => w.id === p)) f.elements.wood.value = p;
  f.addEventListener('input', renderOrder);
  $('#waBtn').addEventListener('click', sendWA);
  renderOrder();
}

/* ========== EVENT GLOBAL ========== */
function bindEvents() {
  const drawer = $('#drawer'), scrim = $('#scrim'), burger = $('#burger');
  if (burger) {
    const toggle = open => {
      drawer.classList.toggle('open', open);
      scrim.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', !open);
      burger.setAttribute('aria-expanded', open);
      if (open) $('#dclose').focus();
    };
    burger.addEventListener('click', () => toggle(true));
    $('#dclose').addEventListener('click', () => toggle(false));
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
    if (e.target.closest('.x') || e.target === modal()) closeModal();
  });
  
  document.addEventListener('keydown', e => { 
    if (e.key === 'Escape') { 
      closeModal(); 
      const cModal = $('#cartModal'); if(cModal) cModal.hidden = true; 
      if(drawer) { drawer.classList.remove('open'); scrim.classList.remove('open'); }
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

/* ========== INIT ========== */
renderLayout();
renderEtalase();
setupImageFallbacks();
initSearch();
bindEvents();
initOrder();
updateAuth();
updateCartUI();