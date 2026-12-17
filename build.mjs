/* AnimeBatch — generator situs statis orisinal.
   Membaca data/anime.json lalu menulis seluruh halaman ke dist/.
   Jalankan: npm run build */
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const data = JSON.parse(readFileSync(join(root, 'data/anime.json'), 'utf8'));
const site = data.site;
const anime = data.anime;
const BUILD_DATE = new Date().toISOString().slice(0, 10);

/* ---------- util ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => String(s).toLowerCase().normalize('NFKD')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const byRating = (a, b) => (b.rating || 0) - (a.rating || 0);
const latestEp = (a) => a.episodes.reduce((m, e) => Math.max(m, e.number), 0);
const latestDate = (a) => {
  const ds = a.episodes.map((e) => e.date).filter(Boolean).sort();
  return ds.length ? ds[ds.length - 1] : `${a.year || 2000}-01-01`;
};
const fmtDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('id-ID',
  { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const genreCount = new Map();
for (const a of anime) for (const g of a.genres || []) genreCount.set(g, (genreCount.get(g) || 0) + 1);
const allGenres = [...genreCount.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
const studios = [...new Set(anime.map((a) => a.studio).filter(Boolean))].sort();
const seasons = [...new Map(anime.filter((a) => a.season && a.year)
  .map((a) => [`${a.season} ${a.year}`, { label: `${a.season} ${a.year}`, year: a.year }])).values()]
  .sort((x, y) => y.year - x.year || x.label.localeCompare(y.label));
const seasonCount = new Map();
for (const a of anime) if (a.season && a.year) {
  const k = `${a.season} ${a.year}`;
  seasonCount.set(k, (seasonCount.get(k) || 0) + 1);
}


/* ---------- ikon SVG orisinal (stroke, viewBox 24) ---------- */
const ICON_PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.6-4.6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  moon: '<path d="M20.6 14.2A8.8 8.8 0 0 1 9.8 3.4a8.8 8.8 0 1 0 10.8 10.8Z"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  x: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
  flame: '<path d="M12 21.5c4.2 0 6.8-2.7 6.8-6.3 0-2.9-1.9-5-3.4-6.8C14 6.7 13.1 5 13.1 2.5c-2.9 1.9-4.8 4.5-4.8 7-.9-.7-1.6-1.6-2-2.9C5.1 8.1 4.4 9.9 4.4 12c0 5.6 3.4 9.5 7.6 9.5Z"/><path d="M12 21.5c-1.9 0-3.2-1.3-3.2-3 0-1.4.9-2.4 1.7-3.3.6-.7 1.1-1.4 1.3-2.4 1.6 1.2 3.4 3 3.4 5.7 0 1.7-1.3 3-3.2 3Z"/>',
  play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.2-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z" fill="currentColor" stroke="none"/>',
  bookmark: '<path d="M6.5 3.5h11V21L12 16.8 6.5 21Z"/>',
  check: '<path d="m4.5 12.8 5 5L19.5 6.8"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2"/>',
  shuffle: '<path d="M3.5 6.5h3.2c4.6 0 5.4 11 10 11h3.8M3.5 17.5h3.2c1.7 0 2.9-1.5 4-3.4M13.4 9.9c1-1.9 2.2-3.4 3.3-3.4h3.8"/><path d="m17.6 3.6 3 2.9-3 2.9M17.6 14.6l3 2.9-3 2.9"/>',
  arrowUp: '<path d="M12 19.5v-15M5.5 11 12 4.5 18.5 11"/>',
  chevL: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  chevR: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  chevD: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  facebook: '<path d="M14.2 8.2h2.6V4.6h-2.6a4.4 4.4 0 0 0-4.4 4.4v2.4H7.2v3.4h2.6v6.6h3.6v-6.6h2.6l.5-3.4h-3.1V9a.9.9 0 0 1 .8-.8Z" fill="currentColor" stroke="none"/>',
  xBrand: '<path d="M4.5 4.5l6.1 8.1-5.9 6.9h2.5l4.5-5.3 3.9 5.3h3.9l-6.4-8.6 5.5-6.4h-2.5l-4.1 4.8-3.6-4.8Z" fill="currentColor" stroke="none"/>',
  whatsapp: '<path d="M12 3.6a8.3 8.3 0 0 0-7.1 12.6L3.7 20.4l4.3-1.1A8.3 8.3 0 1 0 12 3.6Z"/><path d="M9.2 8.3c.2-.5.5-.5.8-.5h.6c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.7 2.6l.6-.6c.2-.2.4-.2.6-.1l1.6.8c.4.2.5.4.4.7-.2.9-1 1.6-2 1.5-3.4-.3-6.3-3.2-6.6-6.6-.1-1 .3-1.8.6-2.2Z" fill="currentColor" stroke="none"/>',
  pinterest: '<circle cx="12" cy="12" r="8.8"/><path d="M10.2 20.4 12 13.6M11.4 12.9c.3.3.9.6 1.5.6 1.9 0 3.2-1.7 3.2-3.9 0-1.9-1.4-3.2-3.4-3.2-2.2 0-3.9 1.7-3.9 3.8 0 .9.4 1.7 1 2.1"/>',
};
const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name]}</svg>`;
const starSvg = () =>
  '<svg class="star-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' +
  '<path d="m12 3.1 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.5l6.1-.8Z"/></svg>';
const starIcon = (cls = '') => `<span class="star-ico ${cls}">${starSvg()}</span>`;

function stars(rating) {
  const v = (Number(rating) || 0) / 2;
  let out = '';
  for (let i = 1; i <= 5; i++) {
    const cls = v >= i - 0.25 ? 'full' : v >= i - 0.75 ? 'half' : '';
    out += cls === 'half'
      ? `<span class="st half">${starSvg()}<span class="st-fill">${starSvg()}</span></span>`
      : `<span class="st ${cls}">${starSvg()}</span>`;
  }
  return `<span class="stars" role="img" aria-label="Rating ${Number(rating).toFixed(2)} dari 10">${out}</span>`;
}
const typeCls = (t) => (t === 'Movie' ? 'type-movie' : t === 'OVA' ? 'type-ova' : 'type-tv');

/* Kartu anime. opts.episode: tampilkan baris episode; opts.flame: paksa ikon api. */
function card(a, opts = {}) {
  const badge = a.status === 'Completed'
    ? '<span class="ribbon">COMPLETED</span>'
    : (opts.flame || (a.rating || 0) >= 7.8)
      ? `<span class="flame-badge" title="Sedang hot" aria-label="Sedang hot">${icon('flame')}</span>` : '';
  const epLine = opts.episode
    ? `<div class="card-episode">${a.type === 'Movie' ? 'Movie' : `Episode ${latestEp(a)}`}</div>` : '';
  return `<article class="anime-card">
  <a class="card-poster" href="/anime/${a.slug}/">
    <img src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" loading="lazy">${badge}
    <span class="type-badge ${typeCls(a.type)}">${esc(a.type)}</span>
    <span class="card-overlay"><span class="play-circle" aria-hidden="true">${icon('play')}</span></span>
  </a>
  <h3 class="card-title"><a href="/anime/${a.slug}/">${esc(a.title)}</a></h3>
  ${epLine}
  <div class="card-rating">${stars(a.rating)}<span>${Number(a.rating).toFixed(2)}</span></div>
