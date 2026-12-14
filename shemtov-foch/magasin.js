// Horaires, heure du vendredi et liste de courses. Rien n'est envoyé : tout se calcule et se garde sur le téléphone.
(() => {
  const TEL = "03 88 11 96 92";
  // Jours où l'horaire doit être confirmé par le magasin : veilles et jours de fête (25/12 et 01/01 : horaires habituels, Andy, 14/12/2026) (dates vérifiées sur hebcal.com le 14/12/2026).
  // shortcut: liste tenue à la main jusqu'en octobre 2027, à compléter ensuite.
  const A_CONFIRMER = new Set(("2027-03-22 2027-03-23 2027-04-21 2027-04-22 2027-04-23 2027-04-27 2027-04-28 2027-04-29 " +
    "2027-06-10 2027-06-11 2027-10-01 2027-10-03 2027-10-10 2027-10-11 2027-10-15 2027-10-17 2027-10-22 2027-10-24").split(" "));
  const FETES = [
    ["2027-01-23", "Tou biChvat", "Samedi 23 janvier", "2027-01-23"],
    ["2027-03-23", "Pourim", "Du soir du 22 au 23 mars", "2027-03-22"],
    ["2027-04-29", "Pessah", "Du soir du 21 au 29 avril", "2027-04-21"],
    ["2027-06-12", "Chavouot", "Du soir du 10 au 12 juin", "2027-06-10"],
    ["2027-10-03", "Roch Hachana 5788", "Du soir du 1er au 3 octobre", "2027-10-01"],
    ["2027-10-11", "Yom Kippour", "Du soir du 10 au 11 octobre", "2027-10-10"],
    ["2027-10-24", "Souccot et Sim’hat Torah", "Du soir du 15 au 24 octobre", "2027-10-15"],
  ];

  const rad = Math.PI / 180, iso = d => d.toISOString().slice(0, 10);
  const heure = m => `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`;
  const jourUTC = s => new Date(s + "T12:00:00Z");
  const plus = (d, n) => new Date(+d + n * 864e5);
  const nom = (d, o) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...o }).format(d).replace(/^1 /, "1er ");

  // Décalage de Paris ce jour-là, en minutes
  function decalage(d) {
    return (+new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(d) - d.getUTCHours()) * 60;
  }
  // Allumage des bougies à Strasbourg : 18 min avant le coucher du soleil (formule NOAA), en minutes depuis minuit
  function bougies(d) {
    const lat = 48.584, lon = 7.7455;
    const T = (d / 864e5 + 2440587.5 + .2 - 2451545) / 36525;
    const L = (280.46646 + T * 36000.76983) % 360, M = 357.52911 + 35999.05029 * T, e = .016708634;
    const C = Math.sin(M * rad) * (1.914602 - .004817 * T) + Math.sin(2 * M * rad) * .019993 + Math.sin(3 * M * rad) * .000289;
    const lam = L + C - .00569, eps = 23.4393 - .0130042 * T;
    const dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad));
    const y = Math.tan(eps / 2 * rad) ** 2;
    const eq = 4 / rad * (y * Math.sin(2 * L * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L * rad));
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
    return 720 - 4 * lon - eq + 4 * ha + decalage(d) - 18;
  }
  // Le vendredi : 2 h avant Chabbat, 17 h au plus tard, arrondi aux 5 minutes (Andy, 14/12/2026 : « on n’arrête pas à la minute près »)
  const fermeVendredi = d => Math.min(17 * 60, Math.round((bougies(d) - 120) / 5) * 5);

  function horaires(d) {
    const j = d.getUTCDay();
    return j === 6 ? null : j === 0 ? [570, 780] : j === 5 ? [480, fermeVendredi(d)] : [480, 1200];
  }
  function etat(maintenant) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(maintenant).map(x => [x.type, x.value]));
    const auj = jourUTC(`${p.year}-${p.month}-${p.day}`), min = p.hour * 60 + +p.minute, h = horaires(auj);
    if (A_CONFIRMER.has(iso(auj)) && h) return { auj, texte: "Horaires à confirmer aujourd’hui : appelez le magasin", ouvert: false };
    if (h && min >= h[0] && min < h[1]) return { auj, texte: `Ouvert jusqu’à ${heure(h[1])}`, ouvert: true, reste: h[1] - min };
    if (h && min < h[0]) return { auj, texte: `Ouvre aujourd’hui à ${heure(h[0])}`, ouvert: false };
    for (let i = 1; i < 8; i++) {
      const d = plus(auj, i), g = horaires(d);
      if (!g) continue;
      const quand = i === 1 ? "demain" : nom(d, { weekday: "long" });
      return { auj, texte: A_CONFIRMER.has(iso(d)) ? `Fermé. Horaires de ${quand} à confirmer` : `Fermé. Ouvre ${quand} à ${heure(g[0])}`, ouvert: false };
    }
  }
  if (typeof document === "undefined") { module.exports = { bougies, fermeVendredi, etat, jourUTC, heure }; return; }

  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  document.documentElement.classList.add("js");
  if (!$("#etat")) return;
  const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---------- L'heure ---------- */
  const duree = m => m < 60 ? `${m} min` : heure(m);
  let choisi = 0, vendredis = [];
  function afficherHeures() {
    const e = etat(new Date());
    $("#etat").textContent = e.texte + (e.ouvert ? `, encore ${duree(e.reste)}` : ""); $("#etat").classList.toggle("ouvert", e.ouvert);
    $$(".horaires tr").forEach(tr => tr.classList.toggle("jour", +tr.dataset.j === e.auj.getUTCDay()));
    const n = (5 - e.auj.getUTCDay() + 7) % 7, nouveaux = [0, 1, 2, 3].map(i => plus(e.auj, n + 7 * i));
    if (vendredis.length && iso(vendredis[0]) === iso(nouveaux[0])) return;
    vendredis = nouveaux;
    const v = vendredis[0], sur = !A_CONFIRMER.has(iso(v)), h = heure(fermeVendredi(v));
    $("#heure-vendredi").textContent = sur ? `8 h – ${h}` : "à confirmer";
    $("#jours").replaceChildren(...vendredis.map((d, i) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = nom(d, { day: "numeric", month: "short" });
      b.onclick = () => { choisi = i; afficherVendredi(); }; return b;
    }));
    afficherVendredi();
    const a = iso(e.auj);
    $("#fetes").innerHTML = FETES.filter(f => f[0] >= a).slice(0, 4).map(f => {
      const j = Math.round((jourUTC(f[3]) - e.auj) / 864e5);
      return `<li><b>${f[1]}</b><span>${f[2]}</span><em>${j > 1 ? `dans ${j} jours` : j === 1 ? "demain" : "en ce moment"}</em></li>`;
    }).join("");
    if (sur) {
      const s = $("#fiche"), o = JSON.parse(s.textContent), m = fermeVendredi(v);
      o.openingHoursSpecification = o.openingHoursSpecification.filter(x => x.dayOfWeek !== "Friday");
      o.openingHoursSpecification.push({ "@type": "OpeningHoursSpecification", dayOfWeek: "Friday", opens: "08:00", closes: `${String(Math.floor(m / 60)).padStart(2, 0)}:${String(m % 60).padStart(2, 0)}` });
      s.textContent = JSON.stringify(o);
    }
  }
  // Les chiffres glissent quand on change de vendredi
  function rouler(el, t) {
    if (el.textContent === t) return;
    el.textContent = t;
    if (!calme) el.animate([{ transform: "translateY(.35em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
  }
  function afficherVendredi() {
    const d = vendredis[choisi], sur = !A_CONFIRMER.has(iso(d)), f = fermeVendredi(d);
    [...$("#jours").children].forEach((b, i) => b.setAttribute("aria-pressed", i === choisi));
    rouler($("#ferme"), sur ? heure(f) : "Appelez"); rouler($("#bougies"), heure(Math.floor(bougies(d))));
    const quand = choisi ? "Le " + nom(d, { day: "numeric", month: "long" }) : iso(d) === iso(etat(new Date()).auj) ? "Aujourd’hui" : "Vendredi";
    $("#bande").textContent = sur ? `${quand}, on ferme à ${heure(f)}.` : `${quand}, appelez avant de venir.`;
    $("#ferme-texte").textContent = sur ? "Dernière heure pour vos courses" : "Jour particulier, l’horaire est à confirmer";
    const r = $("#rappel"); r.hidden = !sur; if (!sur) return;
    const jour = iso(d).replace(/-/g, ""), hm = m => `${String(Math.floor(m / 60)).padStart(2, 0)}${String(m % 60).padStart(2, 0)}00`;
    r.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shemtov Foch//FR", "BEGIN:VEVENT", `UID:chabbat-${jour}@shemtov-foch`, `DTSTAMP:${jour}T060000Z`,
      `DTSTART;TZID=Europe/Paris:${jour}T${hm(f - 60)}`, `DTEND;TZID=Europe/Paris:${jour}T${hm(f)}`, `SUMMARY:Courses de Chabbat\\, Shemtov Foch ferme à ${heure(f)}`, "LOCATION:6 rue du Maréchal-Foch\\, 67000 Strasbourg",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Courses de Chabbat", "TRIGGER:-PT3H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n"));
  }

  /* ---------- La liste ---------- */
  const CLE = "shemtov-liste", dlg = $("#liste"), cartes = $$(".rayon");
  const RAYON = new Map(cartes.flatMap(c => [...c.querySelectorAll(".choix button")].map(b => [b.textContent, c.dataset.nom])));
  let liste = [];
  try { liste = JSON.parse(localStorage.getItem(CLE) || "[]").map(x => typeof x === "string" ? { n: x, pris: false } : x).filter(x => RAYON.has(x.n)); } catch { }
  const a = n => liste.some(x => x.n === n);

  function afficherListe() {
    try { localStorage.setItem(CLE, JSON.stringify(liste)); } catch { }
    $$("[data-n]").forEach(b => b.setAttribute("aria-pressed", a(b.dataset.n)));
    const ordre = [...new Set(RAYON.values())];
    $("#articles").replaceChildren(...ordre.filter(r => liste.some(x => RAYON.get(x.n) === r)).map(r => {
      const s = document.createElement("section"), h = document.createElement("h4"), ul = document.createElement("ul"); h.textContent = r;
      liste.filter(x => RAYON.get(x.n) === r).forEach(x => {
        const li = document.createElement("li"), l = document.createElement("label"), c = document.createElement("input"), t = document.createElement("span"), b = document.createElement("button");
        c.type = "checkbox"; c.checked = x.pris; t.textContent = x.n; l.append(c, t);
        c.onchange = () => { x.pris = c.checked; compter(); try { localStorage.setItem(CLE, JSON.stringify(liste)); } catch { } };
        b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", `Retirer ${x.n}`);
        b.onclick = () => { liste = liste.filter(y => y !== x); afficherListe(); $("#titre-liste").focus(); };
        li.append(l, b); ul.append(li);
      });
      s.append(h, ul); return s;
    }));
    compter();
    if (preparation) afficherPreparation();
  }
  function compter() {
    const n = liste.length, reste = liste.filter(x => !x.pris).length;
    $("#vide").hidden = n > 0; $("#outils").hidden = n === 0;
    $("#compte").textContent = !n ? "" : reste ? `${reste} produit${reste > 1 ? "s" : ""} à prendre. Cochez au fur et à mesure.` : "Tout est dans le panier.";
    $$(".nombre").forEach(x => { x.textContent = n || ""; x.hidden = !n; });
  }
  // Le produit touché file jusqu'au bouton « Ma liste »
  function voler(depuis, texte) {
    const but = $$(".ouvrir-liste").find(b => b.offsetParent || getComputedStyle(b).position === "fixed" || b.getClientRects().length);
    if (calme || !but || !depuis) return;
    const d = depuis.getBoundingClientRect(), f = but.getBoundingClientRect(), v = document.createElement("span");
    v.className = "vol"; v.textContent = texte; v.setAttribute("aria-hidden", "true"); v.style.left = d.left + "px"; v.style.top = d.top + "px"; document.body.append(v);
    const x = f.left + f.width / 2 - d.left - v.offsetWidth / 2, y = f.top + f.height / 2 - d.top - v.offsetHeight / 2;
    v.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * .45}px,${Math.min(y * .2, -40)}px) scale(.95)`, opacity: 1, offset: .4 }, { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: .2 }],
      { duration: 680, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { v.remove(); but.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320 }); };
  }
  const ouvrir = () => { dlg.showModal(); $("#titre-liste").focus(); };
  const dire = t => { $("#annonce").textContent = t; };
  function basculer(n, b) {
    if (a(n)) { liste = liste.filter(x => x.n !== n); dire(`${n}, retiré de votre liste`); }
    else { liste.push({ n, pris: false }); voler(b, n); dire(`${n}, ajouté à votre liste`); }
    afficherListe();
  }
  $$(".choix button").forEach(b => { b.dataset.n = b.textContent; });
  document.addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (b) basculer(b.dataset.n, b); });
  $$(".ouvrir-liste").forEach(b => b.onclick = ouvrir);
  $("#fermer-liste").onclick = () => dlg.close();
  dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  $("#effacer").onclick = () => { liste = []; afficherListe(); $("#titre-liste").focus(); };
  const dit = (b, t) => { const avant = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = t; setTimeout(() => b.textContent = avant, 2200); };
  const copier = async (b, t, ok) => { try { await navigator.clipboard.writeText(t); dit(b, ok); } catch { dit(b, "Copie impossible ici"); } };
  $("#envoyer").onclick = async e => {
    const texte = `Courses chez Shemtov Foch\n${liste.filter(x => !x.pris).map(x => "- " + x.n).join("\n")}\n\n6 rue du Maréchal-Foch, Strasbourg\n${TEL}`;
    if (navigator.share) { try { await navigator.share({ text: texte }); } catch { } return; }
    copier(e.currentTarget, texte, "Liste copiée");
  };
  $("#copier").onclick = e => copier(e.currentTarget, "6 rue du Maréchal-Foch, 67000 Strasbourg", "Adresse copiée");

  /* ---------- L'accueil : que préparez-vous ? ---------- */
  const PREPARATIONS = {
    chabbat: ["La table de Chabbat, du kiddouch au dessert.", ["Hallot du vendredi", "Vins casher", "Bougies de Chabbat", "Saumon fumé", "Salades pour Chabbat", "Poulet", "Barquettes en aluminium"]],
    semaine: ["Les courses qui reviennent chaque semaine.", ["Pâtes", "Sauce tomate et pesto", "Œufs plein air", "Pain de mie", "Lait", "Légumes surgelés", "Viande fraîche"]],
    aperitif: ["Quelques minutes, et tout est sur la table.", ["Bamba", "Bissli", "Chips", "Olives et cornichons", "Crackers", "Sodas"]],
    gateau: ["Tout pour la pâte, et pour le dessus.", ["Pour la pâtisserie", "Chocolat", "Œufs plein air", "Beurre", "Confiture"]],
  };
  let preparation = "";
  const bouton = n => { const b = document.createElement("button"); b.type = "button"; b.dataset.n = n; b.textContent = n; b.setAttribute("aria-pressed", a(n)); return b; };
  function afficherPreparation(neuf) {
    const [phrase, produits] = PREPARATIONS[preparation], manque = produits.filter(n => !a(n));
    $$("#preparations button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === preparation));
    if (neuf) {
      $("#prepare-phrase").textContent = phrase; $("#prepare-choix").replaceChildren(...produits.map(bouton));
      if (!calme) [...$("#prepare-choix").children].forEach((b, i) => b.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: i * 45, fill: "backwards", easing: "cubic-bezier(.22,1,.36,1)" }));
    }
    const t = $("#tout-prendre"); t.textContent = manque.length === produits.length ? `Mettre les ${produits.length} dans ma liste` : manque.length ? `Ajouter les ${manque.length} qui restent`.replace("les 1 qui restent", "le dernier") : "C’est prêt. Voir ma liste";
    t.onclick = () => {
      if (!manque.length) return ouvrir();
      manque.forEach(n => liste.push({ n, pris: false })); voler(t, `${manque.length} produits`); dire(`${manque.length} produits ajoutés à votre liste`); afficherListe();
    };
  }
  $$("#preparations button").forEach(b => b.onclick = () => { preparation = b.dataset.p; afficherPreparation(true); });

  /* ---------- Chercher un produit ---------- */
  const plat = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/Œ/g, "Oe").toLowerCase();
  const AUSSI = { "Hallot du vendredi": "halla hala challah challa hallah pain tresse", "Vins casher": "vin kiddouch kidoush rouge blanc rose bouteille", "Bougies 7 jours": "veilleuse azkara yahrzeit souvenir", "Bougies de Chabbat": "shabbat shabbath nerot", "Poulet": "volaille baton rouge", "Viande fraîche": "boeuf bigard steak roti", "Pour la pâtisserie": "farine sucre levure gateau", "Thon et maquereaux": "sardine boite", "Pâte à tartiner": "nutella delinut", "Barquettes en aluminium": "alu plat four", "Assiettes et couverts": "vaisselle fourchette jetable", "Salades pour Chabbat": "shabbat traiteur", "Sodas": "coca boisson", "Huile et vinaigre": "olive", "Bœuf surgelé": "bourguignon collier entrecote paleron jarret steak hache assado cote langue", "Agneau surgelé": "epaule cotelettes", "Glaces": "cornet esquimau dessert", "Pâte feuilletée": "tarte", "Charcuterie": "saucisson buchinger pastrami" };
  $("#recherche").oninput = e => {
    const q = plat(e.target.value.trim()), out = $("#resultats"); out.replaceChildren(); if (q.length < 2) return;
    const r = [...RAYON].filter(([n, ray]) => plat(n + " " + ray + " " + (AUSSI[n] || "")).split(/[\s’']+/).some(m => m.startsWith(q)) || plat(n).includes(q)).slice(0, 6);
    if (!r.length) { const p = document.createElement("p"); p.innerHTML = `Nous ne l’avons pas noté ici, il est peut-être en rayon. <a href="tel:+33388119692">Demandez-nous au ${TEL}</a>.`; out.append(p); return; }
    r.forEach(([n, ray]) => { const d = document.createElement("div"), t = document.createElement("span"); t.textContent = ray; d.append(bouton(n), t); out.append(d); });
  };
  $("#chercher").onsubmit = e => e.preventDefault();

  /* ---------- Les rayons : on avance d'un geste ---------- */
  const allee = $("#allee"), onglets = $$("#onglets button");
  const aller = i => { const c = cartes[Math.max(0, Math.min(cartes.length - 1, i))]; allee.scrollTo({ left: c.offsetLeft - allee.offsetLeft - parseFloat(getComputedStyle(allee).paddingLeft), behavior: calme ? "auto" : "smooth" }); };
  let ici = 0;
  onglets.forEach((b, i) => b.onclick = () => aller(i));
  $("#avant").onclick = () => aller(ici - 1); $("#apres").onclick = () => aller(ici + 1);
  function situer() {
    const g = allee.scrollLeft + parseFloat(getComputedStyle(allee).paddingLeft), fin = allee.scrollLeft + allee.clientWidth >= allee.scrollWidth - 4;
    ici = fin ? cartes.length - 1 : cartes.reduce((m, c, i) => Math.abs(c.offsetLeft - allee.offsetLeft - g) < Math.abs(cartes[m].offsetLeft - allee.offsetLeft - g) ? i : m, 0);
    onglets.forEach((b, i) => b.setAttribute("aria-current", i === ici));
    const o = onglets[ici], bande = $("#onglets"); bande.scrollTo({ left: o.offsetLeft - bande.offsetLeft - 20, behavior: calme ? "auto" : "smooth" });
    $("#avant").disabled = allee.scrollLeft < 4; $("#apres").disabled = fin;
  }
  // Safari oublie parfois les images différées dans une rangée qui glisse : on les demande toutes à l'approche
  const approche = new IntersectionObserver(([e]) => { if (e.isIntersecting) { $$(".rayon img").forEach(i => { i.loading = "eager"; }); approche.disconnect(); } }, { rootMargin: "900px 0px" }); approche.observe(allee);
  let attente; allee.addEventListener("scroll", () => { clearTimeout(attente); attente = setTimeout(situer, 90); }, { passive: true });

  /* ---------- L'entrée : le film seul en plein écran, lu par le lecteur vidéo (toujours fluide), puis le site ---------- */
  const intro = $("#intro"), racine = document.documentElement;
  if (racine.classList.contains("film")) {
    const film = $("#film-intro"), fond = [$(".haut"), $("main"), $(".pied"), $(".dock")], PORTE = 1.9;
    let but = 0, pret = false, fini = false;
    fond.forEach(e => { e.inert = true; });
    const finir = () => {
      if (fini) return; fini = true; try { sessionStorage.setItem("shemtov-entree", "1"); } catch { }
      fond.forEach(e => { e.inert = false; }); film.pause(); intro.classList.add("sortie"); racine.classList.remove("film"); setTimeout(() => intro.remove(), 500);
    };
    const jouer = () => film.play().catch(finir);
    // Chaque geste fait avancer le film ; arrivé devant la porte, il va seul jusqu'au bout
    const avancer = s => {
      if (fini) return; but = Math.max(but, film.currentTime || 0) + s; if (but >= PORTE - .2) but = 1e3;
      intro.classList.add("parti"); if (pret && film.paused && !film.ended) jouer();
    };
    const veiller = () => { if (fini) return; if (!film.paused && film.currentTime >= but) { film.pause(); intro.classList.remove("parti"); } requestAnimationFrame(veiller); };
    requestAnimationFrame(veiller);
    let y0 = 0, neuf = false;
    intro.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; neuf = true; }, { passive: true });
    intro.addEventListener("touchmove", e => { e.preventDefault(); const y = e.touches[0].clientY, d = Math.abs(y0 - y); y0 = y; avancer(d / innerHeight * PORTE + (neuf ? 1 : 0)); neuf = false; }, { passive: false });
    intro.addEventListener("wheel", e => { e.preventDefault(); avancer(Math.min(1.2, Math.abs(e.deltaY) / 400)); }, { passive: false });
    intro.addEventListener("click", e => { if (e.target.id !== "passer") avancer(1.5); });
    document.addEventListener("keydown", e => { if (fini) return; if (e.key === "Escape") finir(); else if (["ArrowDown", "PageDown", " ", "Enter"].includes(e.key) && e.target.id !== "passer") { e.preventDefault(); avancer(1.5); } });
    $("#passer").onclick = finir;
    film.onwaiting = () => intro.classList.add("charge"); film.onplaying = () => intro.classList.remove("charge");
    film.onloadeddata = () => { film.classList.add("vu"); pret = true; intro.classList.add("pret");
      setTimeout(() => avancer(1e3), Math.max(300, 1000 - performance.now()));   // une seconde après l'arrivée, le film part seul
      if (but > 0) jouer(); };
    film.onended = () => setTimeout(finir, 500);                       // on regarde le magasin un instant, puis le site
    film.onerror = finir; setTimeout(() => { if (!pret) finir(); }, 6000);
    film.preload = "auto"; film.src = film.dataset.src; film.load();   // l'index est au début du fichier : elle part dès les premières images
  }
  // La vidéo des bougies ne se charge qu'à son tour
  const film = $("#film");
  if (film && !calme) new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!film.src) film.src = film.dataset.src; film.play().catch(() => { }); } else film.pause(); }, { rootMargin: "300px 0px" }).observe(film);
  const vus = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("la"); vus.unobserve(e.target); } }), { rootMargin: "0px 0px -7% 0px" });
  $$(".arrive,.devoile").forEach(x => vus.observe(x));

  preparation = "semaine"; afficherListe(); afficherPreparation(true); afficherHeures(); setInterval(afficherHeures, 60000); situer();
})();
