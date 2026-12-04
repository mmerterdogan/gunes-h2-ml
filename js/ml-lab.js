// Onceden hesaplanmis test tahminlerini gezer. Tarayicida model calismaz.
import { veri, sayi, yuzde, secenek, hataGoster, SEHIR, kisa } from "./ortak.js";
import { xy, tablo, s as sag } from "./grafik.js";
import { agac } from "./agac.js";
import { gunSirasi, gunMetni, utcSira, ikiHane, an, FARK } from "./saat.js";

const $ = (id) => document.getElementById(id);
let bilgi, sehir = "istanbul", ufuk = 1, model = null, sure = 1, sira = 0;
let D; // yuklu yil: {yil, gunduz, y, m:{ad: dizi}, hava}

/** Gunduz dizisini yil boyu saatlik diziye acar: gece 0, eksik uydu saati NaN. */
function ac(uzunluk, saatler, degerler, bosluk) {
  const d = new Array(uzunluk).fill(0);
  bosluk.forEach((i) => (d[i] = NaN));
  saatler.forEach((i, k) => (d[i] = degerler[k]));
  return d;
}
const al = (dizi, i) => (i >= 0 && i < dizi.length ? dizi[i] : NaN);

async function yukle() {
  const no = ++sira;
  const { yil } = gunSirasi($("gun").value);
  const [g, t, h] = await Promise.all([veri(`tahmin/${sehir}_${yil}_gozlem`), veri(`tahmin/${sehir}_${yil}_h${ufuk}`), veri(`hava/${sehir}_${yil}`)]);
  if (no !== sira) return; // daha yeni bir secim var
  const n = h.G.length;
  D = { yil, gunduz: g.saat, hava: h, y: ac(n, g.saat, g.y, h.bosluk),
    m: Object.fromEntries(Object.entries(t.model).map(([ad, v]) => [ad, ac(n, g.saat, v, h.bosluk)])) };
  const adlar = Object.keys(D.m);
  if (!adlar.includes(model)) model = bilgi.lokasyon[sehir][ufuk].en_iyi_ml;
  $("model").innerHTML = adlar.map((a) => `<option${a === model ? " selected" : ""}>${a}</option>`).join("");
  ciz();
}

const referans = () => {
  const r = bilgi.lokasyon[sehir][ufuk].en_iyi_referans;
  return r === model ? "Kalıcılık" : r;
};
const yilGun = () => Math.round((Date.UTC(D.yil + 1, 0, 1) - Date.UTC(D.yil, 0, 1)) / 864e5);
const ilkGun = () => Math.min(gunSirasi($("gun").value).gun, yilGun() - sure);

function olcut(ad, saatler) {
  let mae = 0, bias = 0;
  saatler.forEach((i) => { const e = D.m[ad][i] - D.y[i]; mae += Math.abs(e); bias += e; });
  const n = saatler.length;
  return { n, mae: mae / n, bias: bias / n };
}

// veri yuklenirken (sehir ya da ufuk degisince model bosalir) cizim beklenir; yukle() bitince cizer
const hazir = () => D && model;

function ciz() {
  if (!hazir()) return;
  const g0 = ilkGun();
  const idx = Array.from({ length: sure * 24 }, (_, k) => utcSira(g0, k));
  const x = idx.map((_, k) => (sure === 1 ? ikiHane(k % 24) : `${gunMetni(D.yil, g0 + Math.floor(k / 24)).slice(8)} ${ikiHane(k % 24)}`));
  const ref = referans();
  const baslikGun = new Date(gunMetni(D.yil, g0)).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  $("baslik").textContent = `${SEHIR[sehir]}, ${baslikGun}${sure > 1 ? " ve sonraki 6 gün" : ""}, ${ufuk} saat önceden tahmin`;
  $("g-tahmin").removeAttribute("data-yukleniyor");
  xy($("g-tahmin"), { x, xAd: sure === 1 ? "yerel saat" : "gün ve yerel saat", yAd: "g/h", baslik: $("baslik").textContent, xAtla: sure === 1 ? 1 : 24, seriler: [
    { ad: "Fizik hedefi", y: idx.map((i) => al(D.y, i)), renk: "var(--yazi)" },
    { ad: kisa(model), y: idx.map((i) => al(D.m[model], i)), renk: "var(--s5)" },
    { ad: kisa(ref), y: idx.map((i) => al(D.m[ref], i)), renk: "var(--s2)", kesik: true }] });

  const gunduz = new Set(D.gunduz);
  const donem = idx.filter((i) => gunduz.has(i));
  const a = olcut(model, donem), b = olcut(ref, donem);
  const fark = 1 - a.mae / b.mae;
  $("sonuc-metin").textContent = donem.length
    ? `Bu dönemde (${donem.length} gündüz saati) ${kisa(model)} ortalama ${sayi(a.mae)} g/h, ${kisa(ref)} ${sayi(b.mae)} g/h yanılıyor: model ${yuzde(Math.abs(fark))} daha ${fark >= 0 ? "az" : "fazla"} hata yapmış.`
    : "Bu dönemde değerlendirilecek gündüz saati yok.";
  tablo($("hatalar"), ["Yöntem", sag(sure === 1 ? "Gün MAE" : "Hafta MAE"), sag("Dönem bias"), sag(`${D.yil} MAE`)],
    Object.keys(D.m).map((ad) => {
      const p = olcut(ad, donem), t = olcut(ad, D.gunduz);
      const v = (q) => (donem.length ? sayi(q) : "yok");
      return [ad === model ? `${ad} (seçili)` : ad, sag(v(p.mae)), sag(v(p.bias)), sag(sayi(t.mae))];
    }));
  tek();
}