</article>`;
}

function pagination(base, page, pages) {
  if (pages < 2) return '';
  const url = (p) => (p === 1 ? base : `${base}page/${p}/`);
  let out = '<nav class="pagination" aria-label="Pagination">';
  if (page > 1) out += `<a href="${url(page - 1)}" aria-label="Halaman sebelumnya">${icon('chevL')}</a>`;
  for (let p = 1; p <= pages; p++) {
    out += p === page
      ? `<span class="current" aria-current="page">${p}</span>`
      : `<a href="${url(p)}">${p}</a>`;
  }
  if (page < pages) out += `<a href="${url(page + 1)}" aria-label="Halaman berikutnya">${icon('chevR')}</a>`;
  return out + '</nav>';
}

/* ---------- form filter (widget sidebar & advanced search) ---------- */
function filterForm(id, action) {
  const opts = (vals, all) =>
    `<option value="">${all}</option>` + vals.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  return `<form id="${id}" method="get" action="${action}">
  <div class="filter-grid">
    <label>Genre<select name="genre">${opts(allGenres.map(([g]) => g), 'All Genres')}</select></label>
    <label>Season<select name="season">${opts(seasons.map((s) => s.label), 'All Seasons')}</select></label>
    <label>Studio<select name="studio">${opts(studios, 'All Studios')}</select></label>
    <label>Status<select name="status">${opts(['Ongoing', 'Completed'], 'All Status')}</select></label>
    <label>Type<select name="type">${opts(['TV', 'Movie', 'OVA'], 'All Types')}</select></label>
    <label>Order by<select name="order">
      <option value="">Default</option><option value="rating">Rating tertinggi</option>
      <option value="title">Judul A-Z</option><option value="year">Tahun terbaru</option>
      <option value="episodes">Episode terbanyak</option></select></label>
  </div>
  <button class="btn btn-block" type="submit">Search</button>
</form>`;
}

/* ---------- sidebar ---------- */
const genreLinks = (a) => (a.genres || []).slice(0, 3)
  .map((g) => `<a href="/tag/${slugify(g)}/">${esc(g)}</a>`).join(', ');
function rankList(list) {
  return list.map((a, i) => `<div class="rank-item">
    <span class="rank-num">${i + 1}</span>
    <a class="side-thumb" href="/anime/${a.slug}/"><img class="rank-thumb" src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" loading="lazy"></a>
    <div class="side-text"><div class="mini-title"><a href="/anime/${a.slug}/">${esc(a.title)}</a></div>
    <div class="mini-meta">Genres: ${genreLinks(a)}</div>
    <div class="card-rating">${stars(a.rating)}<span>${Number(a.rating).toFixed(2)}</span></div></div>
  </div>`).join('');
}
function miniList(list, metaFn) {
  return list.map((a) => `<div class="rank-item">
    <a class="side-thumb" href="/anime/${a.slug}/"><img class="mini-thumb" src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" loading="lazy"></a>
    <div class="side-text"><div class="mini-title"><a href="/anime/${a.slug}/">${esc(a.title)}</a></div>
    <div class="mini-meta">${metaFn(a)}</div></div>
  </div>`).join('');
}
function sidebar({ filter = true } = {}) {
  const ongoing = anime.filter((a) => a.status === 'Ongoing').sort(byRating);
  const weekly = ongoing.slice(0, 5);
  const monthly = [...anime].sort((a, b) =>
    (b.rating * Math.log2(b.episodes.length + 1)) - (a.rating * Math.log2(a.episodes.length + 1))).slice(0, 5);
  const allTime = [...anime].sort(byRating).slice(0, 5);
  const newSeries = [...anime].sort((a, b) => (b.year - a.year) || byRating(a, b)).slice(0, 5);
  const movies = anime.filter((a) => a.type === 'Movie').sort(byRating).slice(0, 5);
  return `<aside class="sidebar">
  ${filter ? `<section class="widget"><h3>Filter Search</h3>${filterForm('sidebarFilter', '/advanced-search/')}</section>` : ''}
  <section class="widget" data-tabs><h3>Popular</h3>
    <div class="seg-tabs" role="tablist">
      <button type="button" class="active" data-tab-btn="weekly">Weekly</button>
      <button type="button" data-tab-btn="monthly">Monthly</button>
      <button type="button" data-tab-btn="all">All</button>
    </div>
    <div class="pop-pane active" data-tab-pane="weekly">${rankList(weekly)}</div>
    <div class="pop-pane" data-tab-pane="monthly">${rankList(monthly)}</div>
    <div class="pop-pane" data-tab-pane="all">${rankList(allTime)}</div>
  </section>
  <section class="widget"><h3>Genres</h3><div class="genre-cols">
    ${allGenres.slice(0, 18).map(([g]) => `<a href="/tag/${slugify(g)}/">${esc(g)}</a>`).join('')}
  </div></section>
  <section class="widget"><h3>Ongoing</h3><ul class="text-list">
    ${ongoing.slice(0, 5).map((a) => `<li><a href="/anime/${a.slug}/">${esc(a.title)}</a><span class="ep-tag">Ep ${latestEp(a)}</span></li>`).join('')}
  </ul></section>
  <section class="widget"><h3>New Series</h3>
    ${miniList(newSeries, (a) => `Genres: ${genreLinks(a)}<br>Studio: ${esc(a.studio || '-')}`)}
  </section>
  <section class="widget"><h3>Movies</h3>
    ${miniList(movies, (a) => `Genres: ${genreLinks(a)}<br>${esc(a.year || '')}`)}
  </section>
  <section class="widget"><h3>Seasons</h3><ul class="season-list">
    ${seasons.slice(0, 8).map((s) =>
      `<li><a href="/advanced-search/?season=${encodeURIComponent(s.label)}">${esc(s.label)}</a><span class="count">${seasonCount.get(s.label) || 0}</span></li>`).join('')}
  </ul></section>
