// elektrolizor.py'deki kararli hal modelinin birebir karsiligi (DOM yok, Node ile de calisir).
// Esitlik tests/test_parite.py ile denetlenir. Parametreler data/param.json'dan gelir.

/**
 * Varsayilan sistemden yeni bir tasarim uretir.
 * Elektrolizor gucu degisince hucre alani ayni oranda olceklenir; boylece nominal
 * akim yogunlugu ve hucre gerilimi degismez (varsayim).
 */
export function tasarim(sabit, degisen = {}) {
  const s = { ...sabit, YAS_SAAT: 0, DEGRADASYON_ORANI: sabit.DEGRADASYON_ORANI ?? 0, ...degisen };
  s.A_HUCRE = sabit.A_HUCRE * (s.P_NOM / sabit.P_NOM);
  return s;
}

const modulSicakligi = (G, T, s) => T + ((s.NOCT - 20) / 800) * G;

function pvGucu(G, Tm, s) {
  if (G < s.G_ESIK) return 0;
  return Math.max(s.P_PEAK * (G / 1000) * (1 + s.GAMMA * (Tm - 25)) * s.ETA_SISTEM, 0);
}

const tersinirGerilim = (T, s) => s.V_REV_298 + s.DV_REV_DT * (T - 25);
const aktivasyonGerilimi = (j, T, s) => ((s.R_GAZ * (T + 273.15)) / (s.ALFA_Z * s.F_FARADAY)) * Math.asinh(j / (2 * s.J0));
const alanDirenci = (T, s) =>
  s.R_ALAN * (1 + s.R_SICAKLIK_KATSAYI * (T - s.T_STACK_NOMINAL)) * (1 + s.DEGRADASYON_ORANI * s.YAS_SAAT);
const hucreGerilimi = (I, T, R, s) => {
  const j = I / s.A_HUCRE;
  return tersinirGerilim(T, s) + aktivasyonGerilimi(j, T, s) + j * R;
};

function stackAkimi(P_kW, T, R, s) {
  if (P_kW <= 0) return 0;
  const P = P_kW * 1000;
  let alt = 0, ust = P / s.N_HUCRE; // V > 1 V oldugundan kesin ust sinir
  for (let k = 0; k < 60; k++) {
    const orta = 0.5 * (alt + ust);
    if (s.N_HUCRE * hucreGerilimi(orta, T, R, s) * orta > P) ust = orta;
    else alt = orta;
  }
  return 0.5 * (alt + ust);
}

/** Tek saatlik denge hali. G: panel duzlemi isinimi W/m2, T: hava sicakligi degC. */
export function hesapla(G, T, s) {
  const T_mod = modulSicakligi(G, T, s);
  const P_pv = pvGucu(G, T_mod, s);
  const P_dc = P_pv * s.ETA_DCDC;
  const sinirli = Math.min(P_dc, s.P_NOM);
  const bekliyor = sinirli < s.P_MIN_ORAN * s.P_NOM;
  const P_stack = bekliyor ? 0 : sinirli;
  const T_stack = T + (s.T_STACK_NOMINAL - T) * Math.min(Math.max(P_stack / s.P_NOM, 0), 1);
  const R = alanDirenci(T_stack, s);
  const I = stackAkimi(P_stack, T_stack, R, s);
  const j = I / s.A_HUCRE;
  const V = I > 0 ? hucreGerilimi(I, T_stack, R, s) : 0;
  const eta_F = j > 0 ? (s.ETA_F_MAX * j * j) / (s.F1_KATSAYI + j * j) : 0;
  const mdot = eta_F * ((s.N_HUCRE * I) / (s.Z_ELEKTRON * s.F_FARADAY)) * s.M_H2 * 3600; // g/h
  const h2kg = mdot / 1000;
  const alan = s.P_PEAK / s.PANEL_VERIMI; // m2, 1000 W/m2 standart kosul
  const lhvGuc = h2kg * s.LHV_H2; // kW
  return {
    T_mod, P_pv, P_dc, P_stack, T_stack, R, I, j, V, eta_F, mdot,
    dcdc_kayip: P_pv - P_dc,
    kirpilan: Math.max(P_dc - s.P_NOM, 0),
    min_alti: bekliyor ? sinirli : 0,
    o2: (h2kg * s.M_O2) / (2 * s.M_H2), // kg/h
    su: (h2kg * s.M_H2O) / s.M_H2, // kg/h, stokiyometrik
    kullanim: P_stack / s.P_NOM,
    ozgul: h2kg > 0 ? P_stack / h2kg : null, // kWh/kg
    verim_stack: P_stack > 0 ? lhvGuc / P_stack : null,
    verim_pv_h2: P_pv > 0 ? lhvGuc / P_pv : null,
    verim_gunes_h2: G > 0 && P_pv > 0 ? lhvGuc / ((G * alan) / 1000) : null,
    isi: s.N_HUCRE * I * (V - s.V_TN) / 1000 * (I > 0 ? 1 : 0), // kW, termonotr gerilime gore yaklasik
    alan,
  };
}
