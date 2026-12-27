import type {
  AdoptionStatus,
  AnimalField,
  CareStatus,
  CareType,
  CloseReason,
  EarShape,
  HealthStatus,
  Marking,
  MovementType,
  Role,
  Sex,
  Species,
  StockCategory,
  StockUnit,
  YesNoUnknown,
} from '@bakim-defteri/domain/types';

export const SPECIES: Record<Species, string> = { dog: 'Köpek', cat: 'Kedi' };
export const SEX: Record<Sex, string> = { female: 'Dişi', male: 'Erkek', unknown: 'Bilinmiyor' };
export const HEALTH: Record<HealthStatus, string> = {
  healthy: 'Sağlıklı',
  observation: 'Gözlemde',
  treatment: 'Tedavide',
  chronic: 'Kronik takip',
};
export const ADOPTION: Record<AdoptionStatus, string> = {
  'not-ready': 'Henüz hazır değil',
  ready: 'Sahiplendirmeye hazır',
  'in-review': 'Değerlendirme sürecinde',
  adopted: 'Sahiplendirildi',
};
export const YESNO: Record<YesNoUnknown, string> = {
  yes: 'Evet',
  no: 'Hayır',
  unknown: 'Bilinmiyor',
};
export const CLOSE_REASON: Record<CloseReason, string> = {
  transfer: 'Başka kuruma nakil',
  deceased: 'Vefat',
  other: 'Diğer',
};
export const EARS: Record<EarShape, string> = {
  upright: 'Dik',
  floppy: 'Yatık',
  semi: 'Yarı yatık',
};
export const MARKINGS: Record<Marking, string> = {
  none: 'Yok',
  eye: 'Göz çevresinde leke',
  forehead: 'Alında beyaz şerit',
};
export const CARE_TYPE: Record<CareType, string> = {
  exam: 'Muayene',
  vaccine: 'Aşı',
  treatment: 'Tedavi notu',
  care: 'Bakım işlemi',
  checkup: 'Kontrol',
};
export const CARE_STATUS: Record<CareStatus, string> = {
  planned: 'Planlandı',
  completed: 'Tamamlandı',
};
export const STOCK_CATEGORY: Record<StockCategory, string> = {
  food: 'Mama',
  medicine: 'İlaç ve sarf',
  cleaning: 'Temizlik',
  supplies: 'Malzeme',
};
export const STOCK_UNIT: Record<StockUnit, string> = {
  kg: 'kg',
  piece: 'adet',
  box: 'kutu',
  pack: 'paket',
  liter: 'litre',
};
export const MOVEMENT: Record<MovementType, string> = { in: 'Giriş', out: 'Çıkış' };

export const ROLE: Record<Role, string> = { admin: 'yönetici', member: 'üye' };

/** Used inside a sentence in the activity log. */
export const ANIMAL_FIELD: Record<AnimalField, string> = {
  name: 'isim',
  species: 'tür',
  sex: 'cinsiyet',
  estimatedBirth: 'tahmini yaş',
  intakeDate: 'geliş tarihi',
  location: 'bulunduğu alan',
  microchip: 'mikroçip',
  sterilized: 'kısırlaştırma',
  notes: 'bakım notları',
  art: 'görsel',
  photo: 'fotoğraf',
};

export function options<K extends string>(map: Record<K, string>): { value: K; label: string }[] {
  return (Object.keys(map) as K[]).map((value) => ({ value, label: map[value] }));
}
