import { veri, sayi, yuzde, secenek, hataGoster, SEHIR } from "./ortak.js";
import { xy, cubuklar, tablo, s as sag } from "./grafik.js";
import { tasarim, hesapla } from "./fizik.js";
import { gunSirasi, utcSira, ikiHane, FARK } from "./saat.js";

const $ = (id) => document.getElementById(id);
// kaydirici: [carpan (ekran degeri = model degeri * carpan), ondalik]
const SISTEM = { P_PEAK: [1, 0], ETA_SISTEM: [100, 0], PANEL_VERIMI: [100, 1], P_NOM: [1, 0], P_MIN_ORAN: [100, 0], R_ALAN: [1, 2], YAS_SAAT: [1, 0] };
const HAVA = { saat: 0, G: 0, T: 1 };

let sabit, sehir = "istanbul", hava, yil, gun, elle = false;

const deger = (id) => +$(id).value;
const yazDeger = (id, d) => ($(id + "-v").textContent = id === "saat" ? `${ikiHane(deger(id))}.00` : sayi(deger(id), d));
const sistem = () => tasarim(sabit, Object.fromEntries(Object.entries(SISTEM).map(([k, [c]]) => [k, deger(k) / c])));
const saatlik = (h) => {
  const i = utcSira(gun, h);
  return i < 0 ? { G: 0, T: hava.T[0], bos: false } : { G: hava.G[i], T: hava.T[i], bos: hava.bosluk.includes(i) };
};

async function yukle() {
  const t = gunSirasi($("gun").value);
  yil = t.yil;
  gun = t.gun;
  hava = await veri(`hava/${sehir}_${yil}`);
  veridenAl();
}

function veridenAl() {
  if (!hava) return; // ilk veri henuz gelmedi
  const v = saatlik(deger("saat"));
  $("G").value = v.G;
  $("T").value = v.T;
  elle = false;
  ciz();
  gunBoyu();
}

function ciz() {
  if (!hava) return; // ilk veri henuz gelmedi
  const p = sistem();
  const G = deger("G"), T = deger("T");
  const r = hesapla(G, T, p);
  for (const [k, d] of Object.entries(HAVA)) yazDeger(k, d);
  for (const [k, [, d]] of Object.entries(SISTEM)) yazDeger(k, d);
  const v = saatlik(deger("saat"));
  $("kaynak").textContent = elle
    ? "Işınım ya da sıcaklık elle değiştirildi: bu senin senaryon, o günün verisi değil."
    : v.bos
      ? "Bu saatte uydu gözlemi eksik. Gösterilen ışınım geçmiş değerlerden doldurulmuş bir tahmin."
      : `Işınım ve sıcaklık PVGIS verisinden: ${SEHIR[sehir]}, ${new Date($("gun").value).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}, ${ikiHane(deger("saat"))}.00.`;

  $("buyukler").removeAttribute("data-yukleniyor");
  $("buyukler").innerHTML = [
    ["Hidrojen", `${sayi(r.mdot)} g/h`], ["Oksijen", `${sayi(r.o2, 2)} kg/h`],
    ["Su tüketimi (en az)", `${sayi(r.su, 2)} kg/h`], ["Elektrolizör yükü", yuzde(r.kullanim)],
  ].map(([ad, d]) => `<div><h3 class="k">${ad}</h3><span class="deger">${d}</span></div>`).join("");

  let m;
  if (G < p.G_ESIK) m = `Panele neredeyse ışık düşmüyor (${p.G_ESIK} W/m² altı). Üretim yok.`;
  else if (r.P_stack === 0) m = `Panel ${sayi(r.P_dc, 1)} kW verebiliyor, elektrolizörün çalışması için en az ${sayi(p.P_MIN_ORAN * p.P_NOM, 1)} kW gerekiyor. Sistem bekliyor ve bu elektrik kullanılmıyor.`;
  else {
    const etki = p.GAMMA * (r.T_mod - 25);
    m = `Elektrolizör yükü ${yuzde(r.kullanim)}. ` +
      (r.kirpilan > 0.05 ? `Elektrolizör tavanda: panelin ${sayi(r.kirpilan, 1)} kW'lık fazlası kullanılamıyor. ` : "") +
      `Panel ${sayi(r.T_mod)} °C'de; sıcaklık yüzünden gücü 25 °C'ye göre ${yuzde(Math.abs(etki), 1)} ${etki < 0 ? "düşük" : "yüksek"}. ` +
      `1 kg hidrojen için stack'e ${sayi(r.ozgul, 1)} kWh giriyor.`;
  }
  $("aciklama").textContent = m;

  const h2guc = (r.mdot / 1000) * p.LHV_H2;
  const satir = (ad, d, ml) => ({ ad, deger: d, ml });
  cubuklar($("akis"), [
    satir("Panel çıkışı", r.P_pv), satir("DC/DC dönüşüm kaybı", r.dcdc_kayip), satir("Tavanda kullanılamayan", r.kirpilan),
    satir("Minimum yük altında kalan", r.min_alti), satir("Elektrolizöre giren", r.P_stack, true),
    satir("Hidrojende saklanan (alt ısıl değer)", h2guc, true), satir("Stack'te ısı ve diğer kayıplar", Math.max(r.P_stack - h2guc, 0)),
  ], { bicim: (x) => sayi(x, 1) + " kW", enAz: 0, enCok: Math.max(r.P_pv, 1) });
  $("akis-sonuc").textContent = r.P_pv === 0 ? "Panelden güç gelmiyor." : `Panel elektriğinin ${yuzde(h2guc / r.P_pv)} kadarı hidrojende saklanıyor.`;

  const yok = (x, f) => (x === null ? "tanımsız (üretim yok)" : f(x));
  tablo($("ara"), ["Büyüklük", sag("Değer")], [
    ["Panel (modül) sıcaklığı", `${sayi(r.T_mod, 1)} °C`], ["Stack sıcaklığı", `${sayi(r.T_stack, 1)} °C`],
    ["Stack akımı", `${sayi(r.I, 1)} A`], ["Akım yoğunluğu", `${sayi(r.j, 3)} A/cm²`], ["Hücre alanı", `${sayi(p.A_HUCRE)} cm² × ${p.N_HUCRE} hücre`],
    ["Hücre gerilimi", `${sayi(r.V, 3)} V`], ["Alan direnci", `${sayi(r.R, 3)} Ω·cm²`], ["Faraday verimi", sayi(r.eta_F, 3)],
    ["Özgül tüketim (stack)", yok(r.ozgul, (x) => `${sayi(x, 1)} kWh/kg`)], ["Stack verimi (LHV)", yok(r.verim_stack, (x) => yuzde(x, 1))],
    ["Panel çıkışından hidrojene", yok(r.verim_pv_h2, (x) => yuzde(x, 1))], ["Güneş ışığından hidrojene", yok(r.verim_gunes_h2, (x) => yuzde(x, 1))],
    ["Gereken panel alanı", `${sayi(r.alan)} m²`],
    ["Isı (termonötr gerilime göre)", r.I > 0 ? `${sayi(r.isi, 1)} kW${r.isi < 0 ? ", çevreden ısı alıyor" : ""}` : "0 kW"],
  ].map(([a, b]) => [a, sag(b)]));
}