</aside>`;
}

/* ---------- kerangka halaman ---------- */
const NAV = [
  ['Home', '/'], ['Anime Lists', '/anime-lists/'], ['Genre Lists', '/genre-lists/'],
  ['Popular', '/popular/'], ['Bookmark', '/bookmark/'], ['Advanced Search', '/advanced-search/'],
  ['Schedule', '/schedule/'], ['Disclaimer', '/disclaimer/'],
];
const NAV_GENRES = ['Action', 'Comedy', 'Fantasy', 'Shounen', 'Supernatural']
  .filter((g) => genreCount.has(g));

function layout({ title, desc, path, main, withSidebar = true, sidebarOpts, jsonLd }) {
  const canonical = site.baseUrl.replace(/\/$/, '') + path;
  const navLinks = NAV.map(([label, href]) => {
    if (label === 'Genre Lists') {
      return `<span class="nav-item"><a href="${href}">${label} ${icon('chevD', 'icon-caret')}</a><span class="nav-sub">${
        NAV_GENRES.map((g) => `<a href="/tag/${slugify(g)}/">${g}</a>`).join('')}</span></span>`;
    }
    return `<a href="${href}">${label}</a>`;
  }).join('');
  const mobileLinks = NAV.map(([label, href]) => `<a href="${href}">${label}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="id" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || site.description)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc || site.description)}">
<meta property="og:url" content="${esc(canonical)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<script>try{var t=localStorage.getItem('ab-theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
<header class="site-header">
  <div class="container header-inner">
    <button class="icon-btn hamburger" id="hamburger" aria-label="Buka menu" aria-expanded="false">${icon('menu')}</button>
    <a class="logo" href="/"><span class="logo-name">${esc(site.name.toLowerCase())}</span><span class="logo-tag">${esc(site.tagline)}</span></a>
    <form class="header-search" id="headerSearch" method="get" action="/search/" role="search">
      <input id="searchInput" type="search" name="q" placeholder="Cari anime…" autocomplete="off" aria-label="Cari anime">
      <button class="search-close" id="searchClose" type="button" aria-label="Tutup pencarian">${icon('x')}</button>
      <button class="search-submit" type="submit" aria-label="Cari">${icon('search')}</button>
      <div class="search-dropdown" id="searchDropdown" role="listbox" aria-label="Saran pencarian"></div>
    </form>
    <div class="header-actions">
      <button class="mode-toggle" id="modeToggle" type="button" aria-label="Aktifkan mode terang" aria-pressed="false"><span class="knob">${icon('sun')}</span></button>
      <button class="icon-btn search-toggle" id="searchToggle" type="button" aria-label="Buka pencarian">${icon('search')}</button>
    </div>
  </div>
  <nav class="mobile-menu" id="mobileMenu" aria-label="Menu mobile">
    ${mobileLinks}
    <a class="surprise-btn" href="/popular/" data-surprise>${icon('shuffle')} Surprise Me!</a>
  </nav>
</header>
<nav class="main-nav" aria-label="Navigasi utama"><div class="container nav-inner">
  ${navLinks}
  <a class="surprise-btn" href="/popular/" data-surprise>${icon('shuffle')} Surprise Me!</a>
</div></nav>
<main class="container page-wrap">
${withSidebar ? `<div class="layout"><div class="main-col">${main}</div>${sidebar(sidebarOpts)}</div>` : main}
</main>
<footer class="site-footer">
  <div class="foot-name">${esc(site.name.toLowerCase())}</div>
  <p>Copyright © ${new Date().getFullYear()} ${esc(site.name)}. ${esc(site.disclaimer)}</p>
  <p><a href="/disclaimer/">Disclaimer</a> · <a href="/anime-lists/">Anime Lists</a> · <a href="/schedule/">Schedule</a> · <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
