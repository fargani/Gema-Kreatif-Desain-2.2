'use strict';

/* ========== KONFIGURASI ========== */
const CONFIG = {
  wa: '6281234567890', // GANTI DENGAN NOMOR ASLI
  address: 'Jl. Raya Condet No.99, Jakarta Timur',
  discount: 0.10
};
const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.address);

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
  { label: 'Pintu Kayu Solid', href: 'pemesanan.html' }, // Diarahkan ke pemesanan agar lebih gampang
  { label: 'Kusen (Frame) Kayu Solid', href: 'pemesanan.html' }
];

const POLICIES = {
  terms:    ['Ketentuan Layanan', 'Pesanan diproses setelah ukuran, jenis kayu, dan kondisi dikonfirmasi melalui WhatsApp. Harga di website adalah estimasi dan dapat berubah sesuai kondisi kayu dan tingkat kesulitan pengerjaan.'],
  privacy:  ['Kebijakan Privasi', 'Nama dan nomor HP Anda hanya digunakan untuk keperluan pemesanan dan keanggotaan. Data login member disimpan di perangkat Anda dan tidak dibagikan ke pihak lain.'],
  refund:   ['Kebijakan Retur Dana', 'Karena dibuat sesuai pesanan, retur dana hanya berlaku jika produk tidak sesuai kesepakatan atau rusak saat diterima. Hubungi kami melalui WhatsApp maksimal 2 hari setelah barang diterima.'],
  shipping: ['Kebijakan Pengiriman', 'Pengiriman tersedia untuk wilayah Jabodetabek dan sekitarnya. Biaya dan estimasi waktu disepakati sebelum pesanan dikirim.']
};

/* ========== UTIL ========== */
const $ = (s, r = document) => r.querySelector(s);
const rp = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const getUser = () => { try { return JSON.parse(localStorage.getItem('gk_member')); } catch { return null; } };
const setUser = u => { try { u ? localStorage.setItem('gk_member', JSON.stringify(u)) : localStorage.removeItem('gk_member'); } catch {} };

/* ========== LAYOUT BERSAMA ========== */
function renderLayout() {
  const page = document.body.dataset.page;
  $('#header').innerHTML = `
    <div class="container bar">
      <a class="logo" href="index.html" aria-label="UD. Gema Kreatif Desain, ke Beranda"><img src="img/logo.png" alt="UD. Gema Kreatif Desain" data-logo></a>
      <div class="search">
        <input id="q" type="search" placeholder="Cari kayu, pintu, kusen" autocomplete="off" aria-label="Cari produk">
        <ul id="dd" class="dd"></ul>
      </div>
      <nav id="nav" aria-label="Menu utama"><ul>
        ${NAV.map(([h, l, p]) => `<li><a href="${h}"${p === page ? ' class="active" aria-current="page"' : ''}>${l}</a></li>`).join('')}
        <li><a href="${MAPS}" target="_blank" rel="noopener">Kontak</a></li>
      </ul></nav>
      <button class="btn btn-s" id="authBtn" type="button"></button>
      <button class="burger" id="burger" type="button" aria-label="Buka menu" aria-expanded="false">&#9776;</button>
    </div>`;
    
  $('#footer').innerHTML = `
    <div class="container">
      <p><strong>UD. Gema Kreatif Desain</strong></p>
      <p>Pintu dan kusen kayu solid: Jati, Mahoni, Meranti, Kamper.</p>
      <p><a href="${MAPS}" target="_blank" rel="noopener">${CONFIG.address}</a></p>
    </div>`;
    
  $('#modal-root').innerHTML = `<div class="modal" hidden><div class="box" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="Tutup">&times;</button><div id="mbody"></div></div></div>`;
}

function setupImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    const fail = () => {
      if (img.hasAttribute('data-logo')) {
        img.replaceWith(Object.assign(document.createElement('span'), { className: 'logo-text', textContent: 'UD. Gema Kreatif Desain' }));
      } else if (img.parentElement) {
        img.parentElement.classList.add('noimg');
      }
    };
    img.addEventListener('error', fail);
    if (img.complete && !img.naturalWidth) fail();
  });
}

/* ========== MODAL ========== */
const modal = () => $('.modal');
function openModal(html) {
  $('#mbody').innerHTML = html;
  modal().hidden = false;
  const f = $('#mbody input, #mbody button');
  if (f) f.focus();
}
function closeModal() { 
  modal().hidden = true; 
  $('#mbody').innerHTML = ''; // Perbaikan: Bersihkan isi modal
}

const loginHTML = `
  <h2>Login Member</h2>
  <p>Masuk untuk mendapat diskon member 10% di setiap pesanan.</p>
  <form id="loginForm" class="stack">
    <label>Nama <input name="name" required minlength="2" autocomplete="name"></label>
    <label>No. HP <input name="phone" type="tel" required pattern="(\\+62|62|0)8[0-9]{8,12}" placeholder="08xxxxxxxxxx" autocomplete="tel" title="Contoh: 081234567890"></label>
    <button class="btn" type="submit">Masuk</button>
  </form>`;

