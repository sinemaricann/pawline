// Alan modeli. Bu dosya depolama yönteminden bağımsızdır: ileride gerçek bir
// veritabanına geçildiğinde tablolar büyük ölçüde bu tiplere karşılık gelir.

/** Tarihler yerel saatle 'YYYY-MM-DD' olarak tutulur. */
export type ISODate = string;
/** Zaman damgaları ISO 8601 (new Date().toISOString()). */
export type Timestamp = string;

export type Species = 'kopek' | 'kedi';
export type Sex = 'disi' | 'erkek' | 'bilinmiyor';
export type HealthStatus = 'saglikli' | 'gozlemde' | 'tedavide' | 'kronik';
export type AdoptionStatus = 'hazir-degil' | 'hazir' | 'degerlendirme' | 'sahiplendirildi';
export type YesNoUnknown = 'evet' | 'hayir' | 'bilinmiyor';
export type CloseReason = 'nakil' | 'vefat' | 'diger';

export type EarShape = 'dik' | 'yatik' | 'yari';
export type Marking = 'yok' | 'goz' | 'alin';

/** Fotoğraf yokken kullanılan özgün çizimin parametreleri. */
export interface AnimalArt {
  coat: string;
  accent: string;
  muzzle: string;
  bg: string;
  ears: EarShape;
  marking: Marking;
}

export interface ClosedInfo {
  reason: CloseReason;
  date: ISODate;
  note: string;
}

export interface Animal {
  id: string;
  /** İnsanların kullandığı kayıt numarası, ör. BD-2026-014 */
  code: string;
  name: string;
  species: Species;
  sex: Sex;
  /** Tahmini doğum ayı 'YYYY-MM'. Yaş buradan hesaplanır, böylece zamanla eskimez. */
  estimatedBirth: string;
  intakeDate: ISODate;
  location: string;
  microchip: string;
  sterilized: YesNoUnknown;
  healthStatus: HealthStatus;
  adoptionStatus: AdoptionStatus;
  notes: string;
  art: AnimalArt;
  /** Küçültülmüş JPEG (data URL). İsteğe bağlı. */
  photo?: string;
  closed?: ClosedInfo;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type CareType = 'muayene' | 'asi' | 'tedavi' | 'bakim' | 'kontrol';
export type CareStatus = 'planlandi' | 'tamamlandi';

export interface CareRecord {
  id: string;
  animalId: string;
  type: CareType;
  title: string;
  /** Planlı kayıtta planlanan tarih, tamamlanmış kayıtta işlem tarihi. */
  date: ISODate;
  status: CareStatus;
  completedAt?: ISODate;
  /** İşlemi tamamlandı olarak işaretleyen kişi (planlı kayıtlar için). */
  completedBy?: string;
  notes: string;
  enteredBy: string;
  createdAt: Timestamp;
}

export type StockCategory = 'mama' | 'ilac' | 'temizlik' | 'malzeme';
export type StockUnit = 'kg' | 'adet' | 'kutu' | 'paket' | 'litre';

export interface StockItem {
  id: string;
  name: string;
  category: StockCategory;
  unit: StockUnit;
  minLevel: number;
  createdAt: Timestamp;
}

export type MovementType = 'giris' | 'cikis';

export interface StockMovement {
  id: string;
  itemId: string;
  type: MovementType;
  quantity: number;
  date: ISODate;
  note: string;
  enteredBy: string;
  createdAt: Timestamp;
}

export type EventKind =
  | 'hayvan-kaydi'
  | 'hayvan-duzenleme'
  | 'saglik-durumu'
  | 'sahiplendirme-durumu'
  | 'bakim-eklendi'
  | 'bakim-planlandi'
  | 'bakim-tamamlandi'
  | 'kayit-kapandi'
  | 'kayit-acildi'
  | 'stok-urun'
  | 'stok-hareket';

/** İşlem günlüğü: her değişiklik buraya bir satır olarak düşer. */
export interface HistoryEvent {
  id: string;
  at: Timestamp;
  kind: EventKind;
  text: string;
  enteredBy: string;
  animalId?: string;
  itemId?: string;
}

export interface AppData {
  version: 1;
  seededOn: ISODate;
  animals: Animal[];
  care: CareRecord[];
  stockItems: StockItem[];
  movements: StockMovement[];
  events: HistoryEvent[];
}