</footer>
<button class="back-top" id="backTop" type="button" aria-label="Kembali ke atas">${icon('arrowUp')}</button>
<script src="/app.js" defer></script>
</body>
</html>`;
}

/* ---------- blog (artikel orisinal) ---------- */
const topOngoing = anime.filter((a) => a.status === 'Ongoing').sort(byRating);
const posterOf = (titlePart) => (anime.find((a) => a.title.includes(titlePart)) || anime[0]).posterUrl;
const blogPosts = [
  {
    slug: 'nonton-anime-legal-muse-ani-one', category: 'Panduan', date: '2026-12-14',
    title: 'Nonton Anime Legal Gratis: Kenalan dengan Muse Indonesia & Ani-One Indonesia',
    poster: posterOf('Frieren'),
    excerpt: 'Dua kanal YouTube resmi ini menayangkan anime subtitle Indonesia secara legal dan gratis. Ini cara memanfaatkannya tanpa ribet.',
    body: [
      'Banyak yang belum tahu kalau sekarang nonton anime subtitle Indonesia bisa sepenuhnya legal dan gratis. Muse Indonesia dan Ani-One Indonesia adalah kanal YouTube resmi yang memegang lisensi penayangan untuk wilayah Indonesia, lengkap dengan subtitle bahasa Indonesia yang rapi.',
      'Di situs ini, semua episode diputar lewat embed resmi dari kedua kanal tersebut. Artinya, penonton yang kamu berikan langsung tercatat untuk pemegang lisensi, dan kreator aslinya ikut kecipratan dukungan. Tidak ada file video yang kami simpan atau unggah ulang.',
      'Kelebihan lainnya: kualitas video mengikuti standar YouTube, bisa ditonton di HP, tablet, sampai smart TV, dan episode terbaru biasanya tayang tidak lama setelah penayangan di Jepang. Kalau ada episode yang embed-nya dimatikan oleh pemilik video, halaman episode akan menampilkan tombol untuk menonton langsung di YouTube.',
      'Jadi, sebelum mencari situs streaming ilegal yang penuh iklan pop-up, coba dulu katalog di sini. Kemungkinan besar anime yang kamu cari sudah tersedia secara resmi.',
    ],
  },
  {
    slug: 'cara-pakai-bookmark-dan-filter', category: 'Fitur', date: '2026-12-12',
    title: 'Cara Pakai Bookmark dan Filter Search Biar Nggak Kehilangan Anime Favorit',
    poster: posterOf('Re:Zero'),
    excerpt: 'Tandai anime yang sedang kamu ikuti, lalu saring katalog berdasarkan genre, musim, studio, dan status dalam hitungan detik.',
    body: [
      'Katalog yang besar itu enak, tapi gampang bikin lupa judul yang kemarin baru ditonton setengah. Fitur Bookmark di situs ini menyimpan daftar anime favoritmu langsung di browser lewat localStorage, tanpa perlu daftar akun.',
      'Caranya: buka halaman detail anime, tekan tombol Bookmark berwarna biru, dan anime tersebut langsung masuk ke halaman Bookmark. Tekan sekali lagi untuk menghapusnya. Karena tersimpan di browser, daftar ini tetap ada selama kamu tidak menghapus data situs.',
      'Untuk mencari tontonan baru, gunakan Filter Search di sidebar atau halaman Advanced Search. Kamu bisa menyaring berdasarkan genre, season, studio, status ongoing/completed, dan tipe TV atau movie, lalu mengurutkannya dari rating tertinggi sampai episode terbanyak.',
      'Kombinasi keduanya bikin pengalaman nonton jauh lebih rapi: saring, temukan, bookmark, lalu lanjut nonton kapan pun.',
    ],
  },
  {
    slug: 'rekomendasi-anime-ongoing-musim-ini', category: 'Rekomendasi', date: '2026-12-10',
    title: 'Rekomendasi Anime Ongoing Musim Ini yang Sayang Dilewatkan',
    poster: (topOngoing[0] || anime[0]).posterUrl,
    excerpt: 'Dari deretan judul yang sedang tayang, ini beberapa yang ratingnya paling menonjol dan episodenya rutin update tiap minggu.',
    body: [
      'Musim ini katalog kami dipenuhi judul ongoing dari Muse Indonesia dan Ani-One Indonesia. Kalau bingung mau mulai dari mana, patokan paling gampang adalah rating MyAnimeList dan konsistensi update episodenya.',
      `Di posisi teratas ada ${(topOngoing[0] || anime[0]).title} dengan rating ${Number((topOngoing[0] || anime[0]).rating).toFixed(2)}. Ceritanya solid, produksinya rapi, dan episode barunya selalu ditunggu tiap minggu.`,
      'Selain itu, deretan Hot Series Update di beranda selalu menampilkan judul ongoing paling populer saat ini, jadi kamu bisa langsung lompat ke episode terbaru tanpa perlu scroll jauh.',
      'Jangan lupa cek halaman Schedule untuk melihat jadwal tayang per hari, lengkap dengan jam rilisnya. Dengan begitu kamu tahu persis kapan episode berikutnya muncul.',
    ],
  },
  {
    slug: 'anime-action-rating-tertinggi', category: 'Rekomendasi', date: '2026-12-08',
    title: 'Deretan Anime Action dengan Rating Tertinggi di Katalog',
    poster: posterOf('Hunter x Hunter'),
    excerpt: 'Buat yang cari adegan pertarungan seru dan cerita yang nggak kalah kuat, ini pilihan action terbaik yang bisa langsung ditonton.',
    body: [
      'Genre Action adalah yang paling ramai di katalog kami, dan kualitasnya juga nggak main-main. Beberapa judul di daftar ini bahkan masuk jajaran anime dengan rating tertinggi sepanjang masa di MyAnimeList.',
      'Ada kisah petualangan panjang dengan sistem kekuatan yang dibangun perlahan, ada juga seri yang langsung tancap gas sejak episode pertama. Semuanya tersedia lengkap lewat embed resmi, jadi kamu bisa maraton tanpa jeda iklan yang mengganggu.',
      'Kalau mau eksplorasi lebih jauh, buka arsip genre Action lewat menu Genre Lists. Di sana semua judul action terdaftar rapi dan bisa diurutkan lewat Advanced Search berdasarkan rating.',
      'Siapkan camilan, karena sekali mulai, seri-seri ini susah banget buat berhenti di tengah jalan.',
    ],
  },
  {
    slug: 'film-shinchan-nostalgia', category: 'Info', date: '2026-12-05',
    title: 'Nostalgia Bareng Film Layar Lebar Crayon Shin-chan',
    poster: (anime.find((a) => a.type === 'Movie') || anime[0]).posterUrl,
    excerpt: 'Tiga film Shin-chan klasik kini bisa ditonton resmi dengan subtitle Indonesia. Cocok buat tontonan santai bareng keluarga.',
    body: [
      'Siapa yang masa kecilnya ditemani Shin-chan di Minggu pagi? Kabar baiknya, beberapa film layar lebar Crayon Shin-chan kini tersedia resmi di katalog kami lewat kanal Ani-One Indonesia.',
      'Film-film ini bukan cuma lucu, tapi juga punya cerita yang hangat soal keluarga dan persahabatan. Beberapa di antaranya bahkan sering disebut sebagai film Shin-chan terbaik yang pernah dibuat.',
      'Karena formatnya movie, kamu bisa menontonnya sekali duduk tanpa perlu menunggu episode berikutnya. Buka widget Movies di sidebar atau saring tipe Movie di Advanced Search untuk menemukan semuanya.',
      'Ajak adik atau keponakan sekalian, biar nostalgia-nya makin terasa.',
    ],
  },
  {
    slug: 'tips-maraton-anime-completed', category: 'Panduan', date: '2026-12-02',
    title: 'Tips Maraton Anime Completed: Sekali Duduk Sampai Tamat',
    poster: posterOf('Gintama'),
    excerpt: 'Anime yang sudah tamat itu enak buat maraton karena nggak perlu menunggu. Ini cara memilih dan mengatur ritmenya.',
    body: [
      'Tidak ada yang lebih memuaskan daripada menamatkan satu seri penuh dalam sekali maraton. Anime berstatus Completed di katalog kami ditandai pita merah di pojok poster, jadi gampang dikenali.',
      'Untuk maraton akhir pekan, pilih seri 12 episode yang ratingnya di atas 8. Durasi totalnya sekitar empat jam, pas untuk satu sesi nonton santai. Kalau punya waktu lebih panjang, seri 24 episode bisa dibagi dua hari.',
      'Gunakan filter Status: Completed di Advanced Search, lalu urutkan berdasarkan rating tertinggi. Dari situ kamu tinggal pilih genre yang lagi pengin ditonton.',
      'Terakhir, jangan lupa istirahat dan minum air. Maraton itu seru, tapi mata dan badan tetap perlu dijaga.',
    ],
  },
];
function blogCard(post) {
  return `<article class="blog-card">
  <a class="blog-thumb" href="/blog/${post.slug}/">
    <img src="${esc(post.poster)}" alt="Ilustrasi artikel ${esc(post.title)}" loading="lazy">
    <span class="blog-cat">${esc(post.category)}</span>
  </a>
  <h3 class="blog-title"><a href="/blog/${post.slug}/">${esc(post.title)}</a></h3>
  <p class="blog-excerpt">${esc(post.excerpt)}</p>
  <div class="blog-meta">Admin - ${fmtDate(post.date)}</div>
