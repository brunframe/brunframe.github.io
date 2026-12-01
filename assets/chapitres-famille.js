/* Catalogue de l'accueil en chapitres (snippets/chapitre-famille.liquid, assets/chapitres-famille.css) — 30 novembre 2026.
   Chaque chapitre : à son arrivée à l'écran, la photo s'ouvre et le titre monte (classe est-vue) ; tant qu'il est bien à
   l'écran, ses pièces se relaient toutes seules (RELAIS ms chacune, un filet d'or montre le temps) ; on peut aussi les
   faire glisser du doigt. Hors de l'écran ou onglet caché : le relais s'arrête. Il ne retient personne : rien n'est
   épinglé, le défilement reste libre.
   Mouvement réduit ou animations coupées (pas de html.anim) : rien ne bouge, la première pièce reste. */
(() => {
  'use strict';
  if (!document.documentElement.classList.contains('anim')) return;
  const RELAIS = 3400;

  function init(f) {
    if (f.dataset.pret) return;
    const scene = f.querySelector('[data-famille-scene]');
    const pieces = scene ? [...scene.querySelectorAll('[data-piece]')] : [];
    if (!pieces.length) return;
    f.dataset.pret = '1';
    f.style.setProperty('--relais', RELAIS + 'ms');
    let i = Math.max(0, pieces.findIndex((p) => p.classList.contains('est-active')));
    let minuteur = 0, vu = false, glisse = false;
    const n = pieces.length;

    const image = (k) => pieces[k] && pieces[k].querySelector('img');
    // les pièces suivantes ne sont téléchargées qu'à leur tour : leurs adresses attendent dans data-src et data-srcset
    function precharger(k) {
      const img = image(k);
      if (!img) return img;
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      if (img.loading === 'lazy') img.loading = 'eager';
      return img;
    }
    function montrer(k) {
      const avant = pieces[i], apres = pieces[k];
      if (!apres || apres === avant) return;
      apres.classList.add('est-entree');
      void apres.offsetWidth;                           // la pièce qui arrive part de sa pose d'entrée
      avant.classList.remove('est-active');
      avant.classList.add('est-sortie');
      apres.classList.remove('est-entree');
      apres.classList.add('est-active');
      setTimeout(() => avant.classList.remove('est-sortie'), 1100);
      i = k;
      precharger((k + 1) % n);
      relancer();
    }
    function aller(k) {
      const img = precharger(k), go = () => montrer(k);
      if (img && !img.complete && img.decode) img.decode().then(go, go); else go();
    }
    function relancer() {
      clearTimeout(minuteur);
      f.classList.remove('est-relais');
      if (!vu || n < 2 || document.hidden) return;
      void f.offsetWidth;                               // le filet d'or repart de zéro
      f.classList.add('est-relais');
      minuteur = setTimeout(() => aller((i + 1) % n), RELAIS);
    }

    // au doigt : glisser vers la gauche montre la pièce suivante, vers la droite la précédente ; un glissé n'ouvre pas la fiche
    let x0 = null, y0 = 0;
    scene.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; glisse = false; });
    scene.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (n > 1 && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { glisse = true; aller((i + (dx < 0 ? 1 : n - 1)) % n); }
    });
    scene.addEventListener('pointercancel', () => { x0 = null; });
    scene.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); glisse = false; } }, true);

    if (!('IntersectionObserver' in window)) { f.classList.add('est-vue'); vu = true; relancer(); return; }
    new IntersectionObserver((es) => {
      const r = es[es.length - 1].intersectionRatio;
      if (r >= 0.25 && !f.classList.contains('est-vue')) { f.classList.add('est-vue'); precharger((i + 1) % n); }
      const avant = vu;
      vu = r >= 0.45;
      if (vu !== avant) relancer();
    }, { threshold: [0, 0.25, 0.45, 0.7] }).observe(f);
    document.addEventListener('visibilitychange', relancer);
  }

  const tout = (racine) => racine.querySelectorAll('[data-famille]').forEach(init);
  tout(document);
  document.addEventListener('shopify:section:load', (e) => tout(e.target));
})();
