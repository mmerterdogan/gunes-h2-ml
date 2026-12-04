import { veri, sayi, yuzde, secenek, hataGoster, SEHIR, kisa } from "./ortak.js";
import { xy, cubuklar, tablo, s } from "./grafik.js";

const $ = (id) => document.getElementById(id);
const REF = ["Kalıcılık", "24 saat kalıcılığı", "İklimsel ortalama", "Berrak gök + fizik", "Akıllı kalıcılık", "Klimatoloji-kalıcılık karışımı"];

const OZ_AD = {
  G_i: "Güncel ışınım", G_lag1: "Işınım, 1 saat önce", G_lag2: "Işınım, 2 saat önce", G_lag3: "Işınım, 3 saat önce",
  mdot_H2: "Güncel debi", mdot_lag1: "Debi, 1 saat önce", mdot_lag2: "Debi, 2 saat önce",
  kt: "Güncel berraklık", kt_lag1: "Berraklık, 1 saat önce", kt_son: "Son geçerli berraklık", kt_ort24: "Son 24 saat ort. berraklık",
  T2m: "Hava sıcaklığı", T2m_lag1: "Sıcaklık, 1 saat önce", WS10m: "Rüzgâr hızı",
  G_ort3: "Işınım ort. (3 saat)", G_std3: "Işınım oynaklığı (3 saat)", G_ort24: "Işınım ort. (24 saat)", G_std24: "Işınım oynaklığı (24 saat)",
  H_sun: "Güncel güneş yüksekliği", H_sun_ileri: "Hedefte güneş yüksekliği", zarf_ileri: "Hedefte berrak gök zarfı",
  mdot_zarf_ileri: "Hedefte berrak gök debisi", kt_dun: "Hedeften 24 saat önceki berraklık",
  saat_sin: "Hedef saat (sin)", saat_cos: "Hedef saat (cos)", gun_sin: "Hedef gün (sin)", gun_cos: "Hedef gün (cos)",
};

