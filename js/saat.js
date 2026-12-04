// Veri dosyalari UTC saat sirasiyla durur; arayuz yerel saati (UTC+3) gosterir.
export const FARK = 3;
/** "2023-06-24" -> yil icindeki gun sirasi (0 tabanli). */
export function gunSirasi(metin) {
  const [y, a, g] = metin.split("-").map(Number);
  return { yil: y, gun: Math.round((Date.UTC(y, a - 1, g) - Date.UTC(y, 0, 1)) / 864e5) };
}
export const gunMetni = (yil, gun) => new Date(Date.UTC(yil, 0, 1) + gun * 864e5).toISOString().slice(0, 10);
export const utcSira = (gun, yerelSaat) => gun * 24 + yerelSaat - FARK;
export const ikiHane = (n) => String(n).padStart(2, "0");
/** UTC sirasindan okunur yerel tarih ve saat. */
export function an(yil, i) {
  const t = new Date(Date.UTC(yil, 0, 1) + (i + FARK) * 36e5);
  return `${t.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} ${ikiHane(t.getUTCHours())}.00`;
}
