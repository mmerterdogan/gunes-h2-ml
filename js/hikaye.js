import { veri, sayi, yuzde, bagla, secenek, hataGoster, SEHIR, kisa } from "./ortak.js";
import { xy } from "./grafik.js";

const $ = (id) => document.getElementById(id);

/* ---------------------------------------------------------- sistem zinciri */
const ZINCIR = [
  ["Güneş", "Enerjinin kaynağı", "Panel yüzeyine ışık gönderir. Gücü saat, mevsim ve bulutla değişir.", "Sistemin tek enerji girdisi", "Güneş ışığı → panel yüzeyindeki ışınım (W/m²)", "Tüm değişkenliğin kaynağı burası."],
  ["PV panel", "Güneş paneli (fotovoltaik)", "Yarı iletken hücreler ışığı doğrudan doğru akıma çevirir.", "100 kWp kurulu güç", "Işınım ve hava sıcaklığı → elektrik gücü (kW)", "Panel ısındıkça gücü azalır; modelde her °C için %0,35."],
  ["Güç yönetimi", "DC/DC dönüştürücü ve kontrol", "Panelin gerilimini elektrolizöre uyarlar, gücü sınırlar.", "Fazlasını kırpar, çok azında sistemi bekletir", "Panel gücü → stack gücü (0 ya da 5-50 kW)", "%4 dönüşüm kaybı; 5 kW altında üretim durur, 50 kW üstü kullanılamaz."],
  ["Su", "Saflaştırılmış su beslemesi", "Elektrolizöre iyonlarından arındırılmış su verilir.", "Hidrojenin hammaddesi", "Su → 1 kg H₂ için en az yaklaşık 8,9 kg su", "Saflaştırma kayıpları modelde yok."],
  ["Elektrolizör", "PEM elektrolizör stack'i", "Membranla ayrılmış hücrelerde suyu hidrojen ve oksijene ayırır.", "Elektriği kimyasal enerjiye çevirir", "Elektrik + su → H₂ + O₂ + ısı", "Gerilim kayıpları ısıya döner; yaşlandıkça direnci artar."],
  ["Hidrojen", "Ürün gaz", "Katotta toplanır, kurutulur.", "Tahmin edilen büyüklük: debisi", "Stack → g/h cinsinden H₂ (yan ürün: O₂)", "Düşük yükte Faraday verimi düşer."],
  ["Depolama", "Tank", "Gaz genellikle sıkıştırılarak saklanır.", "Üretim ile tüketim zamanını ayırır", "H₂ → daha sonra yakıt ya da hammadde", "Bu çalışmada modellenmedi. Tahminin işe yarayacağı yerlerden biri."],
];

