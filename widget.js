// Ma garde-robe : widget iPhone pour l'appli Scriptable
// Ce code contient ton lien secret : ne le partage pas.
const LIEN = "__LIEN__";
const SITE = "__SITE__";

// ---------- Couleurs : une ambiance par météo (clair / sombre) ----------
const duo = (a, b, o = 1) => Color.dynamic(new Color(a, o), new Color(b, o));
const AMB = {
  pluie: { fond: duo("#d8d3ff", "#2b2558"), encre: duo("#2a2060", "#efecff"), doux: duo("#5a4fa0", "#b9b0f5"), ic: "cloud.rain.fill" },
  froid: { fond: duo("#c9e1ff", "#163257"), encre: duo("#0e2c55", "#e8f2ff"), doux: duo("#36598c", "#9fc6f5"), ic: "snowflake" },
  frais: { fond: duo("#c8f0dc", "#12402f"), encre: duo("#0b3d28", "#e4fbef"), doux: duo("#2c6a4d", "#93dcb7"), ic: "cloud.sun.fill" },
  chaud: { fond: duo("#ffe08f", "#55390a"), encre: duo("#4a2c00", "#fff3d6"), doux: duo("#7a5210", "#ffcf70"), ic: "sun.max.fill" },
  libre: { fond: duo("#ffd6c7", "#56291a"), encre: duo("#55200d", "#ffeae2"), doux: duo("#8a4127", "#ffb199"), ic: "tshirt.fill" },
};
const ambiance = (j) => {
  if (!j || j.hi == null) return AMB.libre;
  if (j.pl) return AMB.pluie;
  return j.hi < 9 ? AMB.froid : j.hi < 19 ? AMB.frais : AMB.chaud;
};
const carteS = Color.dynamic(new Color("#ffffff", 0.55), new Color("#ffffff", 0.12));
const JOURS = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
const LONGS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

// ---------- Données ----------
const fm = FileManager.local();
const dossier = fm.joinPath(fm.libraryDirectory(), "garde-robe");
if (!fm.fileExists(dossier)) fm.createDirectory(dossier, true);
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const plus = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

async function lire() {
  const f = fm.joinPath(dossier, "planning.json");
  let erreur = "Pas de connexion";
  try {
    const r = new Request(LIEN);
    r.timeoutInterval = 12;
    const j = await r.loadJSON();
    if (j.fields && j.fields.d) {
      const d = JSON.parse(j.fields.d.stringValue);
      fm.writeString(f, JSON.stringify(d));
      return { d };
    }
    erreur = "Ouvre l'appli et recrée le widget";
    if (r.response && r.response.statusCode === 404) return { erreur };
  } catch (e) {}
  if (fm.fileExists(f)) return { d: JSON.parse(fm.readString(f)), ancien: true };
  return { erreur };
}
async function autocollant({ n, i: v }) {
  const f = fm.joinPath(dossier, "auto-" + n + "-" + v + ".png");
  if (fm.fileExists(f)) return fm.readImage(f);
  try {
    const r = new Request(SITE + "img/autocollants/" + n + ".png?v=" + v);
    r.timeoutInterval = 10;
    const i = await r.loadImage();
    if (r.response && r.response.statusCode >= 400) return null;
    fm.writeImage(f, i);
    return i;
  } catch (e) { return null; }
}

