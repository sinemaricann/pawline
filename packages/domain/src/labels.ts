import type {
  AdoptionStatus,
  CareStatus,
  CareType,
  CloseReason,
  HealthStatus,
  MovementType,
  Sex,
  Species,
  StockCategory,
  StockUnit,
  YesNoUnknown,
} from './types';

export const SPECIES: Record<Species, string> = { kopek: 'Köpek', kedi: 'Kedi' };
export const SEX: Record<Sex, string> = { disi: 'Dişi', erkek: 'Erkek', bilinmiyor: 'Bilinmiyor' };
export const HEALTH: Record<HealthStatus, string> = {
  saglikli: 'Sağlıklı',
  gozlemde: 'Gözlemde',
  tedavide: 'Tedavide',
  kronik: 'Kronik takip',
};
export const ADOPTION: Record<AdoptionStatus, string> = {
  'hazir-degil': 'Henüz hazır değil',
  hazir: 'Sahiplendirmeye hazır',
  degerlendirme: 'Değerlendirme sürecinde',
  sahiplendirildi: 'Sahiplendirildi',
};
export const ADOPTION_ORDER: AdoptionStatus[] = [
  'hazir-degil',
  'hazir',
  'degerlendirme',
  'sahiplendirildi',
];

export const YESNO: Record<YesNoUnknown, string> = {
  evet: 'Evet',
  hayir: 'Hayır',
  bilinmiyor: 'Bilinmiyor',
};
export const CLOSE_REASON: Record<CloseReason, string> = {
  nakil: 'Başka kuruma nakil',
  vefat: 'Vefat',
  diger: 'Diğer',
};
export const CARE_TYPE: Record<CareType, string> = {
  muayene: 'Muayene',
  asi: 'Aşı',
  tedavi: 'Tedavi notu',
  bakim: 'Bakım işlemi',
  kontrol: 'Kontrol',
};
export const CARE_STATUS: Record<CareStatus, string> = {
  planlandi: 'Planlandı',
  tamamlandi: 'Tamamlandı',
};
export const STOCK_CATEGORY: Record<StockCategory, string> = {
  mama: 'Mama',
  ilac: 'İlaç ve sarf',
  temizlik: 'Temizlik',
  malzeme: 'Malzeme',
};
export const STOCK_UNIT: Record<StockUnit, string> = {
  kg: 'kg',
  adet: 'adet',
  kutu: 'kutu',
  paket: 'paket',
  litre: 'litre',
};
export const MOVEMENT: Record<MovementType, string> = { giris: 'Giriş', cikis: 'Çıkış' };

export function options<K extends string>(map: Record<K, string>): { value: K; label: string }[] {
  return (Object.keys(map) as K[]).map((value) => ({ value, label: map[value] }));
}
