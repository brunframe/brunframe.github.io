/* Le collier en scène (sections/collier-en-scene.liquid, assets/collier-en-scene.css) — 30 novembre 2026.
   Un film en trois plans qui se joue tout seul, une fois, quand la scène arrive à l'écran (demande du propriétaire, le
   soir du 30 novembre : « elle n'a pas besoin du scroll pour avancer, elle avance toute seule », « ne force pas les gens
   à la regarder », et « à la fin ça doit rester sur l'image du collier porté, la vidéo ne recommence pas »). Rien n'est
   épinglé : on passe devant sans l'attendre. Hors de l'écran il s'arrête ; au retour il reprend au pendentif, tant qu'il
   n'est pas allé au bout. Une fois au bout, la dernière image (le collier porté, la signature, le lien) reste, pour
   toujours. Chaque plan se joue à sa vitesse réelle, entre deux arrêts (PAUSES). q va de 0 à 1 le long du film :
     0,00 le pendentif seul ;
     0,06 l'accord : la chaîne descend, se prend dans la bélière et soulève le pendentif (collier-film-accord.mp4) (repos 0,44)
     0,46 la caméra recule d'un trait jusqu'au collier entier (son plan prend le relais du gros plan)            (repos 0,66)
     0,68 la caméra descend vers la femme en filant ; 0,85 le collier tombe et se pose sur elle
          (collier-film-chute.mp4) ; la signature et le lien.                                                     (repos 1)
   Les deux films sont de vraies prises animées (Google Flow, à partir des plans du propriétaire, montées par
   scripts/collier-en-scene/films.py) : leur première et leur dernière image sont les plans fixes de la scène, ils se
   posent dessus en fondu. Quand un film ne peut pas jouer (économie d'énergie de l'iPhone, réseau lent, autre image
   choisie dans l'éditeur), le passage se fait en fondu entre ces deux plans.
   Entre les films, tout est en 2D dans la toile des plans (1086 x 1448) : le collier tendu est le plan du pendentif et
   une chaîne faite d'un vrai motif de maillons (collier-maillons.webp) répété le long de sa courbe, la bélière
   redessinée par-dessus. Sur la photo portée, un calque (collier-porte-nu.webp, scripts/collier-en-scene/chute.py)
   cache le collier tant qu'il n'est pas tombé.
   Mouvement réduit ou animations coupées : rien ne tourne, la dernière image reste (voir le CSS). */