// ---------- La tenue posée à plat ----------
// Pièce sans photo : on trace son dessin
function trace(ctx, d, x, y, k, couleur) {
  const p = new Path();
  let cx = 0, cy = 0, sx = 0, sy = 0;
  const P = (a, b) => new Point(x + a * k, y + b * k);
  for (const m of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const v = (m[2].match(/-?[\d.]+/g) || []).map(Number);
    if (m[1] === "Z") { p.closeSubpath(); cx = sx; cy = sy; continue; }
    if (m[1] === "H") { for (const a of v) { cx = a; p.addLine(P(cx, cy)); } continue; }
    if (m[1] === "V") { for (const a of v) { cy = a; p.addLine(P(cx, cy)); } continue; }
    if (m[1] === "Q") { for (let i = 0; i + 3 < v.length; i += 4) { cx = v[i + 2]; cy = v[i + 3]; p.addQuadCurve(P(cx, cy), P(v[i], v[i + 1])); } continue; }
    for (let i = 0; i + 1 < v.length; i += 2) {
      cx = v[i]; cy = v[i + 1];
      if (m[1] === "M" && i === 0) { p.move(P(cx, cy)); sx = cx; sy = cy; } else p.addLine(P(cx, cy));
    }
  }
  ctx.addPath(p); ctx.setStrokeColor(Color.white()); ctx.setLineWidth(k * 6); ctx.strokePath();
  ctx.addPath(p); ctx.setFillColor(new Color(couleur)); ctx.fillPath();
}
async function pose(ctx, p, x, y, w, h) {
  const im = p.i ? await autocollant(p) : null;
  if (im) {
    const k = Math.min(w / im.size.width, h / im.size.height), a = im.size.width * k, b = im.size.height * k;
    ctx.drawImageInRect(im, new Rect(x + (w - a) / 2, y + (h - b) / 2, a, b));
  } else if (p.v) {
    const k = Math.min(w, h) / 64;
    trace(ctx, p.v, x + (w - 60 * k) / 2, y + (h - 60 * k) / 2, k, p.c);
  }
}
async function tenue(pieces, W, H) {
  const ctx = new DrawContext();
  ctx.size = new Size(W, H); ctx.opaque = false; ctx.respectScreenScale = true;
  const de = (g) => pieces.filter((p) => g.includes(p.g));
  const V = de("V")[0], hauts = [...de("MS"), ...de("C"), ...de("H")], bas = de("JP")[0], K = de("K")[0], A = de("A")[0];
  const put = (p, a, b, c, d) => p ? pose(ctx, p, a * W, b * H, c * W, d * H) : null;
  if (W > H * 1.5) {
    // bandeau large : les pièces côte à côte, serrées, à leur vraie proportion
    const TH = { V: 1, M: 0.8, S: 0.8, C: 0.9, H: 0.72, J: 0.98, P: 0.98, K: 0.6, A: 0.5 };
    const L = [];
    for (const p of [V, ...hauts.slice(0, 2).reverse(), bas, K, A].filter(Boolean)) {
      const im = p.i ? await autocollant(p) : null, r = im ? im.size.width / im.size.height : 0.9;
      let h = H * (TH[p.g] || 0.8), l = h * r;
      if (l > H * 1.05) { h *= (H * 1.05) / l; l = H * 1.05; }
      L.push({ p, h, l });
    }
    const somme = L.reduce((t, e) => t + e.l, 0), n = L.length;
    const ecart = n > 1 ? Math.min(H * 0.05, (W - somme) / (n - 1)) : 0;
    let x = (W - somme - ecart * (n - 1)) / 2;
    for (const e of L) {
      const y = e.p.g === "K" ? H - e.h : e.p.g === "A" ? H * 0.06 : (H - e.h) / 2;
      await pose(ctx, e.p, x, y, e.l, e.h);
      x += e.l + ecart;
    }
    return ctx.getImage();
  }
  // carré : manteau derrière, haut devant, pantalon à droite, chaussures en bas
  await put(V, 0, 0, 0.6, 0.8);
  if (hauts[1]) await put(hauts[1], V ? 0.42 : 0.02, 0, 0.5, 0.46);
  await put(bas, 0.52, 0.2, 0.48, 0.8);
  if (hauts[0]) await put(hauts[0], V ? 0.26 : 0.02, V ? (hauts[1] ? 0.22 : 0.12) : 0.04, V ? 0.52 : 0.62, V ? 0.5 : 0.62);
  await put(K, 0.12, 0.6, 0.44, 0.4);
  await put(A, 0.74, 0, 0.26, 0.28);
  return ctx.getImage();
}

