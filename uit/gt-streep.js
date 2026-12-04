/* Het gouden streepje onder de koppen (2026-12-01, ja van Wieger: de gouden lijn, maar subtieler, op alle pagina's behalve de homepage).
   Onder elke tussenkop (h2) in de pagina tekent zich één keer een kort gouden streepje van links naar rechts, op het moment dat de kop in beeld komt.
   Zelfde goud en dikte als de ontwerplijn van de homepage (assets/gt-lijn.js). Geen punt, niets langs de randen.
   Geladen op alle pagina's behalve de homepage door layout/theme.liquid. Uitzetten om te vergelijken: ?lijn=0 in het adres (zelfde schakelaar als de homepage).
   Zonder javascript of met "minder beweging" aan: geen tekenen (zonder javascript geen streepje, met minder beweging staat het er meteen). */
(function () {
  var m = /[?&]lijn=([01])/.exec(location.search);
  try { if (m) sessionStorage.setItem('gt-lijn', m[1]); } catch (e) {}
  var uit = m ? m[1] === '0' : (function () { try { return sessionStorage.getItem('gt-lijn') === '0'; } catch (e) { return false; } })();
  if (uit) return;
  function start() {
    var main = document.getElementById('MainContent') || document.querySelector('main'); if (!main || document.getElementById('gt-streep-css')) return;
    var koppen = [].slice.call(main.querySelectorAll('h2')); if (!koppen.length) return;
    var css = document.createElement('style'); css.id = 'gt-streep-css';
    css.textContent = '.gt-streep::after{content:"";display:block;width:clamp(44px,4.2vw,68px);height:1.5px;margin-top:.42em;border-radius:1px;background:#c79a45;transform:scaleX(0);transform-origin:left center;transition:transform 1.1s cubic-bezier(.22,.7,.2,1) .18s}'
      + '.gt-streep--mid::after{margin-left:auto;margin-right:auto;transform-origin:center}'
      + '.gt-streep.is-getekend::after{transform:none}'
      + '@media (prefers-reduced-motion: reduce){.gt-streep::after{transition:none;transform:none}}';
    document.head.appendChild(css);
    koppen.forEach(function (h) { h.classList.add('gt-streep'); if (getComputedStyle(h).textAlign === 'center') h.classList.add('gt-streep--mid'); });
    if (!('IntersectionObserver' in window)) { koppen.forEach(function (h) { h.classList.add('is-getekend'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-getekend'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -14% 0px', threshold: 0.6 });
    koppen.forEach(function (h) { io.observe(h); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
