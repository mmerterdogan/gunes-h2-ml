// Kucuk grafik yardimcisi: bagimlilik yok, SVG ve HTML.
import { sayi } from "./ortak.js";

const NS = "http://www.w3.org/2000/svg";
const el = (ad, oz = {}, metin) => {
  const e = document.createElementNS(NS, ad);
  for (const k in oz) e.setAttribute(k, oz[k]);
  if (metin !== undefined) e.textContent = metin;
  return e;
};

function adimlar(enAz, enCok, n = 5) {
  const ham = (enCok - enAz) / n || 1;
  const b = 10 ** Math.floor(Math.log10(ham));
  const adim = [1, 2, 2.5, 5, 10].map((k) => k * b).find((a) => a >= ham);
  const cikti = [];
  for (let v = Math.floor(enAz / adim) * adim; v <= enCok + adim * 0.999; v += adim) cikti.push(+v.toFixed(10));
  return cikti;
}

const ciziciler = new Set();
let bekleyen;
addEventListener("resize", () => {
  clearTimeout(bekleyen);
  bekleyen = setTimeout(() => ciziciler.forEach((c) => c()), 150);
});
function duyarli(kap, ciz) {
  if (kap._ciz) ciziciler.delete(kap._ciz);
  kap._ciz = ciz;
  ciziciler.add(ciz);
  ciz();
}

function lejant(kap, seriler) {
  const d = document.createElement("div");
  d.className = "lejant";
  seriler.forEach((s) => {
    const x = document.createElement("span");
    x.innerHTML = `<i style="border-color:${s.renk};${s.kesik ? "border-top-style:dashed" : ""}"></i>${s.ad}`;
    d.append(x);
  });
  kap.append(d);
}

/** Her grafigin okunabilir karsiligi: ayni sayilar tablo olarak. */
function tabloAlternatifi({ x, seriler, xAd, yAd, ondalik }, acik) {
  const d = document.createElement("details");
  d.open = Boolean(acik);
  d.innerHTML = `<summary>Grafiği tablo olarak gör (${yAd})</summary><div class="tablo"></div>`;
  tablo(d.lastChild, [xAd || "Değer", ...seriler.map((q) => ({ v: q.ad, s: true }))],
    x.map((e, i) => [e, ...seriler.map((q) => ({ v: Number.isFinite(q.y[i]) ? sayi(q.y[i], ondalik) : "·", s: true }))]));
  return d;
}

/**
 * Cizgi ya da sutun grafigi.
 * seriler: [{ad, y:[], renk, kesik}], x: [etiket ya da sayi]
 */