// ---------- Petits éléments ----------
function texte(pile, t, police, couleur, lignes = 1) {
  const x = pile.addText(t);
  x.font = police; x.textColor = couleur; x.lineLimit = lignes; x.minimumScaleFactor = 0.75;
  return x;
}
const gras = (n) => Font.boldRoundedSystemFont(n), demi = (n) => Font.semiboldRoundedSystemFont(n), moyen = (n) => Font.mediumRoundedSystemFont(n);
function symbole(pile, nom, taille, couleur) {
  const s = SFSymbol.named(nom) || SFSymbol.named("tshirt.fill") || SFSymbol.named("circle.fill");
  s.applyFont(Font.semiboldSystemFont(taille));
  const i = pile.addImage(s.image);
  i.imageSize = new Size(taille + 3, taille + 3); i.tintColor = couleur;
}
function meteo(pile, j, m, taille = 12) {
  if (!j || j.hi == null) return;
  const s = pile.addStack();
  s.centerAlignContent(); s.spacing = 3; s.setPadding(3, 7, 3, 8); s.cornerRadius = 11; s.backgroundColor = carteS;
  symbole(s, m.ic, taille, m.doux);
  texte(s, Math.round(j.hi) + "°", gras(taille), m.encre);
}
function image(pile, im, w, h) {
  const i = pile.addImage(im);
  i.imageSize = new Size(w, h);
}
// Une petite phrase utile, sinon un mot sympa qui change chaque jour
function phrase(j) {
  if (j.w) return "C'est sur toi !";
  if (j.pl) return "Prends un parapluie";
  if (j.p.some((p) => p.g === "A")) return "N'oublie pas le bonnet";
  if (j.lo != null && j.lo <= 3) return "Couvre-toi bien";
  if (j.hi != null && j.hi >= 24) return "Il va faire chaud";
  const L = ["Prêt en deux minutes", "Simple et efficace", "Rien à chercher ce matin", "Tout est déjà choisi", "Sors les pièces, c'est prêt"];
  return L[new Date().getDate() % L.length];
}