function hat(b) {
  const v = b.veri.istanbul;
  const n = b.lokasyon.istanbul["1"];
  const A = [
    ["Veri kaynağı", "Gerçek hava değişkenliği gerekiyor.", `PVGIS v5.3, SARAH3. ${v.parametreler.startyear}-${v.parametreler.endyear}, 35° eğim, güney. Şehir başına ${sayi(v.satir)} saat. Erişim ${v.erisim}.`, "Koordinat → ışınım, sıcaklık, rüzgâr, güneş yüksekliği", "Uydu türevi seri noktayı temsil eder.", "Uydu algoritması hatası, kar ve sis."],
    ["Veri temizleme", "Eksik uydu saatleri gece gibi (sıfır) geliyor.", "Güneş yüksekliği ayrıca hesaplandı; gündüz olup sıfır gelen saatler işaretlendi ve yalnız geçmişteki son geçerli değerden dolduruldu.", "Ham seri → kesintisiz seri + eksik işareti", "Kısa boşlukta berraklık sürer.", "Doldurulan saatlerin gerçek değeri bilinmiyor."],
    ["Fizik modeli", "Ölçülmüş hidrojen verisi yok.", "PV gücü, güç sınırları, stack sıcaklığı, polarizasyon ve Faraday yasası (denklemler aşağıda).", "Işınım, sıcaklık → güç, akım, debi", "Yarı kararlı, yalnız stack.", "Kalibre edilmemiş parametreler."],
    ["Hidrojen üretim verisi", "Modellerin öğreneceği hedef.", "Zincir çıktısına çalışma saatiyle artan direnç ve %2 + tam skala %0,5 gürültü eklendi.", "Fizik çıktısı → hedef seri", "Stack yaşı her yıl sıfırlanır.", "Gerçek arıza ve bakım yok."],
    ["Öznitelik mühendisliği", "Tahmin anında bilinenleri modele uygun biçime sokmak.", "Gecikmeler, hareketli ortalama ve oynaklık, berraklık indeksi, hedef an için güneş yüksekliği, takvim ve eğitim yıllarından berrak gök zarfı.", "Saatlik seri → 27 öznitelik", "Hedef andaki hava girdi değil.", "Zarf, uzun süreli iklim değişimini izlemez."],
    ["Model eğitimi", "Girdi-hedef ilişkisini öğrenmek.", "Ridge, Random Forest, Extra Trees, LightGBM, XGBoost ve hibrit. Ufuk başına ayrı model, seed 42.", `Eğitim: ${sayi(n.n_egitim)} gündüz saati (İstanbul, 1 saat)`, "Geçmişteki ilişki gelecekte de geçerli.", "Aşırı öğrenme."],
    ["Doğrulama", "Ayar ve model seçimini testten ayırmak.", `Walk-forward: ${b.bolme.walk_forward.join(", ")} yıllarının her biri, 2013'ten o yıla kadarki veriyle eğitilen modelle denendi.`, "Aday ayarlar → seçilen ayar", "Yıllar benzer zorlukta.", "Küçük ızgara en iyiyi kaçırabilir."],
    ["Test", "Görülmemiş veride tarafsız ölçüm.", `${b.bolme.test.join(" ve ")} yılları, 2013-2021 ile yeniden eğitilen modeller.`, `${sayi(n.n_test_gunduz)} gündüz saati (şehir başına)`, "İki yıl iklimi temsil eder.", "Aşırı yıllar sonucu kaydırabilir."],
    ["Tahmin", "Ufka göre debiyi vermek.", "Negatif tahmin sıfıra çekilir; güneş ufkun altındaysa debi 0.", "Öznitelik → g/h", "Astronomi kesin bilinir.", "Beklenmeyen bulut."],
    ["Performans değerlendirmesi", "Katkıyı referanslara karşı ölçmek.", "MAE, RMSE, nMAE, R², bias, skill ve gün bloklu bootstrap; mevsim, gökyüzü ve saat kırılımı.", "Tahmin + gerçek → ölçütler", "Hata yapısı durağan.", "Tek ölçüte bakmak yanıltır."],
  ];
  $("hat-liste").removeAttribute("data-yukleniyor");
  $("hat-liste").innerHTML = A.map((a, i) => `<details><summary>${i + 1}. ${a[0]}</summary><div class="tablo"><table><tbody>${["Neden", "Nasıl / yöntem", "Girdi → çıktı", "Varsayım", "Hata kaynağı"].map((k, j) => `<tr><th>${k}</th><td>${a[j + 1]}</td></tr>`).join("")}</tbody></table></div></details>`).join("");
}

function fizikTablolari(p, b) {
  const x = p.sabit;
  const P = [
    ["PV tepe gücü", `${x.P_PEAK} kWp`, "tasarım"], ["Güç sıcaklık katsayısı γ", `${sayi(x.GAMMA * 100, 2)} %/°C`, "tipik kristal Si"], ["NOCT", `${x.NOCT} °C`, "tipik"], ["PV sistem verimi", sayi(x.ETA_SISTEM, 2), "varsayım"], ["DC/DC verimi", sayi(x.ETA_DCDC, 2), "varsayım"],
    ["Elektrolizör nominal gücü", `${x.P_NOM} kW`, "tasarım"], ["Minimum yük", yuzde(x.P_MIN_ORAN), "varsayım"], ["Hücre sayısı / alanı", `${x.N_HUCRE} / ${x.A_HUCRE} cm²`, "tasarım"],
    ["α·z (aktivasyon)", sayi(x.ALFA_Z, 1), "temsili"], ["j₀ (anot)", `${x.J0.toExponential(0)} A/cm²`, "temsili"], ["R (60 °C, yeni)", `${sayi(x.R_ALAN, 2)} Ω·cm²`, "temsili"], ["R sıcaklık katsayısı", `${sayi(x.R_SICAKLIK_KATSAYI * 100, 1)} %/°C`, "temsili"],
    ["Faraday: η_maks, f", `${sayi(x.ETA_F_MAX, 2)}, ${sayi(x.F1_KATSAYI, 3)} (A/cm²)²`, "ampirik, temsili"],
  ];
  $("param").removeAttribute("data-yukleniyor");
  tablo($("param"), ["Parametre", "Değer", "Dayanak"], P);
  const n = p.nominal;
  tablo($("nominal"), ["Büyüklük", s("Değer")], [["Stack akımı", s(sayi(n.I_A, 1) + " A")], ["Akım yoğunluğu", s(sayi(n.j_A_cm2, 3) + " A/cm²")], ["Hücre gerilimi", s(sayi(n.V_hucre_V, 3) + " V")], ["Faraday verimi", s(sayi(n.eta_F, 3))], ["Hidrojen debisi", s(sayi(n.mdot_kg_h, 3) + " kg/h")], ["Özgül tüketim (stack)", s(sayi(n.ozgul_kWh_kg, 1) + " kWh/kg")], ["Stack verimi (LHV)", s(yuzde(x.LHV_H2 / n.ozgul_kWh_kg, 1))]]);
  tablo($("pv"), ["Şehir", s("Enerji oranı (model / PVGIS)"), s("MAE, kW"), s("MAE, ölçeklenince")],
    Object.entries(b.pv_karsilastirma).map(([k, v]) => [SEHIR[k], s(sayi(v.enerji_orani_biz_pvgis, 3)), s(sayi(v.MAE_kW, 2)), s(sayi(v.MAE_olceklenmis_kW, 2))]));
}