/* ========== LOGIN MEMBER ========== */
function updateAuth() {
  const u = getUser(), b = $('#authBtn');
  if (b) {
    b.textContent = u ? `Keluar (${u.name.split(' ')[0]})` : 'Login Member';
    b.title = u ? 'Klik untuk keluar' : 'Masuk dan dapatkan diskon member 10%';
  }
  renderOrder();
}

/* ========== LOGIN GOOGLE (Google Identity Services) ========== */
let gsiPromise;
const loadGSI = () => gsiPromise ||= new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true; s.onload = ok; s.onerror = fail;
  document.head.appendChild(s);
});

// Membaca isi (payload) ID token Google: nama, email, foto
function parseJwt(token) {
  const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(atob(b64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
  return JSON.parse(json);
}

function hideGoogle() { const b = $('#gbox'); if (b) b.remove(); const o = $('#gor'); if (o) o.remove(); }

async function initGoogleButton() {
  const box = $('#gbox');
  if (!box) return;
  if (!GOOGLE_READY) return hideGoogle();          // Client ID belum diisi: sembunyikan tombol
  try {
    await loadGSI();
    google.accounts.id.initialize({ client_id: CONFIG.googleClientId, callback: onGoogle });
    google.accounts.id.renderButton(box, {
      theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id',
      width: Math.max(200, Math.min(320, $('#mbody').clientWidth))
    });
  } catch { hideGoogle(); }                        // offline / diblokir: tetap bisa login manual
}

function onGoogle(resp) {
  try {
    const p = parseJwt(resp.credential);
    setUser({ name: p.name || p.email, email: p.email, picture: p.picture, via: 'google' });
    closeModal();
    updateAuth();
  } catch { /* token tidak valid: abaikan */ }
}

/* ========== PENCARIAN ========== */
function initSearch() {
  const q = $('#q'), dd = $('#dd');
  if (!q) return;
  
  const show = () => {
    const v = q.value.trim().toLowerCase();
    
    // Perbaikan: Jika kurang dari 2 huruf, sembunyikan & bersihkan
    if (v.length < 2) {
        dd.classList.remove('open');
        dd.innerHTML = '';
        return;
    }
    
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
        <a class="btn btn-o btn-s" href="pemesanan.html?kayu=${w.id}">Pesan ${w.name}</a>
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
  let calcSize;
  
  // Perbaikan Logika: Pintu pakai Luas, Kusen pakai Keliling
  if (E.product.value === 'pintu') {
      calcSize = (w * h) / 10000; // meter persegi
  } else {
      calcSize = ((w * 2) + (h * 2)) / 100; // meter lari (keliling)
  }

  const normal = Math.round(calcSize * wood.price * PRODUCT[E.product.value][1] * COND[E.cond.value][1] * q);
  const member = !!getUser();
  const disc = member ? Math.round(normal * CONFIG.discount) : 0;
  
  return { wood, calcSize, w, h, q, normal, disc, total: normal - disc, member, type: E.product.value };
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
  const unitLabel = c.type === 'pintu' ? 'm²' : 'meter lari';
  
  s.innerHTML =
    `<div class="row"><span>Volume (${unitLabel})</span><span>${c.calcSize.toFixed(2)}</span></div>` +
    `<div class="row"><span>Harga Normal</span><span>${rp(c.normal)}</span></div>` +
    (c.member ? `<div class="row disc"><span>Diskon Member (${CONFIG.discount * 100}%)</span><span>-${rp(c.disc)}</span></div>` : '') +
    `<div class="row total"><span>Total Akhir</span><span>${rp(c.total)}</span></div>` +
    (c.member ? '' : '<p class="muted">Login Member untuk mendapat diskon 10%.</p>');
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
    `Harga Normal: ${rp(c.normal)}`
  ];
  if (c.member) L.push(`Diskon Member (${CONFIG.discount * 100}%): -${rp(c.disc)}`);
  L.push(`*Total Akhir: ${rp(c.total)}*`);
  if (u) L.push('', `Member: ${u.name} (${u.phone})`);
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
  const nav = $('#nav'), burger = $('#burger');
  if (burger) {
      burger.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        burger.setAttribute('aria-expanded', open);
      });
  }

  if ($('#authBtn')) {
      $('#authBtn').addEventListener('click', () => {
        if (getUser()) { setUser(null); updateAuth(); }
        else openModal(loginHTML);
      });
  }

  document.addEventListener('click', e => {
    const pol = e.target.closest('[data-policy]');
    if (pol) { const [t, body] = POLICIES[pol.dataset.policy]; openModal(`<h2>${t}</h2><p>${body}</p>`); }
    if (e.target.closest('.x') || e.target === modal()) closeModal();
  });
  
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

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