function zincir() {
  const dar = matchMedia("(max-width: 620px)").matches; // telefonda zincir dikey cizilir
  const konum = dar
    ? [[220, 40], [220, 130], [220, 220], [75, 310], [220, 310], [220, 400], [220, 490]]
    : [[70, 70], [210, 70], [350, 70], [490, 180], [490, 70], [630, 70], [770, 70]];
  const yol = [[0, 1, "gunes-d"], [1, 2, "gunes-d"], [2, 4, "gunes-d"], [3, 4, "su"], [4, 5, "h2"], [5, 6, "h2"]];
  const oklar = yol.map(([a, b, r]) => `<path class="akis" stroke="var(--${r})" d="M${konum[a]}L${konum[b]}"/>`).join("");
  const kutular = ZINCIR.map((z, i) => {
    const [x, y] = konum[i];
    return `<g role="button" tabindex="0" data-i="${i}" aria-pressed="false" aria-label="${z[0]}"><rect class="kutu" x="${x - 60}" y="${y - 32}" width="120" height="64" rx="8"/><text x="${x}" y="${y + 5}" text-anchor="middle">${z[0]}</text></g>`;
  }).join("");
  $("zincir-sema").innerHTML = `<svg viewBox="${dar ? "0 0 295 525" : "0 0 840 225"}" role="group" aria-label="Sistem şeması">${oklar}${kutular}</svg>`;
  const sec = (i) => {
    $("zincir-sema").querySelectorAll("[data-i]").forEach((g) => g.setAttribute("aria-pressed", String(+g.dataset.i === i)));
    const [, ne, nasil, gorev, gc, etki] = ZINCIR[i];
    $("zincir-panel").innerHTML = `<h4>${ne}</h4><dl><dt>Nasıl çalışır</dt><dd>${nasil}</dd><dt>Görevi</dt><dd>${gorev}</dd><dt>Girdi → çıktı</dt><dd>${gc}</dd><dt>Performansa etkisi</dt><dd>${etki}</dd></dl>`;
  };
  $("zincir-sema").querySelectorAll("[data-i]").forEach((g) => {
    g.addEventListener("click", () => sec(+g.dataset.i));
    g.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), sec(+g.dataset.i)));
  });
  sec(4);
  $("durdur").onclick = (e) => {
    const d = document.body.classList.toggle("durdu");
    e.target.setAttribute("aria-pressed", String(d));
    e.target.textContent = d ? "Hareketi başlat" : "Hareketi durdur";
    document.querySelectorAll("svg").forEach((s) => (d ? s.pauseAnimations?.() : s.unpauseAnimations?.()));
  };
}

/* ------------------------------------------------------------ hucre ici */
const ADIMLAR = [
  ["su", "1 · Su girer", "Su anot tarafına beslenir."],
  ["anot", "2 · Anotta ayrışma", "Dış güç kaynağı elektronları anottan çeker. Su ayrışır: oksijen gazı çıkar, geride protonlar (H⁺) ve elektronlar (e⁻) kalır."],
  ["gecis", "3 · İki ayrı yol", "Protonlar membranın içinden katota geçer. Membran elektronları geçirmez; elektronlar dış devreden dolaşır."],
  ["katot", "4 · Katotta hidrojen", "Protonlar ve elektronlar katotta birleşir: hidrojen gazı oluşur."],
];

function hucre() {
  const hareket = (yol, renk, ad, n = 3) => Array.from({ length: n }, (_, i) =>
    `<g class="tanecik"><circle r="11" fill="var(--${renk})"/><text y="4" text-anchor="middle" style="fill:var(--zemin);font-size:11px">${ad}</text><animateMotion dur="3.6s" begin="-${(i * 3.6) / n}s" repeatCount="indefinite" path="${yol}"/></g>`).join("");
  const katman = (k, ic) => `<g data-k="${k}">${ic}</g>`;
  $("hucre-sema").innerHTML = `<svg viewBox="0 0 800 340" role="img" aria-label="PEM elektrolizör hücresi: solda anot, ortada membran, sağda katot; protonlar membrandan, elektronlar dış devreden sağa geçer">
    <rect class="kutu" x="110" y="90" width="230" height="230"/><rect class="kutu" x="460" y="90" width="230" height="230"/>
    <rect x="340" y="90" width="120" height="230" fill="var(--panel)" stroke="var(--cizgi)"/>
    <text x="225" y="112" text-anchor="middle">Anot (+)</text><text x="400" y="112" text-anchor="middle">Membran</text><text x="575" y="112" text-anchor="middle">Katot (−)</text>
    <path d="M225 90V40H575V90" fill="none" stroke="var(--soluk)" stroke-width="2"/>
    ${katman("su", hareket("M20 270H200", "su", "H₂O"))}
    ${katman("anot", hareket("M190 230C180 190 120 170 20 150", "uyari", "O₂", 2))}
    ${katman("gecis", hareket("M245 235H555", "s3", "H⁺", 4) + hareket("M225 150V40H575V150", "gunes", "e⁻", 5))}
    ${katman("katot", hareket("M590 220C640 200 690 190 785 180", "h2", "H₂", 4))}
    <rect class="kutu" x="325" y="20" width="150" height="40" rx="6"/><text x="400" y="45" text-anchor="middle">Güç kaynağı</text>
  </svg>`;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const s = $("hucre-sema").querySelector("svg");
    s.setCurrentTime(1.1);
    s.pauseAnimations();
  }
  const sec = (k) => {
    $("hucre-sema").querySelectorAll("[data-k]").forEach((g) => (g.style.opacity = k === "hepsi" || g.dataset.k === k ? 1 : 0.12));
    $("hucre-metin").textContent = k === "hepsi" ? "Dört adım aynı anda ve sürekli gerçekleşir. Tek tek izlemek için bir adım seç. Tanecik sayıları ve hızları temsilidir." : ADIMLAR.find((a) => a[0] === k)[2];
  };
  secenek($("hucre-adim"), [["hepsi", "Hepsi"], ...ADIMLAR.map((a) => [a[0], a[1]])], "hepsi", sec);
  sec("hepsi");
}