(() => {
  'use strict';
  if (!document.documentElement.classList.contains('anim')) return;

  const W = 1086, H = 1448;                         // la toile des plans
  const TROU = [548, 340];                          // le jour de la bélière, dans le plan du pendentif
  const BELIERE = [496, 292, 108, 112];             // le cadre de l'image de la bélière
  const MOTIF = 202, HAUT = 150, EPAISSEUR = 110;   // l'image des maillons : longueur du motif, hauteur, épaisseur de la chaîne
  const ECH = 30 / EPAISSEUR;                       // dans le plan du pendentif, la chaîne fait 30 px d'épaisseur (1/26 du pendentif)
  const PAS = MOTIF * ECH, MARGE = 96;              // un motif le long de la chaîne ; la marge de son ombre floue
  // caméras : [échelle, x, y]. CAM1 : gros plan du collier tendu (la dernière image du film de l'accord).
  // CAM2 : le pendentif du gros plan posé sur celui du collier entier.
  const CAM1 = [1.15, -87, 135], CAM2 = [0.235, 406.5, 1112.1];
  // la forme de la chaîne du collier entier, mesurée sur son plan (scripts/collier-en-scene/calques.py) et ramenée au
  // plan du pendentif : à la hauteur h au-dessus de la bélière, chaque brin est à ECART * h^COURBE de l'axe, qui penche à peine
  const ECART = 3.398, COURBE = 0.635, PENCHE = 0.0061;
  // les moments, le long du film
  const M = { accord: [0.06, 0.44], recul: [0.46, 0.64], bascule: [0.68, 0.84], chute: [0.85, 1] };
  // le tempo. REPOS : les arrêts du film (le dernier est l'arrivée : il y reste). PAUSES : combien de temps (ms) on reste
  // aux trois premiers avant le plan suivant. PLANS : [début, fin, secondes] de chaque passage (l'accord et la chute : la
  // durée du fondu qui remplace leur film ; quand le film joue, c'est lui qui donne l'heure).
  const REPOS = [0, 0.44, 0.66, 1], PAUSES = [1500, 700, 900];
  const PLANS = [[0, 0.06, 0.3], [0.06, 0.44, 0.9], [0.44, 0.66, 1], [0.66, 0.85, 0.9], [0.85, 1, 0.9]];
  // la photo portée (en pixels de la photo)
  const CADRE_P = [1.4, -369.6, -579.6];            // son cadre final : du bas du visage au haut du buste (celui du film de la chute)
  const BASCULE = 2178;                             // ce que la caméra descend, du collier entier jusqu'à elle
  const BEL_P = [647, 1270];                        // la bélière du collier porté

  const borne = (x) => Math.min(1, Math.max(0, x));
  const part = (p, a, b) => borne((p - a) / (b - a));
  const doux = (u) => u * u * (3 - 2 * u);
  const mele = (a, b, u) => a + (b - a) * u;

  // une ligne brisée : ses longueurs cumulées et l'angle de sa route, déroulé (il ne saute jamais d'un tour)
  function ligne(pts) {
    const cum = [0], ang = [];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (i) t += 2 * Math.PI * Math.round((ang[i - 1] - t) / (2 * Math.PI));
      ang.push(t);
    }
    return { pts, cum, ang, long: cum[cum.length - 1] };
  }
  // son point à la distance d du départ : [x, y, angle]
  function en(l, d) {
    let a = 0, b = l.cum.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (l.cum[m] <= d) a = m; else b = m; }
    const u = borne((d - l.cum[a]) / Math.max(1e-6, l.cum[b] - l.cum[a])), A = l.pts[a], B = l.pts[b];
    return [mele(A[0], B[0], u), mele(A[1], B[1], u), mele(l.ang[a], l.ang[b], u)];
  }
  // un brin du collier tendu, de la bélière vers le haut (points serrés près d'elle, où il tourne)
  function brin(sens) {
    const pts = [];
    for (let i = 0; i <= 150; i++) { const h = 6200 * Math.pow(i / 150, 2.4); pts.push([TROU[0] + PENCHE * h + sens * ECART * Math.pow(h, COURBE), TROU[1] - h]); }
    return ligne(pts);
  }
  // l'image divisée par deux, n fois : pour les maillons dessinés tout petits (sinon ils scintillent)
  function reduire(img, n) {
    let src = img, w = img.width, h = img.height;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('canvas');
      c.width = w = Math.ceil(w / 2); c.height = h = Math.ceil(h / 2);
      c.getContext('2d').drawImage(src, 0, 0, w, h);
      src = c;
    }
    return src;
  }
  // sa silhouette floue, seule : l'image est dessinée hors champ, il n'en reste que l'ombre
  function ombrer(img, w, h, marge, flou, couleur, q) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.ceil((w + 2 * marge) * q); c.height = Math.ceil((h + 2 * marge) * q);
    x.shadowColor = couleur; x.shadowBlur = flou * q; x.shadowOffsetX = 5000;
    x.drawImage(img, marge * q - 5000, marge * q, w * q, h * q);
    return c;
  }

  function init(scene) {
    if (scene.dataset.pret) return;
    const q1 = (s) => scene.querySelector(s);
    const plateau = q1('[data-plateau]'), vue = q1('.scene__vue'), toile = q1('[data-chaine]');
    const pendentif = q1('[data-pendentif]'), entier = q1('[data-entier]'), porte = q1('[data-porte]'), nu = q1('[data-nu]');
    const titres = [...scene.querySelectorAll('[data-titre]')], pied = q1('[data-pied]');
    if (!plateau || !vue || !toile || !pendentif || !entier || !porte || !nu || !toile.getContext) return;
    scene.dataset.pret = '1';
    const ctx = toile.getContext('2d');
    const maillons = new Image(), beliere = new Image();
    let petit, ombre;                               // les maillons réduits quatre fois, et leur ombre
    let charge = false, k = 1;                      // k : pixels du canvas par point de la toile
    const photoLibre = scene.hasAttribute('data-porte-libre');   // une autre photo portée choisie dans l'éditeur : son collier est déjà dessus
    // les films : chacun couvre un passage de q. Absent de la page si une autre image a été choisie dans l'éditeur.
    const films = [['accord', M.accord], ['chute', M.chute]].map(([nom, m]) => ({ el: q1(`[data-film="${nom}"]`), q0: m[0], q1: m[1], refus: false, depuis: 0 })).filter((f) => f.el);
    let film = null;                                // celui qui joue

    const NG = brin(-1), ND = brin(1);              // le collier tendu
    const tuiles = new Float32Array(3 * 700);
    let nb = 0;
    let balance = 0, vBalance = 0;                  // le collier entier pendu : son balancement quand la caméra part
    let posCam = 0, posAvant = 0, file = 0;         // la caméra : où elle est, et le flou de son filé

    function tailler() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const l = Math.round(plateau.clientWidth * dpr), h = Math.round(plateau.clientHeight * dpr);
      if (l === toile.width && h === toile.height) return false;   // la barre d'adresse du téléphone qui se replie ne change rien au plateau
      toile.width = l;
      toile.height = h;
      k = l / W;
      return true;
    }

    const poser = (el, c, suite) => { el.style.transform = `translate(${(c[1] / W * 100).toFixed(3)}%, ${(c[2] / H * 100).toFixed(3)}%) scale(${c[0].toFixed(5)})${suite || ''}`; };
    let dessine = false;
    const vider = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, toile.width, toile.height); };
    const effacer = () => { if (dessine) { vider(); dessine = false; } };

    // le collier tendu : ses deux brins, de la bélière jusqu'au-dessus du cadre (un motif de maillons après l'autre,
    // leur ombre d'abord), puis la bélière par-dessus : la chaîne passe dans l'anneau
    function tendu(cam) {
      const e = cam[0] * k, g = e * ECH, bord = 70 * cam[0];
      const etendue = Math.min(NG.long, (cam[0] * TROU[1] + cam[2] + 90) / cam[0] * 1.12 + 80);
      const net = g * MOTIF < 70 ? petit : maillons, loin = 15.6 * e, w = MOTIF + 3;
      vider();
      dessine = true;
      nb = 0;
      for (const N of [NG, ND]) {
        for (let d = PAS / 2; d < etendue && nb < 700; d += PAS) {
          const n = en(N, d), X = cam[0] * n[0] + cam[1], Y = cam[0] * n[1] + cam[2];
          if (X < -bord || X > W + bord || Y < -bord || Y > H + bord) continue;
          tuiles[3 * nb] = X * k; tuiles[3 * nb + 1] = Y * k; tuiles[3 * nb + 2] = n[2] + (N === NG ? Math.PI : 0);   // l'image des maillons regarde toujours vers le même bout
          nb++;
        }
      }
      for (const passe of [0, 1]) {
        ctx.globalAlpha = passe ? 1 : 0.34;
        for (let i = 0; i < nb; i++) {
          const a = tuiles[3 * i + 2], co = Math.cos(a) * g, si = Math.sin(a) * g;
          if (passe) { ctx.setTransform(co, si, -si, co, tuiles[3 * i], tuiles[3 * i + 1]); ctx.drawImage(net, -w / 2, -HAUT / 2, w, HAUT); }
          else { ctx.setTransform(co, si, -si, co, tuiles[3 * i] + 0.64 * loin, tuiles[3 * i + 1] + 0.77 * loin); ctx.drawImage(ombre, -MOTIF / 2 - MARGE, -HAUT / 2 - MARGE, MOTIF + 2 * MARGE, HAUT + 2 * MARGE); }
        }
      }
      ctx.setTransform(e, 0, 0, e, cam[1] * k, cam[2] * k);
      ctx.drawImage(beliere, BELIERE[0], BELIERE[1], BELIERE[2], BELIERE[3]);
    }

    function rendre(p) {
      // la caméra : du plan du pendentif au gros plan du collier tendu (ce que montre le film de l'accord), puis le recul
      // d'un trait (vite d'abord, longue fin)
      const m = doux(part(p, M.accord[0], M.accord[1])), recul = 1 - Math.pow(1 - part(p, M.recul[0], M.recul[1]), 3);
      let cam = [mele(1, CAM1[0], m), CAM1[1] * m, CAM1[2] * m];
      if (recul > 0) {                              // recul : l'échelle change en proportion, la bélière glisse d'une place à l'autre
        const e = CAM1[0] * Math.pow(CAM2[0] / CAM1[0], recul);
        const vx = mele(CAM1[0] * TROU[0] + CAM1[1], CAM2[0] * TROU[0] + CAM2[1], recul), vy = mele(CAM1[0] * TROU[1] + CAM1[2], CAM2[0] * TROU[1] + CAM2[2], recul);
        cam = [e, vx - e * TROU[0], vy - e * TROU[1]];
      }
      const gros = 1 - doux(part(p, 0.568, 0.64));  // le gros plan (pendentif et chaîne dessinée) s'efface dans le collier entier
      pendentif.style.opacity = gros.toFixed(3);
      // le plan du pendentif est en or rose, celui du collier entier en doré vieilli : pendant le recul, la teinte
      // glisse de l'un vers l'autre au lieu de changer d'un coup au moment du relais
      const teinte = doux(part(p, 0.46, 0.586));
      pendentif.style.filter = teinte > 0 ? `hue-rotate(${(13 * teinte).toFixed(1)}deg) saturate(${(1 + 0.12 * teinte).toFixed(3)})` : '';
      poser(pendentif, cam);

      // le collier entier : calé sur le gros plan qui recule, puis il reste en haut quand la caméra descend vers la femme
      const descend = doux(part(p, M.bascule[0], M.bascule[1]));
      entier.style.opacity = doux(part(p, 0.532, 0.622)).toFixed(3);
      if (recul < 1) poser(entier, [cam[0] / CAM2[0], cam[1] - cam[0] / CAM2[0] * CAM2[1], cam[2] - cam[0] / CAM2[0] * CAM2[2]]);
      else poser(entier, [1, 0, -BASCULE * descend], ` translate(50%, -100%) rotate(${balance.toFixed(3)}deg) translate(-50%, 100%)`);   // pendu plus haut que le cadre, il se balance
      // la photo portée monte dans le cadre (elle arrive un rien plus grande et se pose à sa taille, autour de la place de
      // la bélière : la caméra s'installe). Le calque cache son collier : il s'en va sous le film de la chute, ou en fondu.
      const ep = CADRE_P[0] * (1 + 0.04 * (1 - descend));
      const cp = [ep, CADRE_P[1] + (CADRE_P[0] - ep) * BEL_P[0], CADRE_P[2] + (CADRE_P[0] - ep) * BEL_P[1] + BASCULE * (1 - descend)];
      poser(porte, cp);
      poser(nu, cp);
      porte.style.opacity = descend > 0 ? '1' : '0';
      nu.style.opacity = descend > 0 && !photoLibre ? (1 - doux(part(p, M.chute[0], 0.95))).toFixed(3) : '0';
      posCam = BASCULE * descend - 520 * Math.log(cam[0]);   // pour le filé : ce que la caméra parcourt (descente et changement d'échelle)

      // les titres : chacun monte en se mettant au point, puis s'en va par le haut en se brouillant
      const fin = doux(part(p, 0.93, 1)), entre = [1, doux(part(p, 0.2, 0.3)), fin], sort = [doux(part(p, 0.12, 0.2)), doux(part(p, 0.66, 0.7)), 0];
      for (const t of titres) {
        const i = (+t.dataset.titre || 1) - 1, e = entre[i], s = sort[i], flou = (1 - e) * 7 + s * 7;
        t.style.opacity = (e * (1 - s)).toFixed(3);
        t.style.transform = `translate3d(0, ${((1 - e) * 18 - s * 18).toFixed(1)}px, 0)`;
        t.style.filter = flou > 0.05 ? `blur(${flou.toFixed(1)}px)` : '';
      }
      if (pied) {
        pied.style.opacity = fin.toFixed(3);
        pied.style.transform = `translate3d(0, ${((1 - fin) * 16).toFixed(1)}px, 0)`;
        pied.style.pointerEvents = fin > 0.5 ? 'auto' : 'none';
      }

      // la chaîne dessinée arrive avec le gros plan (sous le film de l'accord, ou en fondu) et s'efface avec lui
      if (charge && m > 0 && gros > 0 && recul < 1) { toile.style.opacity = (m * gros).toFixed(3); tendu(cam); }
      else effacer();
    }

    // Le film avance seul : q va de repos en repos (REPOS), chaque plan à sa vitesse (PLANS), un film joue quand il y en a un ;
    // à chaque repos on attend PAUSES[vise], puis on vise le suivant. Au dernier, c'est fini : l'image reste.
    let vise = 0, q = -1, raf = 0, dernier = 0, attente = 0, reveil = 0, actif = false, fini = false, vu = 0;
    function avancer(but, dt) {
      let reste = dt;
      for (let n = 0; n < 8 && reste > 0 && q !== but; n++) {
        const pl = PLANS.find((x) => q >= x[0] && q < x[1]);
        if (!pl) { q = but; break; }
        const arret = Math.min(pl[1], but), vit = (pl[1] - pl[0]) / pl[2], d = arret - q;
        if (d <= vit * reste) { reste -= d / vit; q = arret; } else { q += vit * reste; reste = 0; }
      }
    }
    // un film joue : c'est lui qui donne l'heure. Il n'est montré qu'une fois parti ; s'il est refusé (économie d'énergie)
    // ou ne démarre pas, on y renonce et le fondu prend la suite.
    function arreter() {
      if (!film) return;
      film.el.pause();
      film.el.classList.remove('est-joue');
      film = null;
    }
    function jouer(f, t) {
      const v = f.el;
      if (film !== f) {
        arreter();
        film = f;
        f.depuis = t;
        v.currentTime = 0;
        const lecture = v.play();
        if (lecture) lecture.catch((e) => { if (!e || e.name !== 'AbortError') f.refus = true; });
      }
      const duree = v.duration || 1e9;
      if (v.currentTime > 0.03) v.classList.add('est-joue');
      else if (t - f.depuis > 1200) f.refus = true;
      q = Math.max(q, f.q0 + (f.q1 - f.q0) * Math.min(1, v.currentTime / duree));
      if (v.ended || v.currentTime >= duree - 0.04) { q = f.q1; arreter(); }
    }
    // la mise au point : à chaque départ, l'image se pose en se précisant
    function miseAuPoint() { plateau.classList.remove('est-au-point'); void plateau.offsetWidth; plateau.classList.add('est-au-point'); }
    // une image du film. Rend vrai s'il faut rester éveillé (ça bouge) ; sinon la scène attend `attente`, ou elle est finie.
    function etape(t) {
      const dt = Math.min(64, Math.max(1, t - dernier)) / 1000, debut = q < 0, qAvant = q, but = REPOS[vise];
      dernier = t;
      const f = !debut && but > q && films.find((x) => !x.refus && q >= x.q0 && q < x.q1);
      if (f) jouer(f, t);
      else {
        arreter();
        if (debut) q = but; else if (q !== but) avancer(but, dt);
      }
      // le collier pendu penche quand la caméra part vers la femme, puis se balance
      const allure = debut ? 0 : Math.max(-1, Math.min(1, (q - qAvant) / dt * 9));
      const viseB = q > 0.64 && q < 0.9 ? 0.45 * allure : 0;
      if (debut) { balance = viseB; vBalance = 0; } else { vBalance += ((viseB - balance) * 16 - vBalance * 2) * dt; balance += vBalance * dt; }
      rendre(q);
      // le filé : quand la caméra va vite (recul, descente), l'image se floute, comme une vraie prise
      const trajet = debut ? 0 : Math.abs(posCam - posAvant) / dt * plateau.clientWidth / W;
      posAvant = posCam;
      file = debut ? 0 : file + (Math.min(6.5, trajet / 180) - file) * (1 - Math.exp(-dt / 0.05));
      vue.style.filter = file > 0.4 ? `blur(${file.toFixed(1)}px)` : '';
      if (q !== but || film) return true;
      const calme = file <= 0.4 && Math.abs(vBalance) <= 0.004 && Math.abs(viseB - balance) <= 0.004;
      if (vise === REPOS.length - 1) { fini = calme; return !calme; }   // arrivé : la dernière image reste
      if (!attente) attente = t + PAUSES[vise];
      if (t < attente) return !calme;
      attente = 0;
      vise++;
      return true;
    }
    function image(t) {
      raf = 0;
      if (!actif) return;
      const eveille = etape(t);
      if (fini) { actif = false; return; }          // le film est allé au bout : plus rien ne tourne
      if (eveille) raf = requestAnimationFrame(image);
      else reveil = setTimeout(demander, Math.max(0, attente - performance.now()));
    }
    const demander = () => { if (actif && !raf) { dernier = performance.now(); raf = requestAnimationFrame(image); } };
    // le départ : le pendentif seul, le premier titre
    function repartir() { q = -1; vise = 0; etape(performance.now()); attente = 0; }
    // à l'écran : il tourne (au pendentif s'il n'a pas commencé). Hors de l'écran (ou onglet caché) : il s'arrête, et un film
    // en cours reprendra son plan au début. Une fois fini, il ne repart jamais.
    function reprendre() { if (actif || fini) return; actif = true; attente = 0; if (q <= 0 && vise === 0) miseAuPoint(); demander(); }
    function pause() {
      if (fini) return;
      actif = false;
      cancelAnimationFrame(raf); raf = 0;
      clearTimeout(reveil);
      if (film) { q = film.q0; arreter(); }
      attente = 0;
    }

    scene.classList.add('est-animee');
    tailler();
    window.addEventListener('resize', () => { if (!tailler()) return; q = -1; if (actif) demander(); else if (fini) etape(performance.now()); else repartir(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (vu >= 0.35) reprendre(); });
    for (const f of films) f.el.src = f.el.dataset.src;   // (sans cette scène animée, les films ne sont jamais demandés)
    maillons.src = scene.dataset.maillons;
    beliere.src = scene.dataset.beliere;
    Promise.all([maillons.decode(), beliere.decode()]).then(() => {
      petit = reduire(maillons, 2);
      ombre = ombrer(maillons, MOTIF, HAUT, MARGE, 55, 'rgb(96, 62, 34)', 1 / 3);
      charge = true; q = -1; demander();
    }).catch(() => {});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        vu = es[es.length - 1].intersectionRatio;
        if (document.hidden) return;
        if (vu >= 0.35) reprendre();
        else if (vu < 0.1) { pause(); if (vu === 0 && !fini) repartir(); }   // sorti de l'écran : le départ est déjà là au retour
      }, { threshold: [0, 0.1, 0.35] }).observe(scene);
    } else { vu = 1; reprendre(); }
  }

  document.querySelectorAll('[data-scene]').forEach(init);
  document.addEventListener('shopify:section:load', (e) => e.target.querySelectorAll('[data-scene]').forEach(init));
})();