function gunBoyu() {
  if (!hava) return; // ilk veri henuz gelmedi
  const p = sistem();
  const saatler = Array.from({ length: 24 }, (_, h) => ({ h, ...saatlik(h) }));
  const r = saatler.map((v) => hesapla(v.G, v.T, p));
  const x = saatler.map((v) => ikiHane(v.h));
  xy($("g-guc"), { x, xAd: "yerel saat", yAd: "kW", baslik: "Gün boyu güç", yukseklik: 230, tabloYok: true, ondalik: 0, seriler: [
    { ad: "Panel çıkışı", y: r.map((q) => q.P_pv), renk: "var(--gunes)" }, { ad: "Elektrolizöre giren", y: r.map((q) => q.P_stack), renk: "var(--su)" }] });
  xy($("g-h2"), { x, xAd: "yerel saat", yAd: "g/h", baslik: "Gün boyu hidrojen", yukseklik: 220, tabloYok: true, seriler: [{ ad: "Hidrojen", y: r.map((q) => q.mdot), renk: "var(--h2)" }] });
  tablo($("g-saatlik"), ["Saat", sag("Işınım W/m²"), sag("Hava °C"), sag("Panel kW"), sag("Stack kW"), sag("H₂ g/h")],
    saatler.map((v, i) => [x[i] + (v.bos ? " (eksik veri)" : ""), sag(sayi(v.G)), sag(sayi(v.T, 1)), sag(sayi(r[i].P_pv, 1)), sag(sayi(r[i].P_stack, 1)), sag(sayi(r[i].mdot))]));
  const top = (k) => r.reduce((a, q) => a + q[k], 0);
  const h2 = top("mdot") / 1000, calisan = r.filter((q) => q.P_stack > 0).length;
  const kayip = top("kirpilan") + top("min_alti");
  tablo($("g-toplam"), ["Gün toplamı", sag("Değer")], [
    ["Hidrojen", `${sayi(h2, 2)} kg`], ["Oksijen", `${sayi(top("o2"), 1)} kg`], ["Su (stokiyometrik)", `${sayi(top("su"), 1)} kg`],
    ["Panel elektriği", `${sayi(top("P_pv"))} kWh`], ["Elektrolizöre giren", `${sayi(top("P_stack"))} kWh`],
    ["Tavanda kullanılamayan", `${sayi(top("kirpilan"), 1)} kWh`], ["Minimum yük altında kalan", `${sayi(top("min_alti"), 1)} kWh`],
    ["DC/DC kaybı", `${sayi(top("dcdc_kayip"), 1)} kWh`], ["Çalışma süresi", `${calisan} saat`], ["Kapasite kullanımı (24 saat)", yuzde(top("kullanim") / 24, 1)],
  ].map(([a, b]) => [a, sag(b)]));
  const bos = saatler.filter((v) => v.bos).length;
  $("g-sonuc").textContent = `Günde ${sayi(h2, 1)} kg hidrojen. Panel elektriğinin ${top("P_pv") ? yuzde(kayip / top("P_pv")) : "%0"} kadarı tavan ya da minimum yük yüzünden kullanılamıyor.` +
    (bos ? ` Bu günde ${bos} saatlik uydu verisi eksik ve doldurulmuş.` : "");
}

async function basla() {
  sabit = (await veri("param")).sabit;
  const varsayilan = () => {
    const p = tasarim(sabit);
    for (const [k, [c]] of Object.entries(SISTEM)) $(k).value = +(p[k] * c).toFixed(4);
  };
  varsayilan();
  $("saat").value = 12;
  secenek($("sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; yukle().catch(hataGoster); });
  $("gun").addEventListener("change", () => {
    if (!$("gun").value || !$("gun").checkValidity()) return;
    yukle().catch(hataGoster);
  });
  $("saat").addEventListener("input", veridenAl);
  ["G", "T"].forEach((k) => $(k).addEventListener("input", () => { elle = true; ciz(); }));
  Object.keys(SISTEM).forEach((k) => $(k).addEventListener("input", () => { ciz(); gunBoyu(); }));
  $("sifirla").onclick = () => { varsayilan(); ciz(); gunBoyu(); };
  await yukle();
}

basla().catch(hataGoster);