export function xy(kap, { x, seriler, xAd = "", yAd = "", tur = "cizgi", baslik, yukseklik = 300, xAtla = 1, ondalik = 0, tabloYok = false }) {
  duyarli(kap, () => {
    const G = Math.max(kap.clientWidth, 280), Y = yukseklik, sol = 52, sag = 10, ust = 22, alt = 42;
    const tum = seriler.flatMap((s) => s.y).filter(Number.isFinite);
    const tik = adimlar(Math.min(0, ...tum), Math.max(...tum, 0));
    const y0 = tik[0], y1 = tik.at(-1);
    const py = (v) => ust + (Y - ust - alt) * (1 - (v - y0) / (y1 - y0));
    const bant = (G - sol - sag) / x.length;
    const px = (i) => sol + bant * (i + 0.5);
    const svg = el("svg", { viewBox: `0 0 ${G} ${Y}`, role: "img", "aria-label": baslik });
    tik.forEach((v) => {
      svg.append(el("line", { x1: sol, x2: G - sag, y1: py(v), y2: py(v), stroke: "var(--cizgi)" }));
      svg.append(el("text", { x: sol - 7, y: py(v) + 4, "text-anchor": "end" }, sayi(v, Math.abs(y1 - y0) < 3 ? 2 : ondalik)));
    });
    const atla = Math.max(xAtla, Math.ceil(34 / bant));
    x.forEach((e, i) => i % atla === 0 && svg.append(el("text", { x: px(i), y: Y - alt + 17, "text-anchor": "middle" }, e)));
    svg.append(el("text", { x: sol, y: 11 }, yAd));
    svg.append(el("text", { x: G - sag, y: Y - 6, "text-anchor": "end" }, xAd));
    seriler.forEach((s, k) => {
      if (tur === "sutun") {
        const w = (bant * 0.76) / seriler.length;
        s.y.forEach((v, i) => {
          const r = el("rect", { x: px(i) - bant * 0.38 + k * w, y: Math.min(py(v), py(0)), width: Math.max(w - 1, 1), height: Math.abs(py(v) - py(0)), fill: s.renk });
          r.append(el("title", {}, `${s.ad}, ${x[i]}: ${sayi(v, ondalik)}`));
          svg.append(r);
        });
      } else {
        const parcalar = [[]]; // eksik deger cizgiyi boler
        s.y.forEach((v, i) => (Number.isFinite(v) ? parcalar.at(-1).push(`${px(i)},${py(v)}`) : parcalar.push([])));
        parcalar.filter((p) => p.length > 1).forEach((p) => svg.append(el("polyline", { points: p.join(" "), fill: "none", stroke: s.renk, "stroke-width": 2.4, "stroke-dasharray": s.kesik ? "6 5" : "none" })));
        if (x.length <= 30 || s.nokta) s.y.forEach((v, i) => {
          if (!Number.isFinite(v)) return;
          const c = el("circle", { cx: px(i), cy: py(v), r: s.nokta ? 6 : 3.5, fill: s.renk });
          c.append(el("title", {}, `${s.ad}, ${x[i]}: ${sayi(v, ondalik || 1)}`));
          svg.append(c);
        });
      }
    });
    const acik = kap.querySelector(":scope > details")?.open;
    kap.innerHTML = "";
    kap.append(svg);
    lejant(kap, seriler);
    if (!tabloYok) kap.append(tabloAlternatifi({ x, seriler, xAd, yAd, ondalik }, acik));
  });
}

/** Yatay cubuklar. satirlar: [{ad, deger, alt, ust, ml}] */
export function cubuklar(kap, satirlar, { bicim, enAz, enCok } = {}) {
  const hepsi = satirlar.flatMap((s) => [s.deger, s.alt, s.ust]).filter(Number.isFinite);
  const a = enAz ?? Math.min(0, ...hepsi), u = enCok ?? Math.max(...hepsi);
  const p = (v) => ((v - a) / (u - a || 1)) * 100;
  kap.innerHTML = satirlar.map((s) => {
    const sol = p(Math.min(s.deger, 0 > a ? 0 : a)), gen = Math.abs(p(s.deger) - p(Math.max(a, 0)));
    const aralik = Number.isFinite(s.alt) ? `<div class="aralik" style="left:${p(s.alt)}%;width:${p(s.ust) - p(s.alt)}%"></div>` : "";
    const sifir = a < 0 ? `<div class="sifir" style="left:${p(0)}%"></div>` : "";
    return `<div class="cubuk${s.ml ? " ml" : ""}"><span>${s.ad}</span><div class="yol"><div class="dolu" style="left:${sol}%;width:${gen}%"></div>${sifir}${aralik}</div><span>${bicim(s.deger)}</span></div>`;
  }).join("");
}

export function tablo(kap, basliklar, satirlar) {
  const h = (c, i) => `<${i === "th" ? "th" : "td"}${c.s ? ' class="s"' : ""}>${c.v ?? c}</${i === "th" ? "th" : "td"}>`;
  kap.innerHTML = `<table><thead><tr>${basliklar.map((b) => h(b, "th")).join("")}</tr></thead><tbody>${satirlar
    .map((r) => `<tr>${r.map((c) => h(c)).join("")}</tr>`).join("")}</tbody></table>`;
}
export const s = (v) => ({ v, s: true });
