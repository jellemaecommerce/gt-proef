/* Geertsma V3-makeover (2026-11-12). Alleen in V3.
   1. Kleurwissel per sectie: de sectie in het midden van het scherm bepaalt de achtergrond- en tekstkleur van alle V3-secties.
   2. Projecten: zijwaarts scrollen (op computer vastgezet, op telefoon gewoon met de duim schuiven).
   3. De Trieme: kaarten stapelen; de onderste kaart krimpt iets als de volgende eroverheen schuift.
   4. Diensten: foto rechts wisselt mee met de dienst onder de muis, in focus of in het midden van het scherm.
   5. 3D: schakelaar overdag / bij avond.
   6. Plattegrond met stippen. 7. Schuif ontwerp / werkelijkheid.
   Scrollen gebeurt in Horizon in .page-wrapper, niet in window: daarom getBoundingClientRect en een scroll-luisteraar met capture. */
(function () {
  if (window.GT3) return; window.GT3 = true;
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 860px)');
  var jobs = [];
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; jobs.forEach(function (f) { f(); }); }); } }
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  var rz = false; window.addEventListener('resize', function () { if (rz) return; rz = true; requestAnimationFrame(function () { rz = false; jobs.forEach(function (f) { f(true); }); }); });

  function init() {
    // 0. kop: effen balk na 80 px. gt.js kijkt naar window.scrollY, maar in Horizon scrolt .page-wrapper; hier dus zelf.
    var head = document.querySelector('[data-gt-header]');
    var sc = document.querySelector('.page-wrapper');
    if (head) jobs.push(function () {
      var y = Math.max(sc ? sc.scrollTop : 0, window.scrollY || 0);
      head.classList.toggle('is-solid', y > 80);
    });

    // 1. kleurwissel
    var toned = [].slice.call(document.querySelectorAll('[data-gt3-tone]'));
    if (toned.length) {
      root.classList.add('gt3-tones');
      var current = null;
      jobs.push(function () {
        var mid = innerHeight * 0.55, pick = null;
        toned.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) pick = s; });
        if (!pick) { var first = toned[0].getBoundingClientRect(); pick = first.top > mid ? toned[0] : toned[toned.length - 1]; }
        if (pick === current) return; current = pick;
        root.style.setProperty('--gt3-bg', pick.getAttribute('data-gt3-bg'));
        root.style.setProperty('--gt3-ink', pick.getAttribute('data-gt3-ink'));
        root.style.setProperty('--gt3-soft', pick.getAttribute('data-gt3-soft'));
        root.setAttribute('data-gt3-light', pick.getAttribute('data-gt3-light') || '0');
      });
    }

    // 2. projecten-carrousel: middelste foto voorop, buren half eronder (rondgaand)
    [].forEach.call(document.querySelectorAll('[data-gt3-car]'), function (car) {
      var stage = car.querySelector('.gt3-car__stage');
      var slides = [].slice.call(car.querySelectorAll('[data-gt3-slide]'));
      var infos = [].slice.call(car.querySelectorAll('[data-gt3-info]'));
      var names = [].slice.call(car.querySelectorAll('[data-gt3-goto]'));
      var count = car.querySelector('[data-gt3-count]');
      var n = slides.length, cur = 0;
      if (!n) return;
      car.classList.add('is-ready');
      function place() {
        slides.forEach(function (s, i) {
          var d = i - cur;
          if (d > n / 2) d -= n; if (d < -n / 2) d += n;   // kortste weg: rondgaand
          var a = Math.abs(d);
          s.style.setProperty('--d', d);
          s.style.setProperty('--a', Math.min(a, 3));
          s.style.zIndex = 20 - a;
          s.classList.toggle('is-active', d === 0);
          s.classList.toggle('is-far', a > 2);
          s.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
          var link = s.querySelector('a'); if (link) link.tabIndex = d === 0 ? 0 : -1;
          [].forEach.call(s.querySelectorAll('[data-gt3-alt]'), function (b) { b.tabIndex = d === 0 ? 0 : -1; });
        });
        infos.forEach(function (el, i) { el.classList.toggle('is-active', i === cur); el.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
        if (count) count.textContent = cur + 1;
        var say = car.querySelector('[data-gt3-say]');
        if (say && infos[cur]) { var pl = infos[cur].querySelector('.gt3-car__place'); var t = 'Project ' + (cur + 1) + ' van ' + n + (pl ? ': ' + pl.textContent.trim() : ''); if (say.textContent !== t && car._said) say.textContent = t; car._said = true; }
        names.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      }
      function go(i) { cur = (i % n + n) % n; place(); }
      car.querySelector('[data-gt3-prev]').addEventListener('click', function () { go(cur - 1); });
      car.querySelector('[data-gt3-next]').addEventListener('click', function () { go(cur + 1); });
      names.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
      slides.forEach(function (s, i) {
        s.addEventListener('click', function (e) { if (i !== cur) { e.preventDefault(); go(i); } });
      });
      // tweede foto per project: schakelaar op de foto
      slides.forEach(function (s) {
        var btns = [].slice.call(s.querySelectorAll('[data-gt3-alt]'));
        btns.forEach(function (b) {
          b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            s.setAttribute('data-alt', b.getAttribute('data-gt3-alt'));
            btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          });
        });
      });
      stage.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      });
      // vegen / slepen
      var x0 = null, moved = false;
      stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; moved = false; });
      stage.addEventListener('pointermove', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 8) moved = true; });
      stage.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      });
      // scrolt de browser de pagina (vinger omhoog/omlaag), dan vervalt het vegen: niets onthouden voor de volgende tik
      stage.addEventListener('pointercancel', function () { x0 = null; moved = false; });
      stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') x0 = null; });
      stage.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      place();
    });

    // 3. stapelkaarten: onderste kaart krimpt en wordt iets donkerder
    [].forEach.call(document.querySelectorAll('[data-gt3-stack]'), function (list) {
      var cards = [].slice.call(list.querySelectorAll('.gt3-stapel__card'));
      jobs.push(function () {
        if (still.matches) return;
        cards.forEach(function (c, i) {
          var next = cards[i + 1]; var inner = c.firstElementChild;
          if (!next) { inner.style.transform = ''; inner.style.filter = ''; return; }
          var a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
          var p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
          inner.style.transform = 'scale(' + (1 - p * 0.06).toFixed(4) + ')';
          inner.style.filter = 'brightness(' + (1 - p * 0.35).toFixed(3) + ')';
        });
      });
    });

    // 4. diensten: foto wisselt mee
    [].forEach.call(document.querySelectorAll('[data-gt3-diensten]'), function (sec) {
      var items = [].slice.call(sec.querySelectorAll('[data-gt3-dienst]'));
      var pics = [].slice.call(sec.querySelectorAll('[data-gt3-pic]'));
      var hovering = false;
      function show(i) {
        items.forEach(function (el, j) { el.classList.toggle('is-active', j === i); });
        pics.forEach(function (el, j) { el.classList.toggle('is-active', j === i); });
      }
      items.forEach(function (el, i) {
        el.addEventListener('mouseenter', function () { hovering = true; show(i); });
        el.addEventListener('mouseleave', function () { hovering = false; });
        el.addEventListener('focusin', function () { show(i); });
      });
      jobs.push(function () {
        if (hovering || phone.matches) return;
        var mid = innerHeight * 0.5, best = 0, bd = 1e9;
        items.forEach(function (el, i) { var r = el.getBoundingClientRect(); var d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
        show(best);
      });
    });

    // 5. overdag / bij avond
    [].forEach.call(document.querySelectorAll('[data-gt3-daynight]'), function (box) {
      var btns = [].slice.call(box.querySelectorAll('[data-gt3-mode]'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var m = b.getAttribute('data-gt3-mode');
          box.setAttribute('data-mode', m);
          btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        });
      });
    });

    // 6. plattegrond met stippen: stip of naam kiest de plek, rechts wisselt de foto
    [].forEach.call(document.querySelectorAll('[data-gt3-plat]'), function (box) {
      var dots = [].slice.call(box.querySelectorAll('[data-gt3-spot]'));
      var cards = [].slice.call(box.querySelectorAll('[data-gt3-card]'));
      var names = [].slice.call(box.querySelectorAll('[data-gt3-spotname]'));
      if (!dots.length || !cards.length) return;
      box.classList.add('is-ready');
      function show(i) {
        dots.forEach(function (d, j) { d.classList.toggle('is-active', j === i); d.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        cards.forEach(function (c, j) { c.classList.toggle('is-active', j === i); });
        names.forEach(function (b, j) { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      }
      dots.forEach(function (d, i) {
        d.addEventListener('click', function () {
          show(i); box.classList.add('is-touched');
          // telefoon: de foto staat onder de tekening, dus schuif hem in beeld zodat je ziet wat de tik doet
          var wrap = box.querySelector('.gt3-plat__cards');
          if (phone.matches && wrap && wrap.scrollIntoView) wrap.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
        });
        d.addEventListener('mouseenter', function () { if (!phone.matches) show(i); });
      });
      names.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
      show(0);
    });

    // 7. ontwerp / werkelijkheid: de schuif zet --pos; de eerste keer in beeld beweegt de lijn even heen en weer
    [].forEach.call(document.querySelectorAll('[data-gt3-schuif]'), function (frame) {
      var range = frame.querySelector('[data-gt3-schuif-range]');
      if (!range) return;
      var touched = false;
      var sec = frame.closest('section') || document;
      var keuze = [].slice.call(sec.querySelectorAll('[data-gt3-schuif-naar]'));
      function set(v) {
        frame.style.setProperty('--pos', v + '%');
        frame.style.setProperty('--p', v / 100);
        range.setAttribute('aria-valuetext', Math.round(v) + ' procent ontwerp, ' + (100 - Math.round(v)) + ' procent werkelijkheid');
        keuze.forEach(function (b) { var n = +b.getAttribute('data-gt3-schuif-naar'); b.setAttribute('aria-pressed', (n === 100 ? v >= 85 : v <= 15) ? 'true' : 'false'); });
      }
      function glide(v) { touched = true; frame.classList.add('is-hint', 'has-touched'); range.value = v; set(v); clearTimeout(frame._g); frame._g = setTimeout(function () { frame.classList.remove('is-hint'); }, 950); }
      keuze.forEach(function (b) { b.addEventListener('click', function () { var n = +b.getAttribute('data-gt3-schuif-naar'); glide(b.getAttribute('aria-pressed') === 'true' ? 50 : n); }); });
      // met de muis: de lijn volgt de muis over het beeld, zonder klikken
      if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        frame.addEventListener('pointermove', function (e) {
          if (e.pointerType !== 'mouse' || frame.classList.contains('is-drag')) return;
          var r = frame.getBoundingClientRect(), v = Math.round(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * 100);
          touched = true; frame.classList.remove('is-hint'); frame.classList.add('has-touched'); range.value = v; set(v);
        });
      }
      range.addEventListener('input', function () { touched = true; frame.classList.remove('is-hint'); frame.classList.add('has-touched'); set(range.value); });
      range.addEventListener('pointerdown', function () { touched = true; frame.classList.remove('is-hint'); frame.classList.add('is-drag'); });
      window.addEventListener('pointerup', function () { frame.classList.remove('is-drag'); });
      set(range.value);
      if ('IntersectionObserver' in window && !still.matches) {
        var seen = new IntersectionObserver(function (en) {
          if (!en[0].isIntersecting) return; seen.disconnect();
          frame.classList.add('is-hint');
          [[78, 400], [22, 1500], [50, 2600]].forEach(function (st) {
            setTimeout(function () { if (!touched) { range.value = st[0]; set(st[0]); } }, st[1]);
          });
          setTimeout(function () { frame.classList.remove('is-hint'); }, 3500);
        }, { threshold: 0.6 });
        seen.observe(frame);
      }
    });

    // 7b. reviews als rij kaarten: pijlen, teller, slepen met de muis, lange reviews inklappen
    [].forEach.call(document.querySelectorAll('[data-gt3-revrij]'), function (sec) {
      var track = sec.querySelector('[data-gt3-revrij-track]'); if (!track) return;
      var cards = [].slice.call(track.querySelectorAll('[data-gt3-revrij-card]'));
      var nu = sec.querySelector('[data-gt3-revrij-nu]');
      var prev = sec.querySelector('[data-gt3-revrij-prev]'), next = sec.querySelector('[data-gt3-revrij-next]');
      function idx() { var x = track.scrollLeft + 2, k = 0; cards.forEach(function (c, i) { if (c.offsetLeft - cards[0].offsetLeft <= x) k = i; }); return k; }
      function go(i) { i = Math.max(0, Math.min(cards.length - 1, i)); track.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: still.matches ? 'auto' : 'smooth' }); }
      function sync() {
        var k = idx(), end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
        if (nu) nu.textContent = end ? cards.length : k + 1;
        if (prev) prev.disabled = track.scrollLeft < 4;
        if (next) next.disabled = end;
      }
      if (prev) prev.addEventListener('click', function () { go(idx() - 1); });
      if (next) next.addEventListener('click', function () { go(idx() + 1); });
      track.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
      track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(idx() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx() - 1); } });
      // slepen met de muis
      var x0 = null, s0 = 0, moved = false;
      track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.target.closest('button')) return; x0 = e.clientX; s0 = track.scrollLeft; moved = false; });
      window.addEventListener('pointermove', function (e) { if (x0 === null) return; var dx = e.clientX - x0; if (Math.abs(dx) > 6) { moved = true; track.classList.add('is-drag'); } if (moved) track.scrollLeft = s0 - dx; });
      window.addEventListener('pointerup', function () { if (x0 === null) return; x0 = null; if (moved) { track.classList.remove('is-drag'); go(idx() + (track.scrollLeft - (cards[idx()].offsetLeft - cards[0].offsetLeft) > cards[0].offsetWidth / 2 ? 1 : 0)); } });
      // lange reviews inklappen
      [].forEach.call(track.querySelectorAll('[data-gt3-revrij-text]'), function (p) {
        var b = p.parentNode.querySelector('[data-gt3-revrij-meer]'); if (!b) return;
        function check() { if (p.classList.contains('is-open')) return; b.hidden = p.scrollHeight <= p.clientHeight + 2; }
        check(); var rzc = false; window.addEventListener('resize', function () { if (rzc) return; rzc = true; requestAnimationFrame(function () { rzc = false; check(); }); });
        b.addEventListener('click', function () { var o = p.classList.toggle('is-open'); b.textContent = o ? 'Minder' : 'Lees verder'; b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      });
      sync(); window.addEventListener('resize', sync);
    });

    // 8. (19-11) knoppen-render weggehaald: knopstijl 1 heeft geen draadmodel meer

    // 9. bouwverslag als zijwaartse rij met tijdlijn
    [].forEach.call(document.querySelectorAll('[data-gt3-rij]'), function (sec) {
      var track = sec.querySelector('[data-gt3-rij-track]');
      var cards = [].slice.call(sec.querySelectorAll('[data-gt3-rij-card]'));
      var names = [].slice.call(sec.querySelectorAll('[data-gt3-rij-goto]'));
      var line = sec.querySelector('.gt3-rij__line span');
      var nowName = sec.querySelector('[data-gt3-rij-name]'), nowCount = sec.querySelector('[data-gt3-rij-count]');
      if (!track || !cards.length) return;
      var cur = -1;
      function pad() { return parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0; }
      function left(i) { return cards[i].offsetLeft - track.offsetLeft - pad(); }
      function go(i) { i = Math.max(0, Math.min(cards.length - 1, i)); track.scrollTo({ left: left(i), behavior: still.matches ? 'auto' : 'smooth' }); }
      function sync() {
        var max = track.scrollWidth - track.clientWidth, x = track.scrollLeft, best = 0, bd = 1e9;
        cards.forEach(function (c, i) { var d = Math.abs(left(i) - x); if (d < bd) { bd = d; best = i; } });
        if (max > 0 && x >= max - 2) best = cards.length - 1;
        if (line) line.style.setProperty('--p', (max > 0 ? Math.min(1, x / max) * 100 : 0) + '%');
        if (line) line.style.width = (max > 0 ? Math.min(1, x / max) * 100 : 0) + '%';
        if (best === cur) return; cur = best;
        names.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.classList.toggle('is-past', i < cur); });
        if (nowName && names[cur]) nowName.textContent = names[cur].textContent;
        if (nowCount) nowCount.textContent = cur + 1;
      }
      track.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
      names.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
      var prev = sec.querySelector('[data-gt3-rij-prev]'), next = sec.querySelector('[data-gt3-rij-next]');
      if (prev) prev.addEventListener('click', function () { go(cur - 1); });
      if (next) next.addEventListener('click', function () { go(cur + 1); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      });
      // slepen met de muis (met de vinger schuift de rij vanzelf)
      var x0 = null, s0 = 0, moved = false;
      track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; x0 = e.clientX; s0 = track.scrollLeft; moved = false; });
      window.addEventListener('pointermove', function (e) {
        if (x0 === null) return;
        if (Math.abs(e.clientX - x0) > 6) { moved = true; track.classList.add('is-drag'); }
        if (moved) track.scrollLeft = s0 - (e.clientX - x0);
      });
      window.addEventListener('pointerup', function () {
        if (x0 === null) return; x0 = null;
        if (moved) { track.classList.remove('is-drag'); sync(); go(cur); }
      });
      jobs.push(function (resize) { if (resize) sync(); });
      sync();
    });

    // binnenkomst: kop, tekst en beeld na elkaar
    var parts = document.querySelectorAll('[data-gt3-in]');
    if ('IntersectionObserver' in window) {
      root.classList.add('gt3-in-ready');
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
      [].forEach.call(parts, function (p) { io.observe(p); });
    }

    // kop verdwijnt bij naar beneden scrollen en komt terug bij omhoog (pas na 500 px, niet als het menu open is)
    if (head) (function () {
      var yNu = function () { return Math.max(sc ? sc.scrollTop : 0, window.scrollY || 0); };
      var last = yNu(), acc = 0;
      document.addEventListener('scroll', function () {
        var y = yNu(), d = y - last; last = y;
        if (y < 500 || document.documentElement.classList.contains('gt-locked')) { head.classList.remove('is-weg'); acc = 0; return; }
        acc = (d > 0) === (acc > 0) ? acc + d : d;
        if (acc > 40) head.classList.add('is-weg'); else if (acc < -20) head.classList.remove('is-weg');
      }, { capture: true, passive: true });
      head.addEventListener('focusin', function () { head.classList.remove('is-weg'); });
    })();

    // (na de kleurwissel, zodat de kop de kleur van dit moment pakt)
    if (head) jobs.push(function () {
      // 2026-11-16: de kop blijft doorzichtig. De tekstkleur volgt wat eronder ligt:
      // boven de film en de reviewfoto licht, boven de footer donker, verder de kleur van de sectie in beeld.
      var line = head.getBoundingClientRect().height / 2;
      var under = function (sel, extra) { var el = document.querySelector(sel); if (!el) return false; var r = el.getBoundingClientRect(); return r.top <= line && r.bottom + (extra || 0) > line; };
      var onLight = root.getAttribute('data-gt3-light') === '1';
      if (under('.gt-film', 70) || under('.gt3-rev__hero')) onLight = false; // 70: het donkere begin van het verloop onder de film
      else if (under('.gt-footer')) onLight = !document.querySelector('.gt-footer--v3');
      head.classList.toggle('is-onlight', onLight);
    });

    jobs.forEach(function (f) { f(true); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', function () { jobs.forEach(function (f) { f(true); }); });
})();