function tek() {
  if (!hazir()) return;
  const g0 = ilkGun(), h = +$("hedef").value;
  const i = utcSira(g0, h), t = i - ufuk;
  $("hedef-v").textContent = `${ikiHane(h)}.00`;
  const ref = referans(), hedef = al(D.y, i);
  const idx = Array.from({ length: 25 + ufuk }, (_, k) => t - 24 + k);
  xy($("g-gecmis"), { x: idx.map((k) => ikiHane((((k + FARK) % 24) + 24) % 24)), xAd: "yerel saat", yAd: "g/h", baslik: "Önceki 24 saat ve hedef", yukseklik: 240, xAtla: 3, seriler: [
    { ad: "Tahmin anında bilinen", y: idx.map((k) => (k <= t ? al(D.y, k) : NaN)), renk: "var(--su)" },
    { ad: "Sonra gerçekleşen", y: idx.map((k) => (k >= t ? al(D.y, k) : NaN)), renk: "var(--yazi)", kesik: true },
    { ad: `${kisa(model)} tahmini`, y: idx.map((k) => (k === i ? al(D.m[model], i) : NaN)), renk: "var(--s5)", nokta: true }] });

  let m, sonuc;
  if (t < 0 || !Number.isFinite(hedef)) {
    m = t < 0 ? "Tahmin anı bu yılın kayıtlarından önceye düşüyor. Başka bir gün ya da saat seç." : "Hedef saatte uydu verisi eksik; bu saat değerlendirmeye alınmadı.";
    sonuc = "Değerlendirilemiyor.";
  } else if (!D.gunduz.includes(i)) {
    m = `Hedef ${an(D.yil, i)} gece. Güneş yokken üretim sıfır; bunu tahmin etmek için modele gerek yok.`;
    sonuc = "Gece saati.";
  } else {
    const p = D.m[model][i], e = p - hedef;
    const bil = (v, birim, d = 0) => (Number.isFinite(v) ? `${sayi(v, d)} ${birim}` : "eksik");
    m = `Tahmin anı ${an(D.yil, t)}. O anda ışınım ${bil(D.hava.bosluk.includes(t) ? NaN : D.hava.G[t], "W/m²")}, hava ${bil(D.hava.T[t], "°C", 1)}, debi ${bil(D.y[t], "g/h")}. ` +
      `Hedef ${an(D.yil, i)}: ${kisa(model)} ${sayi(p)} g/h dedi, fizik hedefi ${sayi(hedef)} g/h. Hata ${e >= 0 ? "+" : "−"}${sayi(Math.abs(e))} g/h. ${kisa(ref)} ${sayi(D.m[ref][i])} g/h demişti.`;
    sonuc = Math.abs(e) < 50 ? "Bu saatte tahmin hedefe yakın." : e > 0 ? "Model fazla tahmin etmiş; hava beklenenden kapalı olmuş olabilir." : "Model eksik tahmin etmiş; hava beklenenden açık olmuş olabilir.";
  }
  $("tek-metin").textContent = m;
  $("gecmis-sonuc").textContent = sonuc;
}

/** Yilin her yerel gunu icin puan hesaplayip en yuksegine gider. */
function ara(puan) {
  if (!hazir()) return;
  const gunler = new Map();
  D.gunduz.forEach((i) => {
    const g = Math.floor((i + FARK) / 24);
    if (!gunler.has(g)) gunler.set(g, []);
    gunler.get(g).push(i);
  });
  let en = null;
  gunler.forEach((saatler, g) => {
    if (saatler.length < 6 || g >= yilGun()) return; // eksik gunler yanlis sonuc verir
    const p = puan(saatler);
    if (!en || p > en.p) en = { g, p };
  });
  sure = 1;
  sureKur();
  $("gun").value = gunMetni(D.yil, en.g);
  ciz();
}

function sureKur() {
  secenek($("sure"), [[1, "1 gün"], [7, "7 gün"]], sure, (v) => { sure = v; ciz(); });
}

function kaydir(yon) {
  const { yil, gun } = gunSirasi($("gun").value);
  const yeni = gunMetni(yil, gun + yon * sure);
  if (yeni < $("gun").min || yeni > $("gun").max) return;
  $("gun").value = yeni;
  yukle().catch(hataGoster);
}

async function basla() {
  bilgi = await veri("bilgi");
  $("ufuk").innerHTML = bilgi.bolme.ufuklar.map((h) => `<option value="${h}">${h} saat</option>`).join("");
  secenek($("sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; model = null; yukle().catch(hataGoster); });
  sureKur();
  $("ufuk").onchange = (e) => { ufuk = +e.target.value; model = null; yukle().catch(hataGoster); };
  $("model").onchange = (e) => { model = e.target.value; ciz(); };
  $("gun").onchange = () => $("gun").value && $("gun").checkValidity() && yukle().catch(hataGoster);
  $("hedef").oninput = tek;
  $("onceki").onclick = () => kaydir(-1);
  $("sonraki").onclick = () => kaydir(1);
  $("enkotu").onclick = () => ara((s) => olcut(model, s).mae);
  $("eniyi").onclick = () => { const r = referans(); ara((s) => olcut(r, s).mae - olcut(model, s).mae); };
  await yukle();
}

Promise.all([basla(), agac()]).catch(hataGoster);