async function sonuclar(m, b) {
  let sehir = "istanbul", kirilim = "mevsim";
  $("s-ufuk").innerHTML = b.bolme.ufuklar.map((h) => `<option value="${h}">${h} saat</option>`).join("");
  const sec = () => ({ h: +$("s-ufuk").value, olcut: $("s-olcut").value, kume: $("s-kume").value });
  const bilgi = (h) => b.lokasyon[sehir][h];

  const merdiven = () => {
    const { h, olcut, kume } = sec();
    const r = m.metrik.filter((x) => x.lokasyon === sehir && x.ufuk === h && x.kume === kume);
    const bicim = (v) => sayi(v, olcut === "R2" ? 3 : 1) + (olcut === "nMAE" ? " %" : olcut === "R2" ? "" : " g/h");
    $("g-merdiven").removeAttribute("data-yukleniyor");
    cubuklar($("g-merdiven"), r.map((x) => ({ ad: x.model, deger: x[olcut], ml: !REF.includes(x.model) })), { bicim });
    const i = bilgi(h);
    $("g-merdiven-not").textContent = `${olcut === "R2" ? "Yüksek" : "Düşük"} değer daha iyi. Doğrulamada seçilen ML modeli: ${i.en_iyi_ml}; en iyi referans: ${i.en_iyi_referans}. Örnek sayısı ${sayi(r[0].n)}.`;
    tablo($("t-merdiven"), ["Yöntem", s("MAE"), s("RMSE"), s("nMAE %"), s("R²"), s("Bias")],
      r.map((x) => [x.model, s(sayi(x.MAE, 1)), s(sayi(x.RMSE, 1)), s(sayi(x.nMAE, 2)), s(sayi(x.R2, 3)), s(sayi(x.bias, 1))]));
  };

  const skill = () => {
    const satir = b.bolme.ufuklar.map((h) => {
      const ml = bilgi(h).en_iyi_ml;
      const r = m.bootstrap.find((x) => x.lokasyon === sehir && x.ufuk === h && x.model === ml);
      return { ad: `${h} saat · ${kisa(ml)}`, deger: r.skill_eniyi, alt: r.skill_eniyi_alt, ust: r.skill_eniyi_ust, ml: true };
    });
    cubuklar($("g-skill"), satir, { bicim: (v) => yuzde(v, 1), enAz: Math.min(0, ...satir.map((x) => x.alt)) - 0.005 });
  };

  const hist = async () => {
    const { h } = sec();
    const i = bilgi(h), kap = $("g-hist"), sehirSimdi = sehir;
    const yil = await Promise.all(b.bolme.test.map((y) => Promise.all([veri(`tahmin/${sehirSimdi}_${y}_gozlem`), veri(`tahmin/${sehirSimdi}_${y}_h${h}`)])));
    if (sehirSimdi !== sehir || h !== sec().h) return; // kullanici secimi degistirdi
    const genis = 100, sinir = 600;
    const kova = Array.from({ length: (2 * sinir) / genis + 1 }, (_, k) => -sinir + k * genis);
    const say = (model) => {
      const c = kova.map(() => 0);
      let n = 0;
      yil.forEach(([g, t]) => t.model[model].forEach((p, k) => {
        const e = Math.max(-sinir, Math.min(sinir, p - g.y[k]));
        c[Math.round((e + sinir) / genis)]++;
        n++;
      }));
      return c.map((v) => (v / n) * 100);
    };
    const ref = i.en_iyi_referans, ml = i.en_iyi_ml;
    kap.removeAttribute("data-yukleniyor");
    xy(kap, { tur: "sutun", x: kova.map((v) => (Math.abs(v) === sinir ? (v < 0 ? "≤" : "≥") : "") + v), xAd: "tahmin − gerçek, g/h", yAd: "saatlerin yüzdesi", baslik: "Hata dağılımı", ondalik: 0,
      seriler: [{ ad: kisa(ref), y: say(ref), renk: "var(--s2)" }, { ad: kisa(ml), y: say(ml), renk: "var(--s5)" }] });
  };

  const kirilimCiz = () => {
    const { h } = sec(), i = bilgi(h);
    const sira = { mevsim: ["Kış", "İlkbahar", "Yaz", "Sonbahar"], gokyuzu: ["Açık", "Parçalı", "Kapalı"], yil: b.bolme.test.map(String), saat: null }[kirilim];
    const r = m.kirilim.filter((x) => x.lokasyon === sehir && x.ufuk === h && x.tur === kirilim);
    let x = sira ?? [...new Set(r.map((q) => q.deger))].sort((a, c) => a - c);
    const al = (deger, model) => r.find((q) => q.deger === deger && q.model === model);
    x = x.filter((d) => al(d, i.en_iyi_ml)?.n >= 30);
    xy($("g-kirilim"), { tur: "sutun", x, yAd: "MAE, g/h", xAd: kirilim === "saat" ? "yerel saat" : "", baslik: "Koşullara göre hata",
      seriler: [{ ad: kisa(i.en_iyi_referans), y: x.map((d) => al(d, i.en_iyi_referans).MAE), renk: "var(--s2)" }, { ad: kisa(i.en_iyi_ml), y: x.map((d) => al(d, i.en_iyi_ml).MAE), renk: "var(--s5)" }] });
    tablo($("t-kirilim"), ["Koşul", s("n"), s("Referans MAE"), s("ML MAE"), s("Referans R²"), s("ML R²")],
      x.map((d) => { const a = al(d, i.en_iyi_referans), c = al(d, i.en_iyi_ml); return [d, s(sayi(c.n)), s(sayi(a.MAE, 1)), s(sayi(c.MAE, 1)), s(sayi(a.R2, 2)), s(sayi(c.R2, 2))]; }));
  };

  const onem = () => {
    const h = sec().h <= 6 ? 1 : 24;
    const r = m.onem.filter((x) => x.lokasyon === sehir && x.ufuk === h).slice(0, 10);
    cubuklar($("g-onem"), r.map((x) => ({ ad: OZ_AD[x.oznitelik], deger: x.onem, ml: true })), { bicim: (v) => "+" + sayi(v, 1) + " g/h" });
    $("g-onem-not").textContent = `Önem yalnız 1 ve 24 saat için hesaplandı. Gösterilen: ${h} saat.`;
  };

  const cv = () => {
    const { h } = sec();
    const r = m.cv.filter((x) => x.lokasyon === sehir && x.ufuk === h && x.secildi).sort((a, c) => a.cv_MAE - c.cv_MAE);
    tablo($("t-cv"), ["Yöntem", "Seçilen ayar", s("Doğrulama MAE")], r.map((x) => [x.model, x.ayar ? Object.entries(JSON.parse(x.ayar)).map(([k, v]) => `${k}=${v}`).join(", ") : "ayar yok", s(sayi(x.cv_MAE, 1))]));
  };

  const hepsi = () => { merdiven(); skill(); hist().catch(hataGoster); kirilimCiz(); onem(); cv(); };
  secenek($("s-sehir"), Object.entries(SEHIR), sehir, (v) => { sehir = v; hepsi(); });
  secenek($("s-kirilim"), [["mevsim", "Mevsim"], ["gokyuzu", "Gökyüzü"], ["saat", "Saat"], ["yil", "Yıl"]], kirilim, (v) => { kirilim = v; kirilimCiz(); });
  $("s-ufuk").onchange = hepsi;
  $("s-olcut").onchange = $("s-kume").onchange = merdiven;
  hepsi();

  tablo($("t-a"), ["Şehir", "Model", s("MAE, g/h"), s("R²")], m.senaryo_a.map((x) => [SEHIR[x.lokasyon], x.model, s(sayi(x.MAE, 1)), s(sayi(x.R2, 3))]));
  tablo($("t-d"), ["Şehir", "Yöntem", s("MAE, g/h"), s("R²"), s("Bias")], m.duyarlilik.map((x) => [SEHIR[x.lokasyon], x.model, s(sayi(x.MAE, 1)), s(sayi(x.R2, 3)), s(sayi(x.bias, 1))]));
}

