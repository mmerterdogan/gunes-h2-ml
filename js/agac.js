// Gezilebilir kucuk karar agaci (hikaye ve ML laboratuvari ortak kullanir).
import { veri, sayi, secenek, SEHIR } from "./ortak.js";

const $ = (id) => document.getElementById(id);

/* -------------------------------------------------------- karar agaci */
const OZ = {
  mdot_H2: ["Şu anki debi (g/h)", 0, 1100, 10, 600],
  kt_son: ["Son berraklık indeksi", 0, 1.2, 0.02, 0.8],
  zarf_ileri: ["Hedef saatin berrak gök ışınımı (W/m²)", 0, 1100, 10, 700],
  H_sun_ileri: ["Hedef saatte güneş yüksekliği (°)", 0, 75, 1, 40],
  T2m: ["Hava sıcaklığı (°C)", -10, 40, 1, 18],
};
export async function agac() {
  const a = await veri("agac");
  let sehir = "istanbul";
  const deger = Object.fromEntries(Object.entries(OZ).map(([k, v]) => [k, v[4]]));
  const ondalik = (k) => (k === "kt_son" ? 2 : 0);
  const gez = () => {
    let d = a[sehir].kok;
    const yol = [];
    while (d.oznitelik) {
      const evet = deger[d.oznitelik] <= d.esik;
      yol.push(`<li>${OZ[d.oznitelik][0]} ≤ ${sayi(d.esik, ondalik(d.oznitelik))} mi? <strong>${evet ? "Evet" : "Hayır"}</strong></li>`);
      d = evet ? d.sol : d.sag;
    }
    yol.push(`<li class="yaprak">Tahmin: ${sayi(d.deger)} g/h (bu yaprakta ${sayi(d.n)} eğitim saati var, değer onların ortalaması)</li>`);
    $("agac-yol").innerHTML = yol.join("");
    $("agac-not").textContent = `Bu küçük ağacın 1 saatlik test hatası ${sayi(a[sehir].test.MAE)} g/h. Projenin asıl modelleri bundan belirgin biçimde iyi.`;
  };
  $("agac-girdi").removeAttribute("data-yukleniyor");
  $("agac-girdi").innerHTML = Object.entries(OZ).map(([k, [ad, min, max, adim, v]]) =>
    `<div><label for="a-${k}">${ad}: <strong id="a-${k}-v">${sayi(v, ondalik(k))}</strong></label><input type="range" id="a-${k}" data-k="${k}" min="${min}" max="${max}" step="${adim}" value="${v}"></div>`).join("");
  $("agac-girdi").addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    deger[k] = +e.target.value;
    $(`a-${k}-v`).textContent = sayi(deger[k], ondalik(k));
    gez();
  });
  secenek($("agac-sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; gez(); });
  gez();
}
