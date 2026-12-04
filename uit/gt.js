/* Geertsma Tuindesign: hero-film met schuif en hoofdstukken. */
(function () {

  function initFilm(film) {
    var video = film.querySelector('video');
    if (!video) return;
    var range = film.querySelector('[data-gt-range]');
    var playBtn = film.querySelector('[data-gt-play]');
    var label = film.querySelector('[data-gt-chapter]');
    var steps = Array.prototype.slice.call(film.querySelectorAll('.gt-film__steps button'));
    var times = steps.map(function (b) { return parseFloat(b.getAttribute('data-time')) || 0; });
    var dragging = false;
    // afspeelsnelheid uit de sectie-instelling (standaard 2x)
    var speed = parseFloat(film.getAttribute('data-speed')) || 1;
    function setSpeed() { video.defaultPlaybackRate = speed; video.playbackRate = speed; }
    setSpeed();
    video.addEventListener('loadedmetadata', setSpeed);
    video.addEventListener('play', setSpeed);

    setTimeout(function () { film.classList.add('is-text'); }, 600);

    function duration() { return video.duration && isFinite(video.duration) ? video.duration : 0; }
    // hoofdstukken staan op gelijke afstand; tussen twee hoofdstukken loopt de schuif gelijk op met de film
    var N = times.length;
    function anchors() { var d = duration(); return times.concat([d || times[N - 1] + 1]); }
    function timeToPos(t) {
      var a = anchors();
      for (var i = 0; i < N; i++) if (t < a[i + 1]) return (i + Math.max(0, t - a[i]) / (a[i + 1] - a[i])) / N;
      return 1;
    }
    function posToTime(p) {
      var a = anchors(), x = Math.min(Math.max(p, 0), 1) * N, i = Math.min(Math.floor(x), N - 1);
      return a[i] + (x - i) * (a[i + 1] - a[i]);
    }
    function placeSteps() {
      steps.forEach(function (b, i) { b.parentNode.style.left = (i / N * 100) + '%'; });
      film.classList.add('has-steps');
    }
    function current(t) { var k = 0; for (var i = 0; i < times.length; i++) if (t >= times[i] - 0.05) k = i; return k; }
    function sync() {
      var d = duration();
      if (d && !dragging && range) range.value = Math.round(timeToPos(video.currentTime) * 1000);
      var k = current(video.currentTime);
      steps.forEach(function (b, i) { b.classList.toggle('is-active', i === k); b.classList.toggle('is-past', i < k); });
      if (label && steps[k]) label.textContent = steps[k].textContent;
      if (range && steps[k]) range.setAttribute('aria-valuetext', steps[k].textContent.trim() + ', ' + (video.currentTime || 0).toFixed(1) + ' van ' + (duration() || 0).toFixed(0) + ' seconden');
      if (range) range.style.setProperty('--p', (range.value / 10) + '%');
    }
    function loop() { sync(); if (!video.paused) requestAnimationFrame(loop); }
    function setPlaying(p) {
      film.classList.toggle('is-paused', !p);
      if (playBtn) playBtn.setAttribute('aria-label', p ? 'Pauzeren' : (video.ended ? 'Opnieuw afspelen' : 'Afspelen'));
    }
    function play() {
      if (video.ended || video.currentTime >= duration() - 0.05) video.currentTime = 0;
      var p = video.play(); if (p && p.catch) p.catch(function () { setPlaying(false); });
    }

    placeSteps();
    video.addEventListener('play', function () { setPlaying(true); requestAnimationFrame(loop); });
    video.addEventListener('pause', function () { setPlaying(false); sync(); });
    video.addEventListener('ended', function () { setPlaying(false); sync(); });
    video.addEventListener('seeked', sync);

    if (playBtn) playBtn.addEventListener('click', function () { if (video.paused) play(); else video.pause(); });
    if (range) {
      range.addEventListener('input', function () {
        dragging = true; video.pause();
        if (duration()) video.currentTime = posToTime(range.value / 1000);
        range.style.setProperty('--p', (range.value / 10) + '%'); sync();
      });
      range.addEventListener('change', function () { dragging = false; });
    }
    steps.forEach(function (b, i) {
      b.addEventListener('click', function () { video.currentTime = times[i]; play(); });
    });

    // slepen over het beeld spoelt door de film (sectie-instelling "drag"): naar links = verder om het huis (met data-gt-drag-flip andersom, voor een film die de andere kant op draait).
    // Met gewicht: het beeld loopt iets achter de muis aan en rolt na loslaten nog even door (uitlopen met wrijving).
    if (film.hasAttribute('data-gt-drag')) {
      var media = film.querySelector('.gt-film__media') || film;
      var sx = null, st = 0, moved = false, busy = false;
      var target = 0, shown = 0, vel = 0, lastX = 0, lastT = 0, raf = null;
      var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      var dir = film.hasAttribute('data-gt-drag-flip') ? -1 : 1;
      function clampT(t) { return Math.min(Math.max(t, 0), Math.max(duration() - 0.04, 0)); }
      function seek(t) { if (busy) return; busy = true; video.currentTime = t; }
      video.addEventListener('seeked', function () { busy = false; });
      function tick() {
        raf = null;
        if (sx === null && Math.abs(vel) > 0.00002) { target = clampT(target + vel * 16); vel *= 0.93; if (target <= 0 || target >= duration() - 0.05) vel = 0; }
        else if (sx === null) vel = 0;
        shown += (target - shown) * (reduce ? 1 : 0.22);
        if (Math.abs(target - shown) < 0.004) shown = target;
        if (Math.abs(video.currentTime - shown) > 0.015) seek(shown);
        if (range) range.value = Math.round(timeToPos(shown) * 1000);
        sync();
        if (sx !== null || vel !== 0 || shown !== target) raf = requestAnimationFrame(tick);
      }
      function run() { if (!raf) raf = requestAnimationFrame(tick); }
      film.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || e.target.closest('a,button,input,.gt-film__controls')) return;
        if (!duration()) return;
        sx = e.clientX; lastX = e.clientX; lastT = performance.now(); moved = false; vel = 0;
        st = target = shown = raf ? shown : video.currentTime;
      });
      window.addEventListener('pointermove', function (e) {
        if (sx === null) return;
        var dx = e.clientX - sx;
        if (!moved && Math.abs(dx) < 6) return;
        if (!moved) { moved = true; dragging = true; video.pause(); film.classList.add('is-drag', 'has-dragged'); }
        var per = duration() / media.clientWidth; // seconden per pixel: hele beeldbreedte = hele film
        target = clampT(st - dx * per * dir);
        var now = performance.now(), dt = Math.max(now - lastT, 1);
        var v = -(e.clientX - lastX) * per * dir / dt; // seconden per ms
        vel = vel * 0.6 + v * 0.4; lastX = e.clientX; lastT = now;
        run();
      });
      function release() {
        if (sx === null) return;
        sx = null; dragging = false; film.classList.remove('is-drag');
        if (performance.now() - lastT > 90) vel = 0; // stilgehouden voor loslaten: niet meer doorrollen
        vel = Math.max(Math.min(vel, 0.004), -0.004);
        run();
      }
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
    }

    // altijd afspelen, ook bij 'minder beweging' (de film is de inhoud; pauzeknop staat ernaast)
    var started = false;
    video.addEventListener('playing', function () { started = true; });
    // bij "minder beweging" niet vanzelf afspelen: eerste beeld met de afspeelknop
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tryStart() { if (still) { setPlaying(false); return; } if (!started && video.paused && !video.ended) play(); }
    if (still) { video.removeAttribute('autoplay'); video.pause(); }
    tryStart();
    video.addEventListener('loadeddata', tryStart);
    video.addEventListener('canplay', tryStart);
    // weigert de browser automatisch afspelen, start dan bij de eerste beweging of klik van de bezoeker
    ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, tryStart, { once: true, passive: true });
    });

    // controlestand: ?debug=1 toont de status van de video linksboven
    if (/[?&]debug=1/.test(location.search)) {
      var box = document.createElement('pre');
      box.style.cssText = 'position:fixed;left:8px;top:90px;z-index:9999;margin:0;padding:10px;background:#000c;color:#fff;font:12px/1.4 monospace;max-width:90vw;white-space:pre-wrap';
      document.body.appendChild(box);
      var log = [];
      ['loadstart','loadedmetadata','loadeddata','canplay','play','playing','pause','waiting','stalled','ended','error'].forEach(function (ev) {
        video.addEventListener(ev, function () { log.push(Math.round(performance.now()) + 'ms ' + ev); log = log.slice(-8); });
      });
      setInterval(function () {
        var NL = String.fromCharCode(10);
        box.textContent = 'paused: ' + video.paused + '  ended: ' + video.ended + '  readyState: ' + video.readyState +
          NL + 'tijd: ' + video.currentTime.toFixed(2) + ' / ' + (video.duration || 0).toFixed(2) + '  muted: ' + video.muted +
          NL + 'bron: ' + (video.currentSrc || '-').split('/').pop() + (video.error ? NL + 'FOUT: ' + video.error.code : '') +
          NL + log.join(NL);
      }, 300);
    }
  }

  // foto's en tekst rustig in beeld bij het scrollen
  function initReveal() {
    var els = document.querySelectorAll('[data-gt-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    els.forEach(function (e) { io.observe(e); });
  }
  document.documentElement.classList.add('gt-js');

  // kop: effen balk met gouden G zodra je voorbij het begin van de film bent
  function initHeader() {
    var h = document.querySelector('[data-gt-header]'); if (!h) return;
    function check() { h.classList.toggle('is-solid', window.scrollY > 80); }
    check(); window.addEventListener('scroll', check, { passive: true });
  }

  // menu als volledig scherm (telefoon)
  function initMenu() {
    var menu = document.querySelector('[data-gt-menu]'); if (!menu) return;
    var openBtn = document.querySelector('[data-gt-menu-open]');
    function open() {
      menu.hidden = false; document.documentElement.classList.add('gt-locked');
      if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      var cl = menu.querySelector('.gt-overlay__top [data-gt-menu-close]'); if (cl) cl.focus({ preventScroll: true });
    }
    function close() {
      menu.classList.remove('is-open'); menu.hidden = true; document.documentElement.classList.remove('gt-locked');
      if (openBtn) { openBtn.setAttribute('aria-expanded', 'false'); openBtn.focus(); }
    }
    if (openBtn) openBtn.addEventListener('click', open);
    menu.querySelectorAll('[data-gt-menu-close]').forEach(function (b) { b.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) close(); });
  }

  // logo-intro: alleen eerste bezoek; speelt kort af en verdwijnt dan
  function initIntro() {
    var box = document.querySelector('[data-gt-intro]'); if (!box || box.hidden) return;
    var v = box.querySelector('video');
    var done = false;
    function end() {
      if (done) return; done = true;
      box.classList.add('is-done');
      try { localStorage.setItem('gt-intro-v1', '1'); } catch (e) {}
      setTimeout(function () { box.hidden = true; }, 700);
      var film = document.querySelector('[data-gt-film] video');
      if (film) { try { film.currentTime = 0; film.play(); } catch (e) {} }
    }
    if (v) { v.addEventListener('ended', end); var p = v.play(); if (p && p.catch) p.catch(end); }
    setTimeout(end, 1000); // nooit langer dan 1 seconde (review 19-11: was 2,2 s)
    box.addEventListener('click', end);
  }

  // magnetische knoppen: bewegen een paar pixels mee met de muis (alleen met muis)
  function initMagnet() {
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('[data-gt-magnet]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate(' + (x * 10).toFixed(1) + 'px,' + (y * 8).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  // na verversen terug op dezelfde plek: onthoud de sectie onder de bovenrand en hoe ver je erin zat
  function initKeepScroll() {
    var KEY = 'gt-plek:' + location.pathname;
    // Horizon kan in .page-wrapper scrollen in plaats van in window: beide ondersteunen
    var wrap = document.querySelector('.page-wrapper');
    // alleen het blok dat echt scrolt verschuiven (nooit allebei: dan valt er een leeg vlak in beeld)
    function scroller() { if (!wrap) return null; var o = getComputedStyle(wrap).overflowY; return (o === 'auto' || o === 'scroll') && wrap.scrollHeight > wrap.clientHeight + 5 ? wrap : null; }
    function scrollY() { var w = scroller(); return w ? w.scrollTop : (window.scrollY || 0); }
    function scrollTo(y) { var w = scroller(); if (w) { if (window.scrollY) window.scrollTo(0, 0); w.scrollTo({ top: y, behavior: 'instant' }); } else window.scrollTo({ top: y, behavior: 'instant' }); }
    function secs() { return [].slice.call(document.querySelectorAll('main .shopify-section')); }
    function save() {
      try {
        var list = secs(), y = scrollY(), best = null;
        for (var i = 0; i < list.length; i++) { var r = list[i].getBoundingClientRect(); if (r.top <= 1 && r.bottom > 1) { best = i; break; } }
        var off = best === null ? 0 : -list[best].getBoundingClientRect().top;
        sessionStorage.setItem(KEY, JSON.stringify({ i: best, off: off, y: y }));
      } catch (e) {}
    }
    var t; document.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(save, 150); }, { capture: true, passive: true });
    window.addEventListener('pagehide', save);
    if (location.hash) return;
    var d; try { d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!d || !nav || nav.type !== 'reload' || d.y < 50) return;
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    var stop = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, function () { stop = true; }, { once: true, passive: true }); });
    function go() {
      if (stop) return;
      var list = secs(), el = d.i !== null ? list[d.i] : null;
      var y = el ? el.getBoundingClientRect().top + scrollY() + d.off : d.y;
      scrollTo(Math.round(y));
    }
    go(); requestAnimationFrame(go);
    window.addEventListener('load', function () { go(); setTimeout(go, 300); setTimeout(go, 900); setTimeout(go, 1800); });
  }

  function boot() {
    initKeepScroll(); initIntro(); initHeader(); initMenu(); initMagnet();
    document.querySelectorAll('[data-gt-film]').forEach(initFilm); initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