// ---------- Les trois tailles ----------
async function petit(w, a, m, alerte) {
  const h = w.addStack(); h.centerAlignContent();
  texte(h, a && a.w ? "Portée ✓" : "Auj.", gras(13), m.doux);
  h.addSpacer();
  meteo(h, a, m);
  if (!a || !a.nom) { w.addSpacer(); symbole(w, "tshirt.fill", 26, m.doux); w.addSpacer(6); texte(w, "Rien de prévu", gras(16), m.encre); texte(w, "Choisis ta tenue", moyen(12), m.doux); return; }
  w.addSpacer(2);
  const c = w.addStack(); c.addSpacer(); image(c, await tenue(a.p, 128, 88), 128, 88); c.addSpacer();
  w.addSpacer();
  texte(w, a.nom + (alerte ? " ·" : ""), gras(14), m.encre);
}
async function moyenne(w, a, v, jv, m) {
  const r = w.addStack(); r.centerAlignContent();
  const g = r.addStack(); g.layoutVertically(); g.size = new Size(154, 130);
  const h = g.addStack(); h.centerAlignContent(); h.spacing = 6;
  texte(h, a && a.w ? "Portée ✓" : "Aujourd'hui", gras(13), m.doux);
  meteo(h, a, m);
  g.addSpacer(5);
  texte(g, a && a.nom ? a.nom : "Rien de prévu", gras(20), m.encre, 2);
  g.addSpacer(2);
  texte(g, a && a.nom ? phrase(a) : "Choisis ta tenue dans l'appli", moyen(12), m.doux);
  g.addSpacer();
  if (v) {
    const c = g.addStack(); c.centerAlignContent(); c.spacing = 6; c.setPadding(4, 6, 4, 10); c.cornerRadius = 12; c.backgroundColor = carteS;
    image(c, await tenue(v.p, 32, 32), 32, 32);
    const t = c.addStack(); t.layoutVertically();
    texte(t, jv, gras(10), m.doux);
    texte(t, v.nom, demi(12), m.encre);
  }
  r.addSpacer();
  if (a && a.nom) image(r, await tenue(a.p, 138, 132), 138, 132);
  else symbole(r, "tshirt.fill", 64, m.doux);
}
async function grand(w, a, suite, m) {
  const h = w.addStack(); h.centerAlignContent();
  texte(h, LONGS[new Date().getDay()] + " " + new Date().getDate(), gras(13), m.doux);
  h.addSpacer();
  meteo(h, a, m, 13);
  w.addSpacer(3);
  texte(w, a && a.nom ? a.nom : "Rien de prévu", gras(24), m.encre);
  texte(w, a && a.nom ? phrase(a) : "Choisis ta tenue dans l'appli", moyen(13), m.doux);
  w.addSpacer(6);
  if (a && a.nom) image(w, await tenue(a.p, 306, 112), 306, 112);
  w.addSpacer();
  for (const [t, j] of suite) {
    w.addSpacer(5);
    const n = ambiance(j), c = w.addStack();
    c.centerAlignContent(); c.spacing = 8; c.setPadding(3, 10, 3, 8); c.cornerRadius = 14; c.backgroundColor = carteS;
    const l = c.addStack(); l.size = new Size(46, 0); texte(l, t, gras(11), m.doux); l.addSpacer();
    texte(c, j.nom, demi(12), m.encre);
    c.addSpacer();
    image(c, await tenue(j.p, 82, 34), 82, 34);
    if (j.hi != null) { const q = c.addStack(); q.size = new Size(36, 0); q.centerAlignContent(); q.spacing = 2; q.addSpacer(); symbole(q, n.ic, 10, m.doux); texte(q, Math.round(j.hi) + "°", gras(12), m.encre); }
  }
}

async function creer(taille) {
  const w = new ListWidget();
  w.url = SITE;
  const { d, erreur, ancien } = await lire();
  const trouve = (n) => ((d && d.jours) || []).find((j) => j.dt === iso(plus(n)));
  const a = trouve(0), m = ambiance(a);
  // prochaine lecture dans 30 min, ou juste après minuit
  const minuit = new Date(); minuit.setHours(24, 1, 0, 0);
  w.refreshAfterDate = new Date(Math.min(Date.now() + 30 * 60000, minuit.getTime()));

  if (taille && taille.startsWith("accessory")) {
    w.setPadding(0, 0, 0, 0);
    texte(w, a && a.nom ? a.nom : "Rien de prévu", gras(14), Color.white(), 2);
    if (a && a.hi != null) texte(w, Math.round(a.hi) + "°" + (a.pl ? ", pluie" : ""), moyen(12), Color.white());
    return w;
  }
  w.backgroundColor = m.fond;
  w.setPadding(13, 14, 13, 14);
  if (!d) {
    symbole(w, erreur === "Pas de connexion" ? "wifi.slash" : "link", 24, m.doux);
    w.addSpacer(8);
    texte(w, erreur, gras(15), m.encre, 3);
    return w;
  }
  const suite = [];
  for (let i = 1; i < 9 && suite.length < 3; i++) { const j = trouve(i); if (j && j.nom) suite.push([i === 1 ? "Demain" : JOURS[plus(i).getDay()] + " " + plus(i).getDate(), j]); }
  if (taille === "small") await petit(w, a, m, ancien);
  else if (taille === "large" || taille === "extraLarge") await grand(w, a, suite, m);
  else await moyenne(w, a, suite[0] && suite[0][1], suite[0] && suite[0][0], m);
  return w;
}

const taille = config.widgetFamily || "medium";
const widget = await creer(taille);
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