function sehirler(m, b) {
  const ay = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  $("g-aylik").removeAttribute("data-yukleniyor");
  xy($("g-aylik"), { tur: "sutun", x: ay, yAd: "kg H₂ / ay", baslik: "Aylık üretim",
    seriler: Object.entries(SEHIR).map(([k, ad], i) => ({ ad, y: m.aylik.filter((x) => x.lokasyon === k).map((x) => x.h2_kg), renk: i ? "var(--s4)" : "var(--s2)" })) });
  const ort = (k, alan) => { const r = m.yillik.filter((x) => x.lokasyon === k && b.bolme.test.includes(x.yil)); return r.reduce((a, x) => a + x[alan], 0) / r.length; };
  const S = [["Panel yüzeyine yıllık ışınım, kWh/m²", "isinim_kWh_m2", 0], ["PV üretimi, MWh", "pv_MWh", 1], ["Elektrolizöre giren enerji, MWh", "stack_MWh", 1], ["Tavanda kırpılan enerji, MWh", "kirpma_MWh", 1], ["Minimum yük altında kaybedilen, MWh", "min_yuk_alti_MWh", 1], ["Hidrojen, kg", "h2_kg", 0], ["Elektrolizör kapasite kullanımı", "kapasite_kullanimi", -1], ["Çalışma saati", "calisma_saati", 0]];
  tablo($("t-yillik"), ["Büyüklük", s("İstanbul"), s("Konya"), s("Konya farkı")], S.map(([ad, k, o]) => {
    const a = ort("istanbul", k), c = ort("konya", k);
    const bicim = (v) => (o < 0 ? yuzde(v, 1) : sayi(v, o));
    return [ad, s(bicim(a)), s(bicim(c)), s(yuzde(c / a - 1, 1))];
  }));
  const fark = (k) => ort("konya", k) / ort("istanbul", k) - 1;
  $("isinim-metin").textContent = `Konya'nın ışınımı ${yuzde(fark("isinim_kWh_m2"))} fazla, hidrojeni ise ${yuzde(fark("h2_kg"))} fazla. Aradaki farkın başlıca nedeni kırpma: 100 kWp panele karşı 50 kW elektrolizör, güneşli saatlerdeki fazlayı kullanamıyor.`;
  tablo($("t-transfer"), ["Eğitim → test", ...b.bolme.ufuklar.map((h) => s(h + " s, MAE"))],
    Object.keys(SEHIR).flatMap((a) => Object.keys(SEHIR).map((c) => [`${SEHIR[a]} → ${SEHIR[c]}`, ...b.bolme.ufuklar.map((h) => s(sayi(m.transfer.find((x) => x.kaynak === a && x.hedef === c && x.ufuk === h).MAE, 1)))])));
}

Promise.all([veri("metrik"), veri("bilgi"), veri("param")]).then(([m, b, p]) => {
  hat(b);
  fizikTablolari(p, b);
  sehirler(m, b);
  return sonuclar(m, b);
}).catch(hataGoster);