</article>`;
}

/* ---------- penulisan file ---------- */
const written = [];
function writePage(path, html) {
  const file = join(dist, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  written.push(path || '/');
}
function writeFile(rel, content) {
  const file = join(dist, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/* ---------- beranda ---------- */
const latestSorted = [...anime].sort((a, b) =>
  latestDate(b).localeCompare(latestDate(a)) || byRating(a, b));
const LATEST_PER_PAGE = 10;
const latestPages = Math.ceil(latestSorted.length / LATEST_PER_PAGE);

function heroSlider() {
  const slides = [...anime].sort(byRating).slice(0, 5);
  return `<section class="hero" id="heroSlider" aria-label="Anime unggulan">
  ${slides.map((a, i) => `<div class="hero-slide${i === 0 ? ' active' : ''}">
    <a class="hero-poster-link" href="/anime/${a.slug}/"><img class="hero-poster" src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" ${i ? 'loading="lazy"' : ''}></a>
    <div class="hero-body">
      <h2 class="hero-title"><a href="/anime/${a.slug}/">${esc(a.title)}</a></h2>
      <div class="hero-meta">${starIcon()} ${Number(a.rating).toFixed(2)} • ${esc(a.type)} • ${esc(a.year)}</div>
      <div class="hero-genres">${(a.genres || []).map((g) => `<a href="/tag/${slugify(g)}/">${esc(g)}</a>`).join(', ')}</div>
      <p class="hero-synopsis">${esc(a.synopsis)}</p>
      <a class="hero-btn" href="/anime/${a.slug}/">${icon('play')} Tonton Sekarang</a>
    </div>
  </div>`).join('')}
  <button class="hero-arrow hero-prev" type="button" aria-label="Slide sebelumnya">${icon('chevL')}</button>
  <button class="hero-arrow hero-next" type="button" aria-label="Slide berikutnya">${icon('chevR')}</button>
  <div class="hero-dots">${slides.map((_, i) =>
    `<button type="button" class="${i === 0 ? 'active' : ''}" aria-label="Ke slide ${i + 1}"></button>`).join('')}</div>
</section>`;
}
function latestPanel(page) {
  const slice = latestSorted.slice((page - 1) * LATEST_PER_PAGE, page * LATEST_PER_PAGE);
  return `<section class="panel">
  <div class="section-head"><h2>Latest Release</h2></div>
  <div class="card-grid">${slice.map((a) => card(a, { episode: true })).join('')}</div>
  ${pagination('/', page, latestPages)}
</section>`;
}
function homeMain() {
  const hot = topOngoing.slice(0, 10);
  const action = anime.filter((a) => (a.genres || []).includes('Action')).sort(byRating).slice(0, 10);
  const recGenres = ['Comedy', 'Romance', 'Super Power'].filter((g) => genreCount.get(g) >= 4);
  return `${heroSlider()}
<section class="panel">
  <div class="section-head"><h2>Hot Series Update</h2></div>
  <div class="card-row">${hot.map((a) => card(a, { flame: true })).join('')}</div>
</section>
${latestPanel(1)}
<section class="panel">
  <div class="section-head"><h2>Action Anime</h2><a class="view-all" href="/tag/action/">VIEW ALL ${icon('chevR')}</a></div>
  <div class="card-row">${action.map((a) => card(a)).join('')}</div>
</section>
<section class="panel" data-tabs>
  <div class="section-head"><h2>Recommendation</h2>
    <div class="tab-pills">${recGenres.map((g, i) =>
      `<button type="button" class="${i === 0 ? 'active' : ''}" data-tab-btn="${slugify(g)}">${esc(g)}</button>`).join('')}</div>
  </div>
  ${recGenres.map((g, i) => `<div class="rec-grid rec-pane${i === 0 ? ' active' : ''}" data-tab-pane="${slugify(g)}">${
    anime.filter((a) => (a.genres || []).includes(g)).sort(byRating).slice(0, 4).map((a) => card(a)).join('')
  }</div>`).join('')}
</section>
<section class="panel">
  <div class="section-head"><h2>Latest Blog</h2><a class="view-all" href="/blog/">VIEW ALL ${icon('chevR')}</a></div>
  <div class="blog-grid">${blogPosts.map(blogCard).join('')}</div>
