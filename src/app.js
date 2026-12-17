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


  /* ---------- Ikon SVG orisinal (stroke, viewBox 24) ---------- */
  var ICON_PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
    moon: '<path d="M20.6 14.2A8.8 8.8 0 0 1 9.8 3.4a8.8 8.8 0 1 0 10.8 10.8Z"/>',
    flame: '<path d="M12 21.5c4.2 0 6.8-2.7 6.8-6.3 0-2.9-1.9-5-3.4-6.8C14 6.7 13.1 5 13.1 2.5c-2.9 1.9-4.8 4.5-4.8 7-.9-.7-1.6-1.6-2-2.9C5.1 8.1 4.4 9.9 4.4 12c0 5.6 3.4 9.5 7.6 9.5Z"/><path d="M12 21.5c-1.9 0-3.2-1.3-3.2-3 0-1.4.9-2.4 1.7-3.3.6-.7 1.1-1.4 1.3-2.4 1.6 1.2 3.4 3 3.4 5.7 0 1.7-1.3 3-3.2 3Z"/>',
    play: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.2-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z" fill="currentColor" stroke="none"/>',
    bookmark: '<path d="M6.5 3.5h11V21L12 16.8 6.5 21Z"/>',
    check: '<path d="m4.5 12.8 5 5L19.5 6.8"/>',
    chevL: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
    chevR: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>'
  };
  function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      ICON_PATHS[name] + '</svg>';
  }
  function starSvg() {
    return '<svg class="star-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' +
      '<path d="m12 3.1 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.5l6.1-.8Z"/></svg>';
  }

  /* ---------- Mode gelap/terang (gelap default) ---------- */
  var toggle = $('#modeToggle');
  function syncToggle() {
    if (!toggle) return;
    var dark = document.documentElement.getAttribute('data-theme') !== 'light';
    toggle.querySelector('.knob').innerHTML = icon(dark ? 'sun' : 'moon');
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
  // Ranking berjenjang, prioritas judul yang tampil: judul diawali query,
  // kata di judul diawali query, judul mengandung query, alias diawali
  // query, alias mengandung query, terakhir genre. Di dalam satu tingkat
  // urut abjad judul biar hasilnya bisa ditebak.
  function normText(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9']+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function searchRank(item, q) {
    var title = normText(item.title);
    var aliases = [item.titleId, item.titleEnglish, item.altTitle, item.titleJapanese]
      .filter(Boolean).map(normText);
    if (title.indexOf(q) === 0) return 0;
    if (title.split(' ').some(function (w) { return w.indexOf(q) === 0; })) return 1;
    if (title.indexOf(q) !== -1) return 2;
    if (aliases.some(function (x) { return x.indexOf(q) === 0; })) return 3;
    if (aliases.some(function (x) { return x.indexOf(q) !== -1; })) return 4;
    var words = q.split(' ');
    if (words.length > 1 && words.every(function (w) { return title.indexOf(w) !== -1; })) return 2;
    if (words.length > 1 && words.every(function (w) { return aliases.join(' ').indexOf(w) !== -1; })) return 4;
    if ((item.genres || []).some(function (g) { return normText(g).indexOf(q) !== -1; })) return 5;
    return -1;
  }
  function searchItems(items, rawQuery) {
    var q = normText(rawQuery);
    if (!q) return items;
    return items.map(function (item) { return { item: item, rank: searchRank(item, q) }; })
      .filter(function (x) { return x.rank >= 0; })
      .sort(function (a, b) { return a.rank - b.rank || a.item.title.localeCompare(b.item.title); })
      .map(function (x) { return x.item; });
  }
  if (searchInput && dropdown) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim();
      if (q.length < 1) { hideDropdown(); return; }
      loadIndex().then(function (items) {
        if (searchInput.value.trim() !== q) return;
        var hits = searchItems(items, q).slice(0, 7);
        dropdown.innerHTML = hits.length
          ? hits.map(function (it) {
              return '<a href="/anime/' + it.slug + '/"><img src="' + esc(it.posterUrl) + '" alt="" loading="lazy">' +
                '<span class="sd-text"><span class="sd-title">' + esc(it.title) + '</span><br>' +
                '<span class="sd-meta">' + esc(it.type) + ' • ' + esc(it.status) + ' • <span class="star-ico star-inline">' + starSvg() + '</span> ' + Number(it.rating).toFixed(2) + '</span><br>' +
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
      bmBtn.innerHTML = saved ? icon('check') + ' Bookmarked' : icon('bookmark') + ' Bookmark';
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
      out += cls === 'half'
        ? '<span class="st half">' + starSvg() + '<span class="st-fill">' + starSvg() + '</span></span>'
        : '<span class="st ' + cls + '">' + starSvg() + '</span>';
    }
    return '<span class="stars" aria-hidden="true">' + out + '</span>';
  }
  function cardHtml(it) {
    var typeCls = it.type === 'Movie' ? 'type-movie' : (it.type === 'OVA' ? 'type-ova' : 'type-tv');
    var badge = it.status === 'Completed'
      ? '<span class="ribbon">COMPLETED</span>'
      : (it.rating >= 7.8 ? '<span class="flame-badge" title="Sedang hot" aria-label="Sedang hot">' + icon('flame') + '</span>' : '');
    var ep = it.type === 'Movie' ? 'Movie' : 'Episode ' + it.latestEpisode;
    return '<article class="anime-card"><a class="card-poster" href="/anime/' + it.slug + '/">' +
      '<img src="' + esc(it.posterUrl) + '" alt="Poster ' + esc(it.title) + '" loading="lazy">' + badge +
      '<span class="type-badge ' + typeCls + '">' + esc(it.type) + '</span>' +
      '<span class="card-overlay"><span class="play-circle" aria-hidden="true">' + icon('play') + '</span></span></a>' +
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
      if (page > 1) html += '<a href="#" data-page="' + (page - 1) + '" aria-label="Sebelumnya">' + icon('chevL') + '</a>';
      for (var p = 1; p <= pages; p++) {
        html += p === page
          ? '<span class="current" aria-current="page">' + p + '</span>'
          : '<a href="#" data-page="' + p + '">' + p + '</a>';
      }
      if (page < pages) html += '<a href="#" data-page="' + (page + 1) + '" aria-label="Berikutnya">' + icon('chevR') + '</a>';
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
      var found = q ? searchItems(items, q) : [];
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
