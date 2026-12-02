/* Hanoukka : huit soirs, huit cadeaux (sections/hanoukka.liquid, assets/hanoukka.css) — 2 décembre 2026.
   À l'arrivée à l'écran : la hanoukkia se dessine, le chamach puis le premier soir s'allument ; ensuite les soirs se jouent
   seuls, une fois (SOIR ms chacun) : une lumière de plus, le cadeau du soir. Au dernier soir, tout reste allumé.
   Un appui sur une branche, un glissé sur la photo ou le focus dans la section (clavier) : la lecture s'arrête, la personne a la
   main. Hors de l'écran ou onglet caché : la lecture attend. Rien n'est épinglé, le défilement reste libre.
   Sans html.anim (mouvement réduit) : rien ne se joue seul ; les branches et le glissé marchent quand même. */
(() => {
  'use strict';
  const SOIR = 3200;
  const anim = document.documentElement.classList.contains('anim');

  function init(s) {
    if (s.dataset.pret) return;
    const scene = s.querySelector('[data-hanoukka-scene]');
    const pieces = scene ? [...scene.querySelectorAll('[data-piece]')] : [];
    if (!pieces.length) return;
    s.dataset.pret = '1';
    s.style.setProperty('--soir', SOIR + 'ms');
    const branches = [...s.querySelectorAll('.hanoukka__branche')];
    const lien = s.querySelector('[data-hanoukka-lien]');
    const soirs = pieces.map((p) => Number(p.dataset.piece));           // les soirs qui ont un cadeau, dans l'ordre
    const piece = (n) => pieces[soirs.indexOf(n)];
    let courant = soirs[0], minuteur = 0, vu = false, main = !anim;

    const rang = (b) => Number(b.dataset.branche || b.dataset.rang);
    function allumer(n) {
      branches.forEach((b) => {
        b.classList.toggle('est-allumee', rang(b) <= n);
        if (b.dataset.branche) b.setAttribute('aria-pressed', String(rang(b) === n));
      });
    }
    // les cadeaux suivants ne sont téléchargés qu'à leur tour (snippets/image-differee.liquid)
    function precharger(n) {
      const img = piece(n) && piece(n).querySelector('img');
      if (!img) return img;
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      if (img.loading === 'lazy') img.loading = 'eager';
      return img;
    }
    function montrer(n) {
      const avant = piece(courant), apres = piece(n);
      if (!apres) return;
      if (apres !== avant) {
        apres.classList.add('est-entree');
        void apres.offsetWidth;                         // le cadeau qui arrive part de sa pose d'entrée
        avant.classList.remove('est-active');
        avant.classList.add('est-sortie');
        avant.setAttribute('aria-hidden', 'true');
        avant.tabIndex = -1;
        apres.classList.remove('est-entree');
        apres.classList.add('est-active');
        apres.removeAttribute('aria-hidden');
        apres.removeAttribute('tabindex');
        setTimeout(() => avant.classList.remove('est-sortie'), 1100);
      }
      courant = n;
      allumer(n);
      if (lien) lien.href = apres.getAttribute('href');
      const suivant = soirs[soirs.indexOf(n) + 1];
      if (suivant) precharger(suivant);
    }
    function aller(n) {
      const img = precharger(n), go = () => { montrer(n); lecture(); };
      if (img && !img.complete && img.decode) img.decode().then(go, go); else go();
    }
    function lecture() {
      clearTimeout(minuteur);
      s.classList.remove('est-lecture');
      const suivant = soirs[soirs.indexOf(courant) + 1];
      if (main || !vu || document.hidden || !suivant) return;
      void s.offsetWidth;                               // l'image du soir repart de sa taille
      s.classList.add('est-lecture');
      // le premier soir dure le temps de l'entrée en plus
      minuteur = setTimeout(() => aller(suivant), s.classList.contains('est-prete') ? SOIR : SOIR + 1600);
    }
    function prendreLaMain() {
      if (main) return;
      main = true;
      lecture();
    }

    branches.forEach((b) => {
      if (!b.dataset.branche) return;
      b.disabled = false;
      b.addEventListener('click', () => { prendreLaMain(); aller(rang(b)); });
    });
    s.addEventListener('focusin', prendreLaMain);
    // au clavier, dans la hanoukkia : flèche gauche, le soir suivant (dir="rtl" : les soirs avancent vers la gauche)
    const menora = s.querySelector('.hanoukka__menora');
    if (menora) menora.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const n = soirs[soirs.indexOf(courant) + (e.key === 'ArrowLeft' ? 1 : -1)];
      if (!n) return;
      e.preventDefault();
      aller(n);
      const bouton = s.querySelector(`[data-branche="${n}"]`);
      if (bouton) bouton.focus();
    });

    // au doigt : glisser vers la gauche montre le soir suivant, vers la droite le précédent ; un glissé n'ouvre pas la fiche
    let x0 = null, y0 = 0, glisse = false;
    scene.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; glisse = false; });
    scene.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0, k = soirs.indexOf(courant);
      x0 = null;
      if (soirs.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        glisse = true;
        prendreLaMain();
        aller(soirs[(k + (dx < 0 ? 1 : soirs.length - 1)) % soirs.length]);
      }
    });
    scene.addEventListener('pointercancel', () => { x0 = null; });
    scene.addEventListener('click', (e) => { if (glisse) { e.preventDefault(); glisse = false; } }, true);

    allumer(courant);
    if (!anim) return;
    if (!('IntersectionObserver' in window)) { s.classList.add('est-vue', 'est-prete'); vu = true; lecture(); return; }
    new IntersectionObserver((es) => {
      const r = es[es.length - 1].intersectionRatio;
      if (r >= 0.25 && !s.classList.contains('est-vue')) {
        s.classList.add('est-vue');
        setTimeout(() => s.classList.add('est-prete'), 2600);   // fin de l'entrée : les lumières suivantes s'allument sans délai
        const suivant = soirs[1];
        if (suivant) precharger(suivant);
      }
      const avant = vu;
      vu = r >= 0.45;
      if (vu !== avant) lecture();
    }, { threshold: [0, 0.25, 0.45, 0.7] }).observe(s);
    document.addEventListener('visibilitychange', lecture);
  }

  const tout = (racine) => racine.querySelectorAll('[data-hanoukka]').forEach(init);
  tout(document);
  document.addEventListener('shopify:section:load', (e) => tout(e.target));
})();