</section>`;
}

/* ---------- detail & episode ---------- */
function shareRow(a) {
  const url = encodeURIComponent(`${site.baseUrl.replace(/\/$/, '')}/anime/${a.slug}/`);
  const text = encodeURIComponent(`Nonton ${a.title} subtitle Indonesia`);
  return `<div class="share-row">
  <a class="share-btn share-fb" href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener">${icon('facebook')} Facebook</a>
  <a class="share-btn share-x" href="https://twitter.com/intent/tweet?url=${url}&text=${text}" target="_blank" rel="noopener">${icon('xBrand')} Twitter</a>
  <a class="share-btn share-wa" href="https://wa.me/?text=${text}%20${url}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a>
  <a class="share-btn share-pin" href="https://pinterest.com/pin/create/button/?url=${url}&description=${text}" target="_blank" rel="noopener">${icon('pinterest')} Pinterest</a>
</div>`;
}
function episodeButtons(a, current) {
  return `<div class="episode-grid">${[...a.episodes].sort((x, y) => x.number - y.number).map((e) =>
    `<a href="/anime/${a.slug}/episode-${e.number}/"${e.number === current ? ' class="current" aria-current="page"' : ''}>${
      a.type === 'Movie' ? 'Movie' : `Episode ${e.number}`}</a>`).join('')}</div>`;
}
function detailMain(a) {
  const isMovie = a.type === 'Movie';
  const heading = isMovie ? a.title : `${a.title} Episode ${latestEp(a)}`;
  const alt = [a.titleId, a.titleEnglish, a.titleJapanese].filter(Boolean)
    .filter((t, i, arr) => t !== a.title && arr.indexOf(t) === i).join(' · ');
  const info = [
    ['Status', a.status], ['Studio', a.studio || '-'], ['Released', a.year || '-'],
    ['Duration', a.duration || '-'], ['Season', a.season ? `${a.season} ${a.year}` : '-'],
    ['Type', a.type], ['Episodes', a.totalEpisodes || a.episodes.length],
    ['Sumber', a.channel], ['Posted', fmtDate(BUILD_DATE)], ['Updated', fmtDate(latestDate(a) > BUILD_DATE ? BUILD_DATE : latestDate(a))],
  ];
  return `<section class="detail-banner">
  <img class="banner-bg" src="${esc(a.posterUrl)}" alt="" aria-hidden="true">
  <div class="detail-banner-inner">
    <img class="detail-poster" src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}">
    <h1 class="detail-title">${esc(heading)}</h1>
    ${shareRow(a)}
  </div>
</section>
<section class="panel">
  ${alt ? `<p class="alt-title">${esc(alt)}</p>` : ''}
  <ul class="info-list">${info.map(([k, v]) => `<li><span><b>${k}:</b> ${esc(v)}</span></li>`).join('')}</ul>
  <div class="genre-chips">${(a.genres || []).map((g) => `<a href="/tag/${slugify(g)}/">${esc(g)}</a>`).join('')}</div>
  <div class="score-box">
    <div class="score-num">${Number(a.rating).toFixed(2)} <small>/ 10</small></div>
    <div>${stars(a.rating)}<div class="score-title">${esc(a.title)}</div></div>
  </div>
  <button class="btn bookmark-btn" id="bookmarkBtn" type="button" data-slug="${esc(a.slug)}" aria-pressed="false">${icon('bookmark')} Bookmark</button>
  <div class="synopsis"><h2>Synopsis</h2><p>${esc(a.synopsis)}</p></div>
</section>
<section class="panel episode-section">
  <h2>${isMovie ? 'Tonton Film' : 'Daftar Episode'}</h2>
  <p style="color:var(--muted);margin-bottom:14px">Episode diputar melalui embed resmi YouTube dari kanal ${esc(a.channel)}. Pilih episode di bawah ini untuk mulai menonton.</p>
  ${episodeButtons(a)}
</section>`;
}
function episodeMain(a, ep) {
  const eps = [...a.episodes].sort((x, y) => x.number - y.number);
  const idx = eps.findIndex((e) => e.number === ep.number);
  const prev = eps[idx - 1], next = eps[idx + 1];
  const label = a.type === 'Movie' ? 'Movie' : `Episode ${ep.number}`;
  const player = ep.embeddable === false
    ? `<div class="player-wrap"><div class="player-fallback"><div>
        <p>Embed untuk episode ini dimatikan oleh pemilik video di YouTube.</p>
        <a class="btn" href="https://www.youtube.com/watch?v=${esc(ep.youtubeId)}" target="_blank" rel="noopener">${icon('play')} Tonton di YouTube</a>
      </div></div></div>`
    : `<div class="player-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${esc(ep.youtubeId)}?rel=0"
        title="${esc(a.title)} ${label}" loading="lazy" allowfullscreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
  return `<section class="panel">
  <h1 class="page-title">${esc(a.title)} ${label}</h1>
  <p class="page-sub">Sumber resmi: ${esc(a.channel)} • ${esc(a.type)} • ${esc(a.year)} • ${starIcon('star-inline')} ${Number(a.rating).toFixed(2)}</p>
  ${player}
  <div class="ep-nav">
    ${prev ? `<a href="/anime/${a.slug}/episode-${prev.number}/">${icon('chevL')} Episode ${prev.number}</a>` : '<span></span>'}
    <span class="spacer"></span>
    <a href="/anime/${a.slug}/">Semua Episode</a>
    <span class="spacer"></span>
    ${next ? `<a href="/anime/${a.slug}/episode-${next.number}/">Episode ${next.number} ${icon('chevR')}</a>` : '<span></span>'}
  </div>
  <div class="synopsis"><h2>Sinopsis</h2><p>${esc(a.synopsis)}</p></div>
</section>
<section class="panel episode-section">
  <h2>Daftar Episode</h2>
  ${episodeButtons(a, ep.number)}
</section>`;
}

