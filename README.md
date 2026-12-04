# Güneşten hidrojen tahmini: proje sitesi

https://mmerterdogan.github.io/gunes-h2-ml/

Güneş enerjisiyle beslenen bir PEM elektrolizörün hidrojen üretimini birkaç saat önceden tahmin etme çalışmasının sitesi. Saf HTML, CSS ve ES modülleri; derleme adımı yok.

| Sayfa | İçerik |
|---|---|
| `index.html` | Problemin ve sistemin anlatımı |
| `fizik-lab.html` | Tarayıcıda çalışan denge hâli fizik modeli |
| `ml-lab.html` | Önceden hesaplanmış test tahminlerinin gezgini |
| `yontem.html` | Veri, denklemler, yöntem, sonuçlar, sınırlar |
| `kaynaklar.html` | Literatür, patentler, sözlük |

Sonuç sayıları `data/` klasöründeki JSON dosyalarından okunur. Hidrojen debisi ölçüm değil, fizik modeli çıktısıdır. Hava verisi: PVGIS-SARAH3, Avrupa Komisyonu Ortak Araştırma Merkezi.

Yerelde açmak için: `python -m http.server 8000`
