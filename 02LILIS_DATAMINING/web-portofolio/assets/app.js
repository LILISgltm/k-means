(function () {
  'use strict';

  var DATA = (window.PENELITIAN && window.PENELITIAN.data) || [];
  var CAT_ORDER = { Rendah: 0, Sedang: 1, Tinggi: 2 };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fmtInt = function (n) {
    return new Intl.NumberFormat('id-ID').format(n);
  };
  var fmtDec = function (n, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    return n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  var shortName = function (name) {
    return name.replace('Kabupaten ', 'Kab. ');
  };

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Mobile navigation ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var navLinks = document.getElementById('navLinks');

  function closeNav() {
    if (!navLinks) return;
    navLinks.classList.remove('open');
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.textContent = '☰';
    }
  }

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? '✕' : '☰';
    });
    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeNav);
    });
    document.addEventListener('click', function (event) {
      if (navLinks.classList.contains('open') && !navLinks.contains(event.target) && !menuBtn.contains(event.target)) {
        closeNav();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navLinks.classList.contains('open')) {
        closeNav();
        menuBtn.focus();
      }
    });
  }

  /* ---------- Header to floating dock + scrollspy ---------- */
  var heroEl = document.getElementById('beranda');
  var contactEl = document.getElementById('kontak');
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('.dock-links a[data-spy]'));
  var spySections = spyLinks.map(function (link) {
    return document.getElementById(link.dataset.spy);
  }).filter(Boolean);

  function updateNav() {
    var vh = window.innerHeight;
    var probe = window.scrollY + vh * 0.42;
    var currentId = '';
    spySections.forEach(function (section) {
      if (section.offsetTop <= probe) currentId = section.id;
    });
    var atContact = contactEl ? window.scrollY + vh * 0.68 >= contactEl.offsetTop : false;
    var pastHero = heroEl ? window.scrollY > heroEl.offsetHeight * 0.55 : false;
    var showDock = pastHero && !atContact && currentId !== '';
    document.documentElement.classList.toggle('dock-on', showDock);
    spyLinks.forEach(function (link) {
      link.classList.toggle('is-active', showDock && link.dataset.spy === currentId);
    });
  }

  var navTick = false;
  function requestNavUpdate() {
    if (navTick) return;
    navTick = true;
    window.requestAnimationFrame(function () {
      navTick = false;
      updateNav();
    });
  }

  window.addEventListener('scroll', requestNavUpdate, { passive: true });
  window.addEventListener('resize', requestNavUpdate);
  updateNav();

  /* ---------- Horizontal bar charts ---------- */
  function renderBars(containerId, items, opts) {
    var el = document.getElementById(containerId);
    if (!el || !items.length) return;
    var options = opts || {};
    var max = options.max || Math.max.apply(null, items.map(function (it) { return it.value; }));
    var color = options.color || '#1264F5';
    el.innerHTML = items.map(function (it, i) {
      var width = max > 0 ? (it.value / max) * 100 : 0;
      return '<div class="hbar" title="' + (it.title || it.label) + ': ' + it.display + '">' +
        '<span class="hbar-label">' + it.label + '</span>' +
        '<span class="hbar-track"><span class="hbar-fill" data-w="' + width.toFixed(2) + '" style="--bar:' + color + ';transition-delay:' + (reduceMotion ? 0 : i * 45) + 'ms"></span></span>' +
        '<span class="hbar-val">' + it.display + '</span>' +
        '</div>';
    }).join('');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.querySelectorAll('.hbar-fill').forEach(function (fill) {
          fill.style.width = fill.dataset.w + '%';
        });
      });
    });
  }

  var byRate = DATA.slice().sort(function (a, b) { return b.rate - a.rate; });
  var byCount = DATA.slice().sort(function (a, b) { return b.kecelakaan - a.kecelakaan; });

  renderBars('heroBars', byRate.slice(0, 6).map(function (d) {
    return { label: shortName(d.nama), title: d.nama, value: d.rate, display: fmtDec(d.rate) };
  }), { max: byRate.length ? byRate[0].rate : 1, color: '#1264F5' });

  renderBars('countBars', byCount.slice(0, 10).map(function (d) {
    return { label: shortName(d.nama), title: d.nama, value: d.kecelakaan, display: fmtInt(d.kecelakaan) };
  }), { max: byCount.length ? byCount[0].kecelakaan : 1, color: '#0B1220' });

  renderBars('rateBars', byRate.slice(0, 10).map(function (d) {
    return { label: shortName(d.nama), title: d.nama, value: d.rate, display: fmtDec(d.rate) };
  }), { max: byRate.length ? byRate[0].rate : 1, color: '#1264F5' });

  /* ---------- Vehicle composition donut ---------- */
  var totalMotor = DATA.reduce(function (s, d) { return s + d.motor; }, 0);
  var totalMobil = DATA.reduce(function (s, d) { return s + d.mobil; }, 0);
  var totalTruk = DATA.reduce(function (s, d) { return s + d.truk; }, 0);
  var totalBus = DATA.reduce(function (s, d) { return s + d.bus; }, 0);
  var vehicleParts = [
    { label: 'Sepeda motor', value: totalMotor, color: '#1264F5' },
    { label: 'Mobil penumpang', value: totalMobil, color: '#0B1220' },
    { label: 'Truk', value: totalTruk, color: '#6FA8FF' },
    { label: 'Bus', value: totalBus, color: '#C9D6EA' }
  ];
  var vehicleTotal = vehicleParts.reduce(function (s, p) { return s + p.value; }, 0);
  var donutEl = document.getElementById('vehicleDonut');
  var legendEl = document.getElementById('vehicleLegend');
  var donutMain = document.getElementById('donutMain');

  if (donutEl && vehicleTotal > 0) {
    var acc = 0;
    var stops = vehicleParts.map(function (p) {
      var start = (acc / vehicleTotal) * 100;
      acc += p.value;
      var end = (acc / vehicleTotal) * 100;
      return p.color + ' ' + start.toFixed(3) + '% ' + end.toFixed(3) + '%';
    }).join(', ');
    donutEl.style.background = 'conic-gradient(' + stops + ')';
  }
  if (donutMain && vehicleTotal > 0) {
    donutMain.textContent = fmtDec((totalMotor / vehicleTotal) * 100, 1) + '%';
  }
  if (legendEl) {
    legendEl.innerHTML = vehicleParts.map(function (p) {
      var pct = vehicleTotal > 0 ? (p.value / vehicleTotal) * 100 : 0;
      return '<div class="legend-item">' +
        '<i class="legend-dot" style="background:' + p.color + '"></i>' +
        '<div class="lg-name"><b>' + p.label + '</b><small>' + fmtInt(p.value) + ' unit</small></div>' +
        '<strong class="lg-pct">' + fmtDec(pct, 1) + '%</strong>' +
        '</div>';
    }).join('');
  }

  /* ---------- Silhouette bars ---------- */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.querySelectorAll('.sil-fill').forEach(function (fill) {
        fill.style.width = (fill.dataset.w || 0) + '%';
      });
    });
  });

  /* ---------- Interactive chapter list ---------- */
  var chapterList = document.getElementById('chapterList');
  var chapterRows = Array.prototype.slice.call(document.querySelectorAll('.chapter-row'));
  if (chapterList && chapterRows.length) {
    var defaultRow = chapterRows[0];
    var setOpenRow = function (row) {
      chapterRows.forEach(function (r) {
        r.classList.toggle('open', r === row);
      });
    };
    chapterRows.forEach(function (row) {
      row.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'touch') return;
        setOpenRow(row);
      });
      row.addEventListener('focus', function () { setOpenRow(row); });
    });
    chapterList.addEventListener('mouseleave', function () { setOpenRow(defaultRow); });
    chapterList.addEventListener('focusout', function (event) {
      if (!chapterList.contains(event.relatedTarget)) setOpenRow(defaultRow);
    });
  }

  /* ---------- Demo tabs (dark process section) ---------- */
  var demoTabs = Array.prototype.slice.call(document.querySelectorAll('.demo-tab'));
  var demoShot = document.getElementById('demoShot');
  var demoImg = document.getElementById('demoImg');
  var demoTag = document.getElementById('demoTag');
  var demoStep = document.getElementById('demoStep');
  var demoTitle = document.getElementById('demoTitle');
  var demoDesc = document.getElementById('demoDesc');
  var demoPanel = document.getElementById('demoPanel');
  var demoGalleryLink = document.getElementById('demoGalleryLink');
  var demoTimer = null;

  var DEMO_STEPS = [
    {
      title: 'Pengumpulan Data',
      step: 'Tahap 01 · Pengumpulan Data',
      tag: 'Google Colab · 35 baris × 17 kolom',
      img: 'assets/img/01-upload-data.jpeg',
      alt: 'Tangkapan layar unggah dataset di Google Colab',
      group: 'data',
      desc: 'Mengunggah <code>kecelakaan_kendaraan_jateng_2025.csv</code> ke Google Colab. Dataset berisi 35 baris dan 17 kolom; pemisah kolom dideteksi otomatis dan nama kolom dirapikan.'
    },
    {
      title: 'Quality Checking',
      step: 'Tahap 02 · Quality Checking',
      tag: 'Pemeriksaan 29 kabupaten dan 6 kota',
      img: 'assets/img/04-kualitas-jenis.jpeg',
      alt: 'Tangkapan layar distribusi jenis daerah dan pengecekan nilai kosong',
      group: 'data',
      desc: 'Memeriksa duplikat, nilai kosong, angka negatif, dan nol. Total kecelakaan, korban, serta kendaraan dibandingkan dengan angka provinsi pada PDF BPS; angka Kota Semarang dikoreksi menjadi 2.050.'
    },
    {
      title: 'Rekayasa Fitur & EDA',
      step: 'Tahap 03 · Rekayasa Fitur & EDA',
      tag: 'Eksplorasi variabel · rasio, fatalitas, motor',
      img: 'assets/img/07-top10-kecelakaan.jpeg',
      alt: 'Bar chart top 10 jumlah kecelakaan 2025',
      group: 'viz',
      desc: 'Menghitung rasio kecelakaan per 10.000 kendaraan, fatalitas per 100 kecelakaan, dan persen sepeda motor. Menjelajah distribusi, tren, komposisi, serta korelasi antar variabel.'
    },
    {
      title: 'Clustering & Evaluasi',
      step: 'Tahap 04 · Clustering & Evaluasi',
      tag: 'K-Means · k = 3 · silhouette 0,387',
      img: 'assets/img/18-silhouette-cluster.jpeg',
      alt: 'Tangkapan layar silhouette score dan tabel rata-rata cluster',
      group: 'cluster',
      desc: 'StandardScaler menstandarkan fitur; K-Means diuji untuk k = 2–6 dengan silhouette score. k = 3 dipilih, diberi label Rendah/Sedang/Tinggi, lalu diekspor ke CSV.'
    }
  ];

  function applyDemoStep(i) {
    var s = DEMO_STEPS[i];
    if (!s || !demoImg) return;
    demoImg.src = s.img;
    demoImg.alt = s.alt;
    if (demoTag) demoTag.textContent = s.tag;
    if (demoStep) demoStep.textContent = s.step;
    if (demoTitle) demoTitle.textContent = s.title;
    if (demoDesc) demoDesc.innerHTML = s.desc;
    if (demoGalleryLink) demoGalleryLink.dataset.group = s.group;
  }

  function activateDemo(index, focusTab) {
    if (!demoTabs.length || !demoPanel) return;
    var i = ((index % DEMO_STEPS.length) + DEMO_STEPS.length) % DEMO_STEPS.length;
    demoTabs.forEach(function (tab, idx) {
      var on = idx === i;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    if (focusTab && demoTabs[i]) demoTabs[i].focus();
    demoPanel.setAttribute('aria-labelledby', 'demoTab' + (i + 1));
    if (demoTimer) window.clearTimeout(demoTimer);
    if (!demoShot || reduceMotion) {
      applyDemoStep(i);
      return;
    }
    demoShot.classList.add('swap');
    demoTimer = window.setTimeout(function () {
      applyDemoStep(i);
      demoShot.classList.remove('swap');
    }, 160);
  }

  if (demoTabs.length) {
    demoTabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () { activateDemo(idx); });
    });
    var demoList = document.querySelector('.demo-tabs');
    if (demoList) {
      demoList.addEventListener('keydown', function (event) {
        var idx = demoTabs.indexOf(document.activeElement);
        if (idx === -1) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          activateDemo(idx + 1, true);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          activateDemo(idx - 1, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          activateDemo(0, true);
        } else if (event.key === 'End') {
          event.preventDefault();
          activateDemo(demoTabs.length - 1, true);
        }
      });
    }
    DEMO_STEPS.forEach(function (s) {
      var im = new Image();
      im.src = s.img;
    });
  }

  /* ---------- Interactive data table ---------- */
  var tableBody = document.getElementById('tableBody');
  var searchInput = document.getElementById('searchInput');
  var jenisFilter = document.getElementById('jenisFilter');
  var rowCount = document.getElementById('rowCount');
  var chips = Array.prototype.slice.call(document.querySelectorAll('#kategoriChips .filter-chip'));
  var sortBtns = Array.prototype.slice.call(document.querySelectorAll('#dataTable .sort-btn'));
  var resetBtn = document.getElementById('resetTable');

  var state = {
    q: '',
    kategori: 'Semua',
    jenis: 'Semua',
    sort: 'kategori',
    dir: 1
  };

  function sortValue(row, key) {
    if (key === 'kategori') return CAT_ORDER[row.kategori];
    return row[key];
  }

  function renderTable() {
    if (!tableBody) return;
    var q = state.q.trim().toLowerCase();
    var rows = DATA.filter(function (row) {
      if (state.kategori !== 'Semua' && row.kategori !== state.kategori) return false;
      if (state.jenis !== 'Semua' && row.jenis !== state.jenis) return false;
      if (q && row.nama.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    rows.sort(function (a, b) {
      var va = sortValue(a, state.sort);
      var vb = sortValue(b, state.sort);
      if (typeof va === 'string' && typeof vb === 'string') {
        return va.localeCompare(vb, 'id') * state.dir;
      }
      return (va - vb) * state.dir;
    });

    if (!rows.length) {
      tableBody.innerHTML = '<tr class="empty-row"><td colspan="9">Tidak ada daerah yang cocok dengan pencarian atau filter.</td></tr>';
    } else {
      tableBody.innerHTML = rows.map(function (row) {
        return '<tr>' +
          '<td class="name">' + row.nama + '</td>' +
          '<td class="jenis">' + row.jenis + '</td>' +
          '<td class="num">' + fmtInt(row.kecelakaan) + '</td>' +
          '<td class="num">' + fmtInt(row.meninggal) + '</td>' +
          '<td class="num">' + fmtInt(row.kendaraan2025) + '</td>' +
          '<td class="num">' + fmtDec(row.rate) + '</td>' +
          '<td class="num">' + fmtDec(row.fatal) + '</td>' +
          '<td class="num">' + fmtDec(row.pmotor, 1) + '</td>' +
          '<td><span class="badge ' + row.kategori.toLowerCase() + '">' + row.kategori + '</span></td>' +
          '</tr>';
      }).join('');
    }

    if (rowCount) {
      rowCount.innerHTML = 'Menampilkan <strong>' + rows.length + '</strong> dari ' + DATA.length + ' daerah';
    }

    sortBtns.forEach(function (btn) {
      var active = btn.dataset.key === state.sort;
      btn.classList.toggle('sorted', active);
      var arrow = btn.querySelector('.arrow');
      if (arrow) arrow.textContent = active ? (state.dir === 1 ? '↑' : '↓') : '↕';
    });
  }

  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.kategori = chip.dataset.kategori;
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        renderTable();
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.q = searchInput.value;
      renderTable();
    });
  }

  if (jenisFilter) {
    jenisFilter.addEventListener('change', function () {
      state.jenis = jenisFilter.value;
      renderTable();
    });
  }

  if (sortBtns.length) {
    sortBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.key;
        if (state.sort === key) {
          state.dir *= -1;
        } else {
          state.sort = key;
          state.dir = (key === 'kategori' || key === 'nama' || key === 'jenis') ? 1 : -1;
        }
        renderTable();
      });
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state = { q: '', kategori: 'Semua', jenis: 'Semua', sort: 'kategori', dir: 1 };
      if (searchInput) searchInput.value = '';
      if (jenisFilter) jenisFilter.value = 'Semua';
      chips.forEach(function (c) {
        var on = c.dataset.kategori === 'Semua';
        c.classList.toggle('active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      renderTable();
    });
  }

  renderTable();

  /* ---------- Gallery filter & lightbox ---------- */
  var galleryChips = Array.prototype.slice.call(document.querySelectorAll('[data-gallery]'));
  var docSteps = Array.prototype.slice.call(document.querySelectorAll('.doc-step'));
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var galleryEmpty = document.getElementById('galleryEmpty');
  var visibleShots = shots.slice();

  function syncVisibleShots() {
    visibleShots = shots.filter(function (shot) {
      var step = shot.closest('.doc-step');
      return !step || !step.hidden;
    });
  }

  if (galleryChips.length) {
    galleryChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var group = chip.dataset.gallery;
        galleryChips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        docSteps.forEach(function (step) {
          step.hidden = group !== 'all' && step.dataset.docGroup !== group;
        });
        syncVisibleShots();
        if (galleryEmpty) galleryEmpty.hidden = visibleShots.length !== 0;
      });
    });
  }

  if (demoGalleryLink && galleryChips.length) {
    demoGalleryLink.addEventListener('click', function () {
      var group = demoGalleryLink.dataset.group || 'all';
      var chip = galleryChips.filter(function (c) { return c.dataset.gallery === group; })[0] || galleryChips[0];
      chip.click();
      var galleryEl = document.getElementById('galeri');
      if (galleryEl) galleryEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      chip.focus({ preventScroll: true });
    });
  }

  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  var lbIndex = 0;
  var lastFocus = null;

  function showLightbox(index) {
    if (!lightbox || !visibleShots.length) return;
    lbIndex = ((index % visibleShots.length) + visibleShots.length) % visibleShots.length;
    var shot = visibleShots[lbIndex];
    lbImg.src = shot.dataset.src;
    var shotImg = shot.querySelector('img');
    lbImg.alt = (shotImg && shotImg.alt) || '';
    lbCap.innerHTML = '<b>' + String(lbIndex + 1).padStart(2, '0') + ' / ' + visibleShots.length + '</b>' + (shot.dataset.caption || '');
    if (lightbox.hidden) {
      lastFocus = document.activeElement;
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  shots.forEach(function (shot) {
    shot.addEventListener('click', function () {
      var index = visibleShots.indexOf(shot);
      if (index !== -1) showLightbox(index);
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { showLightbox(lbIndex - 1); });
  if (lbNext) lbNext.addEventListener('click', function () { showLightbox(lbIndex + 1); });

  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    else if (event.key === 'ArrowLeft') showLightbox(lbIndex - 1);
    else if (event.key === 'ArrowRight') showLightbox(lbIndex + 1);
  });
})();