/* ---------- halaman lain ---------- */
function animeListsMain() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');
  const groups = new Map(letters.map((l) => [l, []]));
  for (const a of [...anime].sort((x, y) => x.title.localeCompare(y.title))) {
    const first = a.title.trim().charAt(0).toUpperCase();
    groups.get(/[A-Z]/.test(first) ? first : '#').push(a);
  }
  return `<section class="panel">
  <h1 class="page-title">Anime Lists</h1>
  <p class="page-sub">Semua ${anime.length} judul di katalog, urut abjad.</p>
  <div class="alpha-row">${letters.map((l) => groups.get(l).length
    ? `<a href="#huruf-${l === '#' ? 'lain' : l.toLowerCase()}">${l}</a>` : `<span aria-disabled="true">${l}</span>`).join('')}</div>
  ${letters.filter((l) => groups.get(l).length).map((l) => `<div class="alpha-group" id="huruf-${l === '#' ? 'lain' : l.toLowerCase()}">
    <h2>${l}</h2><ul>${groups.get(l).map((a) =>
      `<li><a href="/anime/${a.slug}/">${esc(a.title)}</a><span class="meta">${esc(a.type)} • ${esc(a.year)}</span></li>`).join('')}</ul>
  </div>`).join('')}
</section>`;
}
function scheduleMain() {
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const panels = days.map((day) => {
    const list = anime.filter((a) => a.scheduleDay === day).sort(byRating);
    if (!list.length) return '';
    return `<section class="panel">
      <div class="section-head"><h2>${day}</h2></div>
      <div class="card-grid">${list.map((a) => card(a, { episode: true }).replace(
        '</article>', `${a.scheduleTime ? `<div><span class="schedule-time">${icon('clock')} ${esc(a.scheduleTime)} WIB</span></div>` : ''}</article>`)).join('')}</div>
    </section>`;
  }).join('');
  return `<section class="panel"><h1 class="page-title">Schedule</h1>
  <p class="page-sub">Jadwal rilis episode anime ongoing per hari (WIB), mengikuti kanal resmi Muse Indonesia / Ani-One Indonesia.</p></section>${panels}`;
}
function genreListsMain() {
  return `<section class="panel">
  <h1 class="page-title">Genre Lists</h1>
  <p class="page-sub">Jelajahi katalog berdasarkan genre favoritmu.</p>
  <div class="genre-big-grid">${allGenres.map(([g, n]) =>
    `<a class="genre-big" href="/tag/${slugify(g)}/"><span>${esc(g)}</span><span class="count">${n}</span></a>`).join('')}</div>
</section>`;
}
function disclaimerMain() {
  return `<section class="panel article-body">
  <h1 class="page-title">Disclaimer</h1>
  <p>${esc(site.name)} adalah situs katalog anime pribadi yang dibuat untuk memudahkan penonton Indonesia menemukan anime subtitle Indonesia yang tayang secara legal.</p>
  <h2>Sumber Konten</h2>
  <p>Seluruh episode di situs ini diputar melalui embed resmi YouTube dari kanal Muse Indonesia dan Ani-One Indonesia. Kami tidak menyimpan, mengunggah ulang, membagikan, atau menyediakan unduhan berkas video apa pun di server kami. Hak cipta atas anime, poster, dan materi promosi lainnya sepenuhnya milik pemegang lisensi dan studio masing-masing. Poster dan data judul merujuk pada MyAnimeList.</p>
  <h2>Tidak Berafiliasi</h2>
  <p>Situs ini tidak berafiliasi dengan Themesia, MyAnimeList, Muse Communication, Ani-One, YouTube, maupun studio anime mana pun. Nama dan merek yang disebutkan adalah milik pemiliknya masing-masing dan hanya digunakan untuk keperluan identifikasi.</p>
  <h2>Penghapusan Konten</h2>
  <p>Apabila Anda adalah pemegang hak dan keberatan atas tautan atau embed yang tampil di situs ini, silakan hubungi kami di <a href="mailto:${esc(site.email)}">${esc(site.email)}</a> dan kami akan menindaklanjutinya secepatnya.</p>
  <h2>Tautan Eksternal</h2>
  <p>Situs ini memuat tautan ke layanan pihak ketiga. Kami tidak bertanggung jawab atas isi, kebijakan privasi, maupun ketersediaan layanan tersebut.</p>
</section>`;
}

/* ---------- generate ---------- */
if (existsSync(dist)) rmSync(dist, { recursive: true });
mkdirSync(dist, { recursive: true });
copyFileSync(join(root, 'src/styles.css'), join(dist, 'styles.css'));
copyFileSync(join(root, 'src/app.js'), join(dist, 'app.js'));
copyFileSync(join(root, 'src/favicon.svg'), join(dist, 'favicon.svg'));

writePage('', layout({
  title: `${site.name} - ${site.tagline}`,
  desc: site.description, path: '/', main: homeMain(),
}));
for (let p = 2; p <= latestPages; p++) {
  writePage(`page/${p}`, layout({
    title: `Latest Release - Halaman ${p} | ${site.name}`,
    desc: `Rilisan anime terbaru subtitle Indonesia, halaman ${p}.`,
    path: `/page/${p}/`, main: latestPanel(p),
  }));
}

for (const a of anime) {
  writePage(`anime/${a.slug}`, layout({
    title: `${a.title} Subtitle Indonesia | ${site.name}`,
    desc: (a.synopsis || '').slice(0, 155),
    path: `/anime/${a.slug}/`, main: detailMain(a),
    jsonLd: {
      '@context': 'https://schema.org', '@type': a.type === 'Movie' ? 'Movie' : 'TVSeries',
      name: a.title, image: a.posterUrl, genre: a.genres,
      aggregateRating: { '@type': 'AggregateRating', ratingValue: a.rating, bestRating: 10 },
    },
  }));
  for (const ep of a.episodes) {
    const label = a.type === 'Movie' ? 'Movie' : `Episode ${ep.number}`;
    writePage(`anime/${a.slug}/episode-${ep.number}`, layout({
      title: `${a.title} ${label} Subtitle Indonesia | ${site.name}`,
      desc: `Tonton ${a.title} ${label} subtitle Indonesia lewat embed resmi ${a.channel}.`,
      path: `/anime/${a.slug}/episode-${ep.number}/`, main: episodeMain(a, ep),
    }));
  }
}