/* ------------------------------------------------------------- uc gun */
async function gunler() {
  const d = await veri("ornek_gunler");
  let sehir = "istanbul", tur = "Açık";
  ["gun-g", "gun-h"].forEach((k) => $(k).removeAttribute("data-yukleniyor"));
  const ciz = () => {
    const g = d[sehir][tur];
    const saat = g.G.map((_, i) => String((i + 3) % 24).padStart(2, "0"));
    // UTC dizisini yerel 00-23 sirasina cevir
    const don = (a) => [...a.slice(-3), ...a.slice(0, -3)];
    const x = don(saat);
    xy($("gun-g"), { x, xAd: "yerel saat", yAd: "W/m²", baslik: `${SEHIR[sehir]} ${tur} gün ışınımı`, seriler: [{ ad: "Işınım", y: don(g.G), renk: "var(--gunes)" }], yukseklik: 220 });
    xy($("gun-h"), { x, xAd: "yerel saat", yAd: "g/h", baslik: `${SEHIR[sehir]} ${tur} gün hidrojen debisi`, seriler: [{ ad: "Hidrojen", y: don(g.h2), renk: "var(--h2)" }], yukseklik: 220 });
    const kg = g.h2.reduce((a, b) => a + b, 0) / 1000;
    const tavan = g.P_stack.filter((p) => p >= 49.9).length;
    $("gun-ozet").textContent = `${SEHIR[sehir]}, ${new Date(g.tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}: gün toplamı ${sayi(kg, 1)} kg hidrojen. Elektrolizör ${tavan} saat tavanda çalışıyor.`;
  };
  secenek($("gun-sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; ciz(); });
  secenek($("gun-tur"), [["Açık", "Açık"], ["Parçalı", "Parçalı"], ["Kapalı", "Kapalı"]], tur, (v) => { tur = v; ciz(); });
  ciz();
}

/* -------------------------------------------------------- zaman ekseni */
function zaman() {
  const ciz = (h) => {
    const once = 6;
    $("zaman-serit").innerHTML = Array.from({ length: once + 25 }, (_, i) => {
      const k = i - once;
      const sinif = k < 0 ? "gecmis" : k === 0 ? "simdi" : k === h ? "hedef" : "";
      const yazi = k === 0 ? "şimdi" : k === h ? "+" + h : "";
      return `<div class="${sinif}">${yazi}</div>`;
    }).join("");
    $("zaman-metin").textContent = `Şimdiden ${h} saat sonrası tahmin ediliyor. Mavi kutular ölçülmüş geçmiş, sarı kutu hedef. Aradaki ve hedefteki hava bilinmiyor.`;
  };
  secenek($("ufuk-secim"), [1, 3, 6, 12, 24].map((h) => [h, h + " saat"]), 3, ciz);
  ciz(3);
}

/* ------------------------------------------------- asiri ogrenme (temsili) */
function asiri() {
  let tohum = 7;
  const r = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  const gercek = (x) => 50 + 38 * Math.sin(x * 4.5);
  const uret = () => Array.from({ length: 48 }, (_, i) => ({ x: (i + r() * 0.8) / 48, y: 0 })).map((p) => ({ x: p.x, y: gercek(p.x) + (r() - 0.5) * 42 }));
  const egitim = uret(), yeni = uret();
  const ciz = () => {
    const k = +$("karmasik").value;
    const kutu = (x) => Math.min(k - 1, Math.floor(x * k));
    const genel = egitim.reduce((a, p) => a + p.y, 0) / egitim.length;
    const ort = Array.from({ length: k }, (_, i) => {
      const s = egitim.filter((p) => kutu(p.x) === i);
      return s.length ? s.reduce((a, p) => a + p.y, 0) / s.length : genel;
    });
    const hata = (v) => v.reduce((a, p) => a + Math.abs(p.y - ort[kutu(p.x)]), 0) / v.length;
    $("karmasik-deger").textContent = k;
    xy($("asiri"), { x: egitim.map((_, i) => (i % 8 ? "" : String(i))), xAd: "örnek (soldan sağa)", yAd: "değer", baslik: "Temsili aşırı öğrenme örneği", yukseklik: 240,
      seriler: [{ ad: "Eğitim noktaları", y: egitim.map((p) => p.y), renk: "var(--s1)", kesik: true }, { ad: "Modelin tahmini", y: egitim.map((p) => ort[kutu(p.x)]), renk: "var(--s5)" }] });
    $("asiri-metin").textContent = `Eğitim hatası ${sayi(hata(egitim), 1)}, yeni noktalardaki hata ${sayi(hata(yeni), 1)}.`;
  };
  $("karmasik").oninput = ciz;
  ciz();
}

/* -------------------------------------------------------- karar agaci */
const OZ = {
  mdot_H2: ["Şu anki debi (g/h)", 0, 1100, 10, 600],
  kt_son: ["Son berraklık indeksi", 0, 1.2, 0.02, 0.8],
  zarf_ileri: ["Hedef saatin berrak gök ışınımı (W/m²)", 0, 1100, 10, 700],
  H_sun_ileri: ["Hedef saatte güneş yüksekliği (°)", 0, 75, 1, 40],
  T2m: ["Hava sıcaklığı (°C)", -10, 40, 1, 18],
};
async function agac() {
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

/* ------------------------------------------------------------- sonuc */
async function sonuc() {
  const [m, b, p] = await Promise.all([veri("metrik"), veri("bilgi"), veri("param")]);
  const al = (s, h, ad) => m.metrik.find((r) => r.lokasyon === s && r.ufuk === h && r.model === ad && r.kume === "gunduz");
  const bil = (s, h) => b.lokasyon[s][h];
  const bs = (s, h, ad) => m.bootstrap.find((r) => r.lokasyon === s && r.ufuk === h && r.model === ad);
  const n = p.nominal;
  const d = {
    vrev: sayi(n.V_rev_V, 2), vakt: sayi(n.V_akt_V, 2), vohm: sayi(n.V_ohm_V, 2), v: sayi(n.V_hucre_V, 2),
    j: sayi(n.j_A_cm2, 2), mdot: sayi(n.mdot_kg_h, 2), ozgul: sayi(n.ozgul_kWh_kg, 1), nominal: sayi(b.nominal_debi_g_h),
    gel: `${b.bolme.gelistirme[0]}-${b.bolme.gelistirme.at(-1)}`, test: `${b.bolme.test[0]}-${b.bolme.test.at(-1)}`,
  };
  for (const [s, k] of [["istanbul", "ist"], ["konya", "kon"]]) {
    const i = bil(s, 1);
    d[k + "1ref"] = sayi(al(s, 1, i.en_iyi_referans).MAE, 1);
    d[k + "1ml"] = sayi(al(s, 1, i.en_iyi_ml).MAE, 1);
    d[k + "1skill"] = yuzde(bs(s, 1, i.en_iyi_ml).skill_eniyi, 1);
  }
  bagla(d);

  const yil = b.veri.istanbul.parametreler;
  $("yillar").innerHTML = Array.from({ length: yil.endyear - yil.startyear + 1 }, (_, i) => {
    const y = yil.startyear + i;
    const c = b.bolme.test.includes(y) ? "t" : b.bolme.walk_forward.includes(y) ? "d" : b.bolme.gelistirme.includes(y) ? "e" : "";
    return `<span class="${c}">${String(y).slice(2)}</span>`;
  }).join("");

  let sehir = "istanbul";
  const ufuklar = b.bolme.ufuklar;
  const ciz = () => {
    const seri = (ad, sec, renk, kesik) => ({ ad, renk, kesik, y: ufuklar.map((h) => al(sehir, h, sec(h)).MAE) });
    xy($("sonuc-ufuk"), { x: ufuklar.map((h) => h + " s"), xAd: "tahmin ufku", yAd: "ortalama mutlak hata, g/h", baslik: `${SEHIR[sehir]}: ufka göre hata`, ondalik: 0,
      seriler: [seri("Yalın kalıcılık", () => "Kalıcılık", "var(--s1)", true), seri(kisa("Klimatoloji-kalıcılık karışımı"), (h) => bil(sehir, h).en_iyi_referans, "var(--s2)"), seri("Seçilen ML modeli", (h) => bil(sehir, h).en_iyi_ml, "var(--s5)")] });
  };
  secenek($("sonuc-sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; ciz(); });
  ciz();

  const hepsi = Object.keys(SEHIR).flatMap((s) => ufuklar.map((h) => ({ s, h, ...bs(s, h, bil(s, h).en_iyi_ml) })));
  const anlamli = hepsi.filter((r) => r.skill_eniyi_alt > 0);
  const degil = hepsi.filter((r) => r.skill_eniyi_alt <= 0);
  $("kazanc-metin").textContent = `İki şehir ve beş ufuktan oluşan ${hepsi.length} durumun ${anlamli.length} tanesinde ortalama hatadaki kazanç istatistiksel olarak sıfırdan ayrılıyor (${yuzde(Math.min(...anlamli.map((r) => r.skill_eniyi)), 1)} ile ${yuzde(Math.max(...anlamli.map((r) => r.skill_eniyi)), 1)} arası).` +
    (degil.length ? ` Ayrılmayanlar: ${degil.map((r) => `${SEHIR[r.s]} ${r.h} saat`).join(", ")}.` : "") +
    ` En zayıfı 24 saatlik ufuk: İstanbul'da kazanç ${yuzde(bs("istanbul", 24, bil("istanbul", 24).en_iyi_ml).skill_eniyi, 1)}, güven aralığının alt ucu ${yuzde(bs("istanbul", 24, bil("istanbul", 24).en_iyi_ml).skill_eniyi_alt, 1)}.`;

  const kapali = Object.keys(SEHIR).map((s) => {
    const sec = (ad) => m.kirilim.find((r) => r.lokasyon === s && r.ufuk === 1 && r.tur === "gokyuzu" && r.deger === "Kapalı" && r.model === ad);
    const ml = sec(bil(s, 1).en_iyi_ml), ref = sec(bil(s, 1).en_iyi_referans);
    return `${SEHIR[s]}'da ML ${sayi(ml.MAE)} g/h, referans ${sayi(ref.MAE)} g/h (R² ${sayi(ml.R2, 2)})`;
  });
  $("kapali-metin").textContent = `Zayıf nokta kapalı hava. Hedef saat kapalı çıktığında bir saatlik tahmin: ${kapali.join("; ")}. Negatif R², o saatlerde modelin sabit bir ortalamadan bile kötü olduğunu gösterir.`;
  $("sonuc-ufuk").removeAttribute("data-yukleniyor");
}

zincir();
hucre();
zaman();
asiri();
Promise.all([gunler(), agac(), sonuc()]).catch(hataGoster);
