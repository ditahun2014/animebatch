/* AnimeBatch — skrip klien orisinal: tema, slider, live search,
   tab, bookmark, surprise me, advanced search & hasil pencarian. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };

  /* ---------- Mode gelap/terang (gelap default) ---------- */
  var toggle = $('#modeToggle');
  function syncToggle() {
    if (!toggle) return;
    var dark = document.documentElement.getAttribute('data-theme') !== 'light';
    toggle.querySelector('.knob').textContent = dark ? '☀' : '☾';
    toggle.setAttribute('aria-label', dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    toggle.setAttribute('aria-pressed', String(!dark));
  }
  syncToggle();
  if (toggle) toggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ab-theme', next); } catch (e) {}
    syncToggle();
  });

  /* ---------- Menu mobile & search mengembang ---------- */
  var burger = $('#hamburger'), menu = $('#mobileMenu');
  if (burger && menu) burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  var searchBox = $('#headerSearch'), searchInput = $('#searchInput');
  var searchToggle = $('#searchToggle'), searchClose = $('#searchClose');
  if (searchToggle && searchBox) searchToggle.addEventListener('click', function () {
    searchBox.classList.add('open');
    if (searchInput) searchInput.focus();
  });
  if (searchClose && searchBox) searchClose.addEventListener('click', function () {
    searchBox.classList.remove('open');
    hideDropdown();
  });

  /* ---------- Indeks pencarian ---------- */
  var indexPromise = null;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch('/search-index.json')
        .then(function (r) { return r.json(); })
        .catch(function () { return []; });
    }
    return indexPromise;
  }

  /* ---------- Live search / autocomplete ---------- */
  var dropdown = $('#searchDropdown');
  function hideDropdown() { if (dropdown) { dropdown.classList.remove('open'); dropdown.innerHTML = ''; } }
  function matches(item, q) {
    var hay = [item.title, item.titleId, item.titleEnglish, item.altTitle, item.titleJapanese]
      .filter(Boolean).join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }
  if (searchInput && dropdown) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim();
      if (q.length < 2) { hideDropdown(); return; }
      loadIndex().then(function (items) {
        if (searchInput.value.trim() !== q) return;
        var hits = items.filter(function (it) { return matches(it, q); }).slice(0, 7);
        dropdown.innerHTML = hits.length
          ? hits.map(function (it) {
              return '<a href="/anime/' + it.slug + '/"><img src="' + esc(it.posterUrl) + '" alt="" loading="lazy">' +
                '<span><span class="sd-title">' + esc(it.title) + '</span><br>' +
                '<span class="sd-meta">' + esc(it.type) + ' • ' + esc(it.status) + ' • ★ ' + Number(it.rating).toFixed(2) + '</span><br>' +
                '<span class="sd-genres">' + esc((it.genres || []).join(', ')) + '</span></span></a>';
            }).join('')
          : '<div class="sd-empty">Tidak ada hasil untuk “' + esc(q) + '”.</div>';
        dropdown.classList.add('open');
      });
    });
    searchInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { hideDropdown(); searchInput.blur(); }
      if (ev.key === 'ArrowDown') {
        var first = dropdown.querySelector('a');
        if (first) { ev.preventDefault(); first.focus(); }
      }
    });
    dropdown.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { hideDropdown(); searchInput.focus(); }
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        var links = $$('a', dropdown);
        var i = links.indexOf(document.activeElement);
        var next = ev.key === 'ArrowDown' ? links[i + 1] : links[i - 1];
        if (next) { ev.preventDefault(); next.focus(); }
        else if (ev.key === 'ArrowUp') { ev.preventDefault(); searchInput.focus(); }
      }
    });
    document.addEventListener('click', function (ev) {
      if (!searchBox.contains(ev.target)) hideDropdown();
    });
  }

  /* ---------- Surprise Me ---------- */
  $$('[data-surprise]').forEach(function (el) {
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      loadIndex().then(function (items) {
        if (!items.length) { location.href = '/popular/'; return; }
        var pick = items[Math.floor(Math.random() * items.length)];
        location.href = '/anime/' + pick.slug + '/';
      });
    });
  });

  /* ---------- Hero slider ---------- */
  var hero = $('#heroSlider');
  if (hero) {
    var slides = $$('.hero-slide', hero), dots = $$('.hero-dots button', hero);
    var cur = 0, timer = null;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.classList.toggle('active', j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle('active', j === cur); });
    }
    function play() {
      if (reduced || slides.length < 2) return;
      stop();
      timer = setInterval(function () { show(cur + 1); }, 5000);
    }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    dots.forEach(function (d, j) { d.addEventListener('click', function () { show(j); play(); }); });
    var prev = $('.hero-prev', hero), next = $('.hero-next', hero);
    if (prev) prev.addEventListener('click', function () { show(cur - 1); play(); });
    if (next) next.addEventListener('click', function () { show(cur + 1); play(); });
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', play);
    var touchX = null;
    hero.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 45) { show(cur + (dx < 0 ? 1 : -1)); play(); }
      touchX = null;
    }, { passive: true });
    play();
  }

  /* ---------- Tab generik (rekomendasi & popular) ---------- */
  $$('[data-tabs]').forEach(function (wrap) {
    var btns = $$('[data-tab-btn]', wrap), panes = $$('[data-tab-pane]', wrap);
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        panes.forEach(function (p) {
          p.classList.toggle('active', p.getAttribute('data-tab-pane') === btn.getAttribute('data-tab-btn'));
        });
      });
    });
  });

  /* ---------- Bookmark (localStorage) ---------- */
  var BM_KEY = 'ab-bookmarks';
  function getBookmarks() {
    try { return JSON.parse(localStorage.getItem(BM_KEY)) || []; } catch (e) { return []; }
  }
  function setBookmarks(list) {
    try { localStorage.setItem(BM_KEY, JSON.stringify(list)); } catch (e) {}
  }
  var bmBtn = $('#bookmarkBtn');
  if (bmBtn) {
    var slug = bmBtn.getAttribute('data-slug');
    function syncBm() {
      var saved = getBookmarks().indexOf(slug) !== -1;
      bmBtn.classList.toggle('saved', saved);
      bmBtn.textContent = saved ? '✓ Bookmarked' : '🔖 Bookmark';
      bmBtn.setAttribute('aria-pressed', String(saved));
    }
    syncBm();
    bmBtn.addEventListener('click', function () {
      var list = getBookmarks();
      var i = list.indexOf(slug);
      if (i === -1) list.push(slug); else list.splice(i, 1);
      setBookmarks(list);
      syncBm();
    });
  }

  /* ---------- Render kartu di sisi klien ---------- */
  function stars(rating) {
    var v = (Number(rating) || 0) / 2, out = '';
    for (var i = 1; i <= 5; i++) {
      var cls = v >= i - 0.25 ? 'full' : (v >= i - 0.75 ? 'half' : '');
      out += '<span class="st ' + cls + '">★</span>';
    }
    return '<span class="stars" aria-hidden="true">' + out + '</span>';
  }
  function cardHtml(it) {
    var typeCls = it.type === 'Movie' ? 'type-movie' : (it.type === 'OVA' ? 'type-ova' : 'type-tv');
    var badge = it.status === 'Completed'
      ? '<span class="ribbon">COMPLETED</span>'
      : (it.rating >= 7.8 ? '<span class="flame-badge" title="Sedang hot">🔥</span>' : '');
    var ep = it.type === 'Movie' ? 'Movie' : 'Episode ' + it.latestEpisode;
    return '<article class="anime-card"><a class="card-poster" href="/anime/' + it.slug + '/">' +
      '<img src="' + esc(it.posterUrl) + '" alt="Poster ' + esc(it.title) + '" loading="lazy">' + badge +
      '<span class="type-badge ' + typeCls + '">' + esc(it.type) + '</span>' +
      '<span class="card-overlay"><span class="play-circle">▶</span></span></a>' +
      '<h3 class="card-title"><a href="/anime/' + it.slug + '/">' + esc(it.title) + '</a></h3>' +
      '<div class="card-episode">' + ep + '</div>' +
      '<div class="card-rating">' + stars(it.rating) + '<span>' + Number(it.rating).toFixed(2) + '</span></div></article>';
  }

  /* ---------- Halaman bookmark ---------- */
  var bmWrap = $('#bookmarkResults');
  if (bmWrap) {
    var saved = getBookmarks();
    if (saved.length) {
      loadIndex().then(function (items) {
        var bySlug = {};
        items.forEach(function (it) { bySlug[it.slug] = it; });
        var found = saved.map(function (s) { return bySlug[s]; }).filter(Boolean);
        if (!found.length) return;
        $('#bookmarkEmpty').style.display = 'none';
        bmWrap.innerHTML = '<div class="card-grid">' + found.map(cardHtml).join('') + '</div>';
      });
    }
  }

  /* ---------- Advanced search & halaman hasil ---------- */
  var advForm = $('#advancedForm'), advResults = $('#advancedResults');
  var searchResults = $('#searchResults');
  function renderPaged(wrap, items, page) {
    var per = 20, pages = Math.max(1, Math.ceil(items.length / per));
    page = Math.min(Math.max(1, page || 1), pages);
    var slice = items.slice((page - 1) * per, page * per);
    var html = items.length
      ? '<div class="card-grid">' + slice.map(cardHtml).join('') + '</div>'
      : '<p style="color:var(--muted)">Tidak ada anime yang cocok dengan filter tersebut. Coba longgarkan filternya.</p>';
    if (pages > 1) {
      html += '<nav class="pagination" aria-label="Pagination hasil">';
      if (page > 1) html += '<a href="#" data-page="' + (page - 1) + '" aria-label="Sebelumnya">‹</a>';
      for (var p = 1; p <= pages; p++) {
        html += p === page
          ? '<span class="current" aria-current="page">' + p + '</span>'
          : '<a href="#" data-page="' + p + '">' + p + '</a>';
      }
      if (page < pages) html += '<a href="#" data-page="' + (page + 1) + '" aria-label="Berikutnya">›</a>';
      html += '</nav>';
    }
    wrap.innerHTML = html;
    $$('[data-page]', wrap).forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        renderPaged(wrap, items, Number(a.getAttribute('data-page')));
        wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }
  function applyFilters(items, f) {
    var out = items.filter(function (it) {
      if (f.genre && (it.genres || []).indexOf(f.genre) === -1) return false;
      if (f.season && (it.season + ' ' + it.year) !== f.season) return false;
      if (f.studio && it.studio !== f.studio) return false;
      if (f.status && it.status !== f.status) return false;
      if (f.type && it.type !== f.type) return false;
      if (f.q && !matches(it, f.q)) return false;
      return true;
    });
    switch (f.order) {
      case 'rating': out.sort(function (a, b) { return b.rating - a.rating; }); break;
      case 'title': out.sort(function (a, b) { return a.title.localeCompare(b.title); }); break;
      case 'year': out.sort(function (a, b) { return b.year - a.year || b.rating - a.rating; }); break;
      case 'episodes': out.sort(function (a, b) { return b.episodeCount - a.episodeCount; }); break;
      default: out.sort(function (a, b) { return b.rating - a.rating; });
    }
    return out;
  }
  if (advForm && advResults) {
    var params = new URLSearchParams(location.search);
    ['genre', 'season', 'studio', 'status', 'type', 'order'].forEach(function (k) {
      var field = advForm.elements[k];
      if (field && params.get(k)) field.value = params.get(k);
    });
    var runAdv = function () {
      var f = {};
      ['genre', 'season', 'studio', 'status', 'type', 'order'].forEach(function (k) {
        f[k] = advForm.elements[k] ? advForm.elements[k].value : '';
      });
      loadIndex().then(function (items) {
        var found = applyFilters(items, f);
        var count = $('#advancedCount');
        if (count) count.textContent = found.length + ' anime ditemukan';
        renderPaged(advResults, found, 1);
      });
    };
    advForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var qs = new URLSearchParams(new FormData(advForm)).toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
      runAdv();
    });
    runAdv();
  }
  if (searchResults) {
    var q = new URLSearchParams(location.search).get('q') || '';
    var titleEl = $('#searchTitle');
    if (titleEl) titleEl.textContent = q ? 'Hasil pencarian: “' + q + '”' : 'Pencarian';
    loadIndex().then(function (items) {
      var found = q ? applyFilters(items, { q: q, order: 'rating' }) : [];
      var count = $('#searchCount');
      if (count) count.textContent = q ? found.length + ' anime ditemukan' : 'Ketik kata kunci di kotak pencarian di atas.';
      renderPaged(searchResults, found, 1);
    });
  }

  /* ---------- Back to top ---------- */
  var backTop = $('#backTop');
  if (backTop) {
    window.addEventListener('scroll', function () {
      backTop.classList.toggle('show', window.scrollY > 500);
    }, { passive: true });
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
