/* De gouden ontwerplijn (proef 2026-11-30, idee 2 van de wow-factor; Wieger koos "2").
   Eén dunne gouden lijn tekent zich door de homepage terwijl je scrolt, als een potloodlijn uit het ontwerp:
   hij begint onder de grote foto, loopt om en om langs de linker- en rechterrand van de delen, steekt over op de naad
   tussen twee delen en eindigt boven "Wij komen bij u langs". Voorop loopt een gouden punt.
   Sinds 30-11-2026 (ja van Wieger) voor alle bezoekers aan. Uitzetten om te vergelijken: ?lijn=0 in het adres (blijft uit tot het tabblad dicht gaat; ?lijn=1 zet weer aan).
   Geladen op de homepage door layout/theme.liquid. Raakt niets aan: ligt als los svg-vel over de pagina, klikken gaat er dwars doorheen. */
(function () {
  var m = /[?&]lijn=([01])/.exec(location.search);
  try { if (m) sessionStorage.setItem('gt-lijn', m[1]); } catch (e) {}
  var uit = m ? m[1] === '0' : (function () { try { return sessionStorage.getItem('gt-lijn') === '0'; } catch (e) { return false; } })();
  if (uit) return;
  function start() {
    var main = document.getElementById('MainContent') || document.querySelector('main'); if (!main || main.querySelector('.gt-lijn')) return;
    var delen = [].slice.call(main.querySelectorAll(':scope > .shopify-section')).filter(function (s) { return s.offsetHeight > 40; });
    if (delen.length < 4) return;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'), spoor = document.createElementNS(NS, 'path'), lijn = document.createElementNS(NS, 'path'), punt = document.createElementNS(NS, 'circle');
    svg.setAttribute('class', 'gt-lijn'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;pointer-events:none;z-index:6;overflow:visible';
    spoor.setAttribute('fill', 'none'); spoor.setAttribute('stroke', '#b18435'); spoor.setAttribute('stroke-opacity', '.14'); spoor.setAttribute('stroke-width', '1');
    lijn.setAttribute('fill', 'none'); lijn.setAttribute('stroke', '#c79a45'); lijn.setAttribute('stroke-width', '1.5'); lijn.setAttribute('stroke-linecap', 'round');
    punt.setAttribute('r', '4.5'); punt.setAttribute('fill', '#c79a45');
    svg.appendChild(spoor); svg.appendChild(lijn); svg.appendChild(punt);
    if (getComputedStyle(main).position === 'static') main.style.position = 'relative';
    main.appendChild(svg);

    var lengte = 0, tabel = [], hoogte = 0;
    function bouw() {
      var W = main.clientWidth, top0 = main.getBoundingClientRect().top;
      hoogte = main.scrollHeight;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + hoogte); svg.style.height = hoogte + 'px';
      var goot = Math.max(0, (W - 1320) / 2), x1 = Math.round(Math.max(7, Math.min(W * 0.024, goot > 60 ? goot * 0.5 : 30, W < 700 ? 7 : 999))), xL = x1, xR = W - x1;
      var r = delen.map(function (s) { var b = s.getBoundingClientRect(); return { top: b.top - top0, bottom: b.bottom - top0 }; });
      // deel 0 is de grote foto: de lijn begint aan de onderrand daarvan, links
      var d = 'M' + xL + ' ' + Math.round(r[0].bottom), links = true, laatste = r.length - 1;
      for (var i = 1; i < laatste; i++) {
        var naad = Math.round(r[i].bottom), k = Math.min(90, (r[i].bottom - r[i].top) * 0.18, (r[i + 1].bottom - r[i + 1].top) * 0.18);
        var van = links ? xL : xR;
        d += ' L' + van + ' ' + Math.round(naad - k);
        if (i === laatste - 1) {
          // einde: van de rand naar het midden, boven het laatste deel (de kennismaking)
          var mid = Math.round(W / 2), eind = Math.round(naad + Math.min(46, (r[laatste].bottom - r[laatste].top) * 0.06));
          d += ' C' + van + ' ' + naad + ' ' + mid + ' ' + naad + ' ' + mid + ' ' + eind;
        } else {
          var naar = links ? xR : xL; // oversteken precies op de naad tussen twee delen
          d += ' C' + van + ' ' + naad + ' ' + naar + ' ' + naad + ' ' + naar + ' ' + Math.round(naad + k);
          links = !links;
        }
      }
      spoor.setAttribute('d', d); lijn.setAttribute('d', d);
      lengte = lijn.getTotalLength();
      lijn.style.strokeDasharray = lengte + ' ' + lengte;
      tabel = []; var stappen = Math.max(200, Math.round(lengte / 6));
      for (var j = 0; j <= stappen; j++) { var l = lengte * j / stappen, p = lijn.getPointAtLength(l); tabel.push([p.y, l]); }
      teken();
    }
    // welke lengte hoort bij een hoogte op de pagina (de lijn loopt nooit terug omhoog)
    function bijHoogte(y) {
      if (!tabel.length || y <= tabel[0][0]) return 0; if (y >= tabel[tabel.length - 1][0]) return lengte;
      var a = 0, b = tabel.length - 1; while (b - a > 1) { var c = (a + b) >> 1; if (tabel[c][0] <= y) a = c; else b = c; }
      var t = (y - tabel[a][0]) / Math.max(0.001, tabel[b][0] - tabel[a][0]); return tabel[a][1] + t * (tabel[b][1] - tabel[a][1]);
    }
    var doel = 0, nu = 0, raf = null;
    function teken() {
      var y = -main.getBoundingClientRect().top + innerHeight * 0.66;
      doel = bijHoogte(y); if (!raf) raf = requestAnimationFrame(stap);
    }
    function stap() {
      raf = null; nu += (doel - nu) * 0.22; if (Math.abs(doel - nu) < 0.6) nu = doel;
      lijn.style.strokeDashoffset = (lengte - nu);
      var p = lijn.getPointAtLength(nu); punt.setAttribute('cx', p.x); punt.setAttribute('cy', p.y);
      punt.style.opacity = nu <= 1 || nu >= lengte - 1 ? (nu >= lengte - 1 ? 1 : 0) : 1;
      if (nu !== doel) raf = requestAnimationFrame(stap);
    }
    window.addEventListener('scroll', teken, { passive: true, capture: true });
    var wacht = null; function opnieuw() { clearTimeout(wacht); wacht = setTimeout(bouw, 120); }
    window.addEventListener('resize', opnieuw); window.addEventListener('load', opnieuw);
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { if (Math.abs(main.scrollHeight - hoogte) > 4) opnieuw(); }); delen.forEach(function (s) { ro.observe(s); }); }
    bouw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