writePage('anime-lists', layout({
  title: `Anime Lists | ${site.name}`, desc: 'Daftar semua anime di katalog, urut abjad A-Z.',
  path: '/anime-lists/', main: animeListsMain(),
}));
writePage('genre-lists', layout({
  title: `Genre Lists | ${site.name}`, desc: 'Jelajahi anime berdasarkan genre.',
  path: '/genre-lists/', main: genreListsMain(),
}));
const GENRE_PER_PAGE = 20;
for (const [genre] of allGenres) {
  const list = anime.filter((a) => (a.genres || []).includes(genre)).sort(byRating);
  const pages = Math.ceil(list.length / GENRE_PER_PAGE);
  for (let p = 1; p <= pages; p++) {
    const slice = list.slice((p - 1) * GENRE_PER_PAGE, p * GENRE_PER_PAGE);
    writePage(p === 1 ? `tag/${slugify(genre)}` : `tag/${slugify(genre)}/page/${p}`, layout({
      title: `Anime Genre ${genre}${p > 1 ? ` - Halaman ${p}` : ''} | ${site.name}`,
      desc: `Daftar anime genre ${genre} subtitle Indonesia dengan rating tertinggi.`,
      path: p === 1 ? `/tag/${slugify(genre)}/` : `/tag/${slugify(genre)}/page/${p}/`,
      main: `<section class="panel">
        <div class="section-head"><h1>${esc(genre)} Anime</h1></div>
        <div class="card-grid">${slice.map((a) => card(a)).join('')}</div>
        ${pagination(`/tag/${slugify(genre)}/`, p, pages)}
      </section>`,
    }));
  }
}
writePage('popular', layout({
  title: `Popular Anime | ${site.name}`, desc: 'Anime dengan rating tertinggi di katalog.',
  path: '/popular/',
  main: `<section class="panel"><div class="section-head"><h1>Popular Anime</h1></div>
    <div class="card-grid">${[...anime].sort(byRating).slice(0, 20).map((a) => card(a)).join('')}</div></section>`,
}));
writePage('bookmark', layout({
  title: `Bookmark | ${site.name}`, desc: 'Daftar anime yang kamu tandai.',
  path: '/bookmark/',
  main: `<section class="panel"><div class="section-head"><h1>Bookmark</h1></div>
    <div id="bookmarkResults"></div>
    <div class="empty-state" id="bookmarkEmpty">
      <div class="empty-icon" aria-hidden="true">${icon('bookmark', 'icon-empty')}</div>
      <h2>Your bookmark is empty</h2>
      <p>Belum ada anime yang kamu tandai. Jelajahi katalog dan tekan tombol Bookmark di halaman detail anime favoritmu.</p>
      <a class="btn" href="/anime-lists/">Browse Anime</a>
    </div></section>`,
}));
writePage('advanced-search', layout({
  title: `Advanced Search | ${site.name}`, desc: 'Saring anime berdasarkan genre, season, studio, status, dan tipe.',
  path: '/advanced-search/', sidebarOpts: { filter: false },
  main: `<section class="panel"><h1 class="page-title">Advanced Search</h1>
    <p class="page-sub" id="advancedCount">Memuat katalog…</p>
    ${filterForm('advancedForm', '/advanced-search/')}
  </section>
  <section class="panel"><div id="advancedResults"><p style="color:var(--muted)">Memuat hasil…</p></div></section>`,
}));
writePage('search', layout({
  title: `Pencarian | ${site.name}`, desc: 'Hasil pencarian anime.',
  path: '/search/',
  main: `<section class="panel"><h1 class="page-title" id="searchTitle">Pencarian</h1>
    <p class="page-sub" id="searchCount"></p>
    <div id="searchResults"><p style="color:var(--muted)">Memuat hasil…</p></div></section>`,
}));
writePage('schedule', layout({
  title: `Schedule | ${site.name}`, desc: 'Jadwal rilis episode anime ongoing per hari.',
  path: '/schedule/', main: scheduleMain(),
}));
writePage('disclaimer', layout({
  title: `Disclaimer | ${site.name}`, desc: 'Disclaimer dan sumber konten situs ini.',
  path: '/disclaimer/', main: disclaimerMain(),
}));
writePage('blog', layout({
  title: `Blog | ${site.name}`, desc: 'Panduan, rekomendasi, dan info seputar anime legal subtitle Indonesia.',
  path: '/blog/',
  main: `<section class="panel"><div class="section-head"><h1>Latest Blog</h1></div>
    <div class="blog-grid">${blogPosts.map(blogCard).join('')}</div></section>`,
}));
for (const post of blogPosts) {
  writePage(`blog/${post.slug}`, layout({
    title: `${post.title} | ${site.name}`, desc: post.excerpt,
    path: `/blog/${post.slug}/`,
    main: `<article class="panel article-body">
      <h1 class="page-title">${esc(post.title)}</h1>
      <p class="page-sub">Admin - ${fmtDate(post.date)} • ${esc(post.category)}</p>
      <div class="article-hero"><img src="${esc(post.poster)}" alt="Ilustrasi artikel ${esc(post.title)}"></div>
      ${post.body.map((p) => `<p>${esc(p)}</p>`).join('')}
      <p><a class="back-link" href="/blog/">${icon('chevL')} Kembali ke Blog</a></p>
    </article>`,
  }));
}
writeFile('404.html', layout({
  title: `404 - Halaman Tidak Ditemukan | ${site.name}`, desc: 'Halaman yang kamu cari tidak ditemukan.',
  path: '/404.html',
  main: `<section class="panel"><div class="empty-state">
    <div class="empty-icon" aria-hidden="true">404</div>
    <h2>Halaman tidak ditemukan</h2>
    <p>Mungkin tautannya sudah berubah atau halamannya sudah dihapus.</p>
    <a class="btn" href="/">Kembali ke Beranda</a>
  </div></section>`,
}));

/* ---------- indeks pencarian, sitemap, robots ---------- */
const searchIndex = anime.map((a) => ({
  slug: a.slug, title: a.title, titleId: a.titleId, titleEnglish: a.titleEnglish,
  altTitle: a.altTitle, titleJapanese: a.titleJapanese, posterUrl: a.posterUrl,
  rating: a.rating, type: a.type, status: a.status, year: a.year, season: a.season,
  studio: a.studio, genres: a.genres, channel: a.channel,
  episodeCount: a.episodes.length, latestEpisode: latestEp(a),
}));
writeFile('search-index.json', JSON.stringify(searchIndex));
const base = site.baseUrl.replace(/\/$/, '');
writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${written.map((p) => `  <url><loc>${base}${p === '/' ? '/' : `/${p}/`}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFile('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);

const totalEps = anime.reduce((n, a) => n + a.episodes.length, 0);
console.log(`Build selesai: ${written.length + 1} halaman HTML, ${anime.length} judul, ${totalEps} episode.`);
