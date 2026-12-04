// Tum sayfalarda ortak: tema, ilerleme cubugu, terim sozlugu, veri yukleme, sayi bicimi.

export const SOZLUK = {
  elektroliz: ["Elektroliz", "Elektrik enerjisiyle bir maddeyi, burada suyu, bileşenlerine ayırma."],
  pem: ["PEM elektrolizör", "Proton geçiren polimer membranlı elektrolizör. Yaklaşık 50-80 °C'de çalışır."],
  stack: ["Stack", "Elektrolizör hücrelerinin seri bağlanıp üst üste dizildiği ana gövde."],
  isinim: ["Işınım, G(i)", "Eğik panel yüzeyine düşen güneş gücü, W/m²."],
  debi: ["Hidrojen debisi", "Birim zamanda üretilen hidrojen kütlesi. Bu sitede g/h."],
  faraday: ["Faraday verimi", "Akımın hidrojene dönüşen payı. Düşük yükte, gaz geçişi yüzünden düşer."],
  zarf: ["Berrak gök zarfı", "Aynı saat ve mevsimde, bulutsuz sayılabilecek en yüksek ışınım düzeyi. Eğitim yıllarından hesaplanır."],
  kt: ["Berraklık indeksi", "Ölçülen ışınımın berrak gök zarfına oranı. 1'e yakınsa hava açık, 0'a yakınsa kapalı."],
  referans: ["Referans yöntem", "Makine öğrenmesi kullanmayan basit tahmin. Bir model ancak bunu geçtiği ölçüde değer katar."],
  akilli: ["Akıllı kalıcılık", "Havanın şu anki berraklığının hedef saatte de süreceğini varsayan referans."],
  ozellik: ["Öznitelik", "Modele girdi olarak verilen her bir sayı."],
  ufuk: ["Tahmin ufku", "Kaç saat sonrasının tahmin edildiği."],
  mae: ["MAE", "Ortalama mutlak hata: tahminler gerçek değerden ortalama kaç g/h sapıyor."],
  rmse: ["RMSE", "Karesel ortalama hata. Büyük hataları MAE'den daha ağır cezalandırır."],
  r2: ["R²", "Modelin, hep ortalamayı söylemeye kıyasla hatanın ne kadarını açıkladığı. Doğruluk yüzdesi değildir."],
  skill: ["Skill skoru", "1 − (model hatası / referans hatası). 0 ise kazanç yok, pozitifse model referanstan iyi."],
  sizinti: ["Veri sızıntısı", "Tahmin anında bilinemeyecek bir bilginin modele karışması. Skoru sahte biçimde yükseltir."],
  walk: ["Walk-forward doğrulama", "Model geçmiş yıllarla eğitilir, sonraki yılda denenir. Pencere ileri kaydırılarak yinelenir."],
};

export const sayi = (v, d = 0) =>
  Number(v).toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const yuzde = (v, d = 0) => (v < 0 ? "−%" + sayi(-v * 100, d) : "%" + sayi(v * 100, d));
export const SEHIR = { istanbul: "İstanbul", konya: "Konya" };
export const HIBRIT = "Hibrit (LightGBM + fizik)";
export const kisa = (m) => ({ "Klimatoloji-kalıcılık karışımı": "Karışım referansı", [HIBRIT]: "Hibrit" }[m] || m);

const bellek = new Map();
export function veri(ad) {
  if (!bellek.has(ad)) {
    bellek.set(ad, fetch(`data/${ad}.json`).then((r) => {
      if (!r.ok) throw new Error(`${ad}: ${r.status}`);
      return r.json();
    }));
  }
  return bellek.get(ad);
}

export function hataGoster(e) {
  console.error(e);
  document.querySelectorAll("[data-yukleniyor]").forEach((el) => {
    el.innerHTML = '<p class="hata">Veri yüklenemedi. Sayfayı bir web sunucusu üzerinden açın (python -m http.server).</p>';
  });
}

/** <span data-s="anahtar"> alanlarini doldurur. */
export function bagla(degerler) {
  document.querySelectorAll("[data-s]").forEach((el) => {
    const v = degerler[el.dataset.s];
    if (v !== undefined) el.textContent = v;
  });
}

/** Bir dugme grubunu radyo gibi calistirir. */
export function secenek(kap, ogeler, secili, degisti) {
  kap.innerHTML = "";
  ogeler.forEach(([deger, ad]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = ad;
    b.setAttribute("aria-pressed", String(deger === secili));
    b.onclick = () => {
      kap.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      degisti(deger);
    };
    kap.append(b);
  });
}

function tema() {
  const dugme = document.getElementById("tema");
  let kayitli = null;
  try { kayitli = localStorage.getItem("tema"); } catch { /* depolama kapali olabilir */ }
  if (kayitli) document.documentElement.dataset.tema = kayitli;
  const koyuMu = () => (document.documentElement.dataset.tema || (matchMedia("(prefers-color-scheme: dark)").matches ? "koyu" : "acik")) === "koyu";
  const yaz = () => (dugme.textContent = koyuMu() ? "Açık tema" : "Koyu tema");
  dugme.onclick = () => {
    const yeni = koyuMu() ? "acik" : "koyu";
    document.documentElement.dataset.tema = yeni;
    try { localStorage.setItem("tema", yeni); } catch { /* yoksay */ }
    yaz();
  };
  yaz();
}

function ilerleme() {
  const c = document.getElementById("ilerleme");
  const g = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    c.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
  };
  addEventListener("scroll", g, { passive: true });
  g();
}

function sozluk() {
  let balon = null;
  const kapat = () => { balon?.remove(); balon = null; };
  document.querySelectorAll("button.t[data-t]").forEach((b) => {
    b.type = "button";
    b.onclick = (e) => {
      e.stopPropagation();
      const acikBu = balon?.dataset.t === b.dataset.t;
      kapat();
      if (acikBu) return;
      const [ad, metin] = SOZLUK[b.dataset.t];
      balon = document.createElement("div");
      balon.id = "balon";
      balon.dataset.t = b.dataset.t;
      balon.setAttribute("role", "status");
      balon.innerHTML = `<strong>${ad}.</strong> ${metin}`;
      document.body.append(balon);
      const r = b.getBoundingClientRect();
      balon.style.top = r.bottom + scrollY + 6 + "px";
      balon.style.left = Math.max(8, Math.min(r.left, innerWidth - balon.offsetWidth - 12)) + "px";
    };
  });
  addEventListener("click", kapat);
  addEventListener("keydown", (e) => e.key === "Escape" && kapat());
}

tema();
ilerleme();
sozluk();
