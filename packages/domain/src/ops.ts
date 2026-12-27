// İş kuralları. Hepsi saf fonksiyon: mevcut veriyi ve girdiyi alır, yeni veriyi
// döndürür ya da ValidationError fırlatır. Depolamadan habersizdir; ileride bir
// API'ye taşınırken aynı kurallar sunucu tarafında da kullanılabilir.

import { addDays, isValidISODate, today } from './dates';
import { ADOPTION, CARE_TYPE, CLOSE_REASON, HEALTH, MOVEMENT, STOCK_UNIT } from './labels';
import type {
  AdoptionStatus,
  Animal,
  AnimalArt,
  AppData,
  CareRecord,
  CareStatus,
  CareType,
  CloseReason,
  EventKind,
  HealthStatus,
  ISODate,
  MovementType,
  Sex,
  Species,
  StockCategory,
  StockItem,
  StockUnit,
  YesNoUnknown,
} from './types';

export class ValidationError extends Error {
  readonly fields: Record<string, string>;
  constructor(fields: Record<string, string>, message = 'Lütfen işaretli alanları kontrol edin.') {
    super(message);
    this.fields = fields;
  }
}

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

function assertValid(errors: Record<string, string>) {
  if (Object.keys(errors).length > 0) throw new ValidationError(errors);
}

function event(
  kind: EventKind,
  text: string,
  enteredBy: string,
  ref: { animalId?: string; itemId?: string } = {},
) {
  return { id: uid(), at: now(), kind, text, enteredBy: clean(enteredBy), ...ref };
}

function requireBy(enteredBy: string, errors: Record<string, string>) {
  if (!clean(enteredBy)) errors.enteredBy = 'Kaydı giren kişinin adını yazın.';
}

// ───────────────────────── Hayvanlar ─────────────────────────

export interface AnimalInput {
  name: string;
  species: Species;
  sex: Sex;
  ageYears: number;
  ageMonths: number;
  estimatedBirth: string;
  intakeDate: ISODate;
  location: string;
  microchip: string;
  sterilized: YesNoUnknown;
  healthStatus: HealthStatus;
  adoptionStatus: AdoptionStatus;
  notes: string;
  art: AnimalArt;
  photo?: string;
}

function validateAnimal(input: AnimalInput, enteredBy: string) {
  const errors: Record<string, string> = {};
  const name = clean(input.name);
  if (!name) errors.name = 'İsim gerekli.';
  else if (name.length > 40) errors.name = 'İsim en fazla 40 karakter olabilir.';
  if (!isValidISODate(input.intakeDate)) errors.intakeDate = 'Geçerli bir tarih girin.';
  else if (input.intakeDate > today()) errors.intakeDate = 'Geliş tarihi ileri bir tarih olamaz.';
  if (!Number.isInteger(input.ageYears) || input.ageYears < 0 || input.ageYears > 30)
    errors.age = 'Yaş 0 ile 30 arasında olmalı.';
  else if (!Number.isInteger(input.ageMonths) || input.ageMonths < 0 || input.ageMonths > 11)
    errors.age = 'Ay 0 ile 11 arasında olmalı.';
  const chip = input.microchip.replace(/\s/g, '');
  if (chip && !/^\d{15}$/.test(chip)) errors.microchip = 'Mikroçip numarası 15 haneli olmalı.';
  if (input.notes.length > 2000) errors.notes = 'Notlar en fazla 2000 karakter olabilir.';
  requireBy(enteredBy, errors);
  assertValid(errors);
}

function nextCode(data: AppData, year: number): string {
  const prefix = `BD-${year}-`;
  const max = data.animals
    .filter((a) => a.code.startsWith(prefix))
    .reduce((m, a) => Math.max(m, Number(a.code.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export function createAnimal(
  data: AppData,
  input: AnimalInput,
  enteredBy: string,
): { data: AppData; id: string } {
  validateAnimal(input, enteredBy);
  const ts = now();
  const animal: Animal = {
    id: uid(),
    code: nextCode(data, Number(input.intakeDate.slice(0, 4))),
    name: clean(input.name),
    species: input.species,
    sex: input.sex,
    estimatedBirth: input.estimatedBirth,
    intakeDate: input.intakeDate,
    location: clean(input.location),
    microchip: input.microchip.replace(/\s/g, ''),
    sterilized: input.sterilized,
    healthStatus: input.healthStatus,
    adoptionStatus: input.adoptionStatus,
    notes: input.notes.trim(),
    art: input.art,
    photo: input.photo,
    createdAt: ts,
    updatedAt: ts,
  };
  const ev = event('hayvan-kaydi', `${animal.name} (${animal.code}) kaydedildi.`, enteredBy, {
    animalId: animal.id,
  });
  return {
    id: animal.id,
    data: { ...data, animals: [...data.animals, animal], events: [...data.events, ev] },
  };
}

const FIELD_LABELS: Partial<Record<keyof Animal, string>> = {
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

export function updateAnimal(
  data: AppData,
  id: string,
  input: AnimalInput,
  enteredBy: string,
): AppData {
  validateAnimal(input, enteredBy);
  const prev = data.animals.find((a) => a.id === id);
  if (!prev) throw new ValidationError({}, 'Kayıt bulunamadı.');
  const next: Animal = {
    ...prev,
    name: clean(input.name),
    species: input.species,
    sex: input.sex,
    estimatedBirth: input.estimatedBirth,
    intakeDate: input.intakeDate,
    location: clean(input.location),
    microchip: input.microchip.replace(/\s/g, ''),
    sterilized: input.sterilized,
    healthStatus: input.healthStatus,
    adoptionStatus: input.adoptionStatus,
    notes: input.notes.trim(),
    art: input.art,
    photo: input.photo,
    updatedAt: now(),
  };
  const events = [];
  const changed = (Object.keys(FIELD_LABELS) as (keyof Animal)[]).filter(
    (k) => JSON.stringify(prev[k]) !== JSON.stringify(next[k]),
  );
  if (changed.length > 0) {
    events.push(
      event(
        'hayvan-duzenleme',
        `Kayıt bilgileri güncellendi: ${changed.map((k) => FIELD_LABELS[k]).join(', ')}.`,
        enteredBy,
        {
          animalId: id,
        },
      ),
    );
  }
  if (prev.healthStatus !== next.healthStatus) {
    events.push(
      event(
        'saglik-durumu',
        `Sağlık durumu: ${HEALTH[prev.healthStatus]} → ${HEALTH[next.healthStatus]}.`,
        enteredBy,
        {
          animalId: id,
        },
      ),
    );
  }
  if (prev.adoptionStatus !== next.adoptionStatus) {
    events.push(
      event(
        'sahiplendirme-durumu',
        adoptionText(prev.adoptionStatus, next.adoptionStatus, ''),
        enteredBy,
        { animalId: id },
      ),
    );
  }
  if (events.length === 0) return data;
  return {
    ...data,
    animals: data.animals.map((a) => (a.id === id ? next : a)),
    events: [...data.events, ...events],
  };
}

function adoptionText(from: AdoptionStatus, to: AdoptionStatus, note: string) {
  const isReturn = from === 'sahiplendirildi' && to !== 'sahiplendirildi';
  const base = isReturn
    ? `Sahiplendirmeden iade: ${ADOPTION[from]} → ${ADOPTION[to]}.`
    : `Sahiplendirme durumu: ${ADOPTION[from]} → ${ADOPTION[to]}.`;
  return note ? `${base} Not: ${note}` : base;
}

export function setAdoptionStatus(
  data: AppData,
  id: string,
  status: AdoptionStatus,
  note: string,
  enteredBy: string,
): AppData {
  const errors: Record<string, string> = {};
  requireBy(enteredBy, errors);
  if (note.length > 500) errors.note = 'Not en fazla 500 karakter olabilir.';
  assertValid(errors);
  const prev = data.animals.find((a) => a.id === id);
  if (!prev) throw new ValidationError({}, 'Kayıt bulunamadı.');
  if (prev.closed)
    throw new ValidationError(
      {},
      'Kapalı bir kaydın durumu değiştirilemez. Önce kaydı yeniden açın.',
    );
  if (prev.adoptionStatus === status) return data;
  return {
    ...data,
    animals: data.animals.map((a) =>
      a.id === id ? { ...a, adoptionStatus: status, updatedAt: now() } : a,
    ),
    events: [
      ...data.events,
      event(
        'sahiplendirme-durumu',
        adoptionText(prev.adoptionStatus, status, clean(note)),
        enteredBy,
        { animalId: id },
      ),
    ],
  };
}

export function closeAnimal(
  data: AppData,
  id: string,
  reason: CloseReason,
  date: ISODate,
  note: string,
  enteredBy: string,
): AppData {
  const errors: Record<string, string> = {};
  if (!isValidISODate(date)) errors.date = 'Geçerli bir tarih girin.';
  else if (date > today()) errors.date = 'İleri bir tarih olamaz.';
  requireBy(enteredBy, errors);
  assertValid(errors);
  const prev = data.animals.find((a) => a.id === id);
  if (!prev) throw new ValidationError({}, 'Kayıt bulunamadı.');
  const text = `Kayıt kapatıldı (${CLOSE_REASON[reason]}).${clean(note) ? ` Not: ${clean(note)}` : ''}`;
  return {
    ...data,
    animals: data.animals.map((a) =>
      a.id === id ? { ...a, closed: { reason, date, note: clean(note) }, updatedAt: now() } : a,
    ),
    events: [...data.events, event('kayit-kapandi', text, enteredBy, { animalId: id })],
  };
}

export function reopenAnimal(data: AppData, id: string, enteredBy: string): AppData {
  const errors: Record<string, string> = {};
  requireBy(enteredBy, errors);
  assertValid(errors);
  return {
    ...data,
    animals: data.animals.map((a) =>
      a.id === id ? { ...a, closed: undefined, updatedAt: now() } : a,
    ),
    events: [
      ...data.events,
      event('kayit-acildi', 'Kayıt yeniden açıldı.', enteredBy, { animalId: id }),
    ],
  };
}

// ───────────────────────── Sağlık ve bakım ─────────────────────────

export interface CareInput {
  animalId: string;
  type: CareType;
  title: string;
  date: ISODate;
  status: CareStatus;
  notes: string;
}

export function addCare(data: AppData, input: CareInput, enteredBy: string): AppData {
  const errors: Record<string, string> = {};
  const animal = data.animals.find((a) => a.id === input.animalId);
  if (!animal) errors.animalId = 'Kaydın ilişkilendirileceği hayvanı seçin.';
  const title = clean(input.title);
  if (!title) errors.title = 'Kısa bir başlık yazın (ör. Kuduz aşısı).';
  else if (title.length > 80) errors.title = 'Başlık en fazla 80 karakter olabilir.';
  if (!isValidISODate(input.date)) errors.date = 'Geçerli bir tarih girin.';
  else if (input.status === 'tamamlandi' && input.date > today())
    errors.date = 'Tamamlanmış bir işlemin tarihi ileri bir tarih olamaz.';
  else if (input.status === 'planlandi' && input.date < addDays(today(), -365))
    errors.date = 'Planlanan tarih bir yıldan daha eski olamaz.';
  if (input.notes.length > 2000) errors.notes = 'Notlar en fazla 2000 karakter olabilir.';
  requireBy(enteredBy, errors);
  assertValid(errors);
  if (animal?.closed) throw new ValidationError({}, 'Kapalı bir kayda bakım kaydı eklenemez.');

  const rec: CareRecord = {
    id: uid(),
    animalId: input.animalId,
    type: input.type,
    title,
    date: input.date,
    status: input.status,
    completedAt: input.status === 'tamamlandi' ? input.date : undefined,
    notes: input.notes.trim(),
    enteredBy: clean(enteredBy),
    createdAt: now(),
  };
  const ev =
    rec.status === 'planlandi'
      ? event('bakim-planlandi', `${CARE_TYPE[rec.type]} planlandı: ${rec.title}.`, enteredBy, {
          animalId: rec.animalId,
        })
      : event('bakim-eklendi', `${CARE_TYPE[rec.type]} kaydedildi: ${rec.title}.`, enteredBy, {
          animalId: rec.animalId,
        });
  return { ...data, care: [...data.care, rec], events: [...data.events, ev] };
}

export function completeCare(data: AppData, careId: string, enteredBy: string, note = ''): AppData {
  const errors: Record<string, string> = {};
  requireBy(enteredBy, errors);
  assertValid(errors);
  const rec = data.care.find((c) => c.id === careId);
  if (!rec) throw new ValidationError({}, 'Bakım kaydı bulunamadı.');
  if (rec.status === 'tamamlandi') return data;
  const t = today();
  const extra = clean(note);
  return {
    ...data,
    care: data.care.map((c) =>
      c.id === careId
        ? {
            ...c,
            status: 'tamamlandi',
            completedAt: t,
            completedBy: clean(enteredBy),
            notes: extra ? (c.notes ? `${c.notes}\n${extra}` : extra) : c.notes,
          }
        : c,
    ),
    events: [
      ...data.events,
      event('bakim-tamamlandi', `${CARE_TYPE[rec.type]} tamamlandı: ${rec.title}.`, enteredBy, {
        animalId: rec.animalId,
      }),
    ],
  };
}

// ───────────────────────── Stok ─────────────────────────

export interface StockItemInput {
  name: string;
  category: StockCategory;
  unit: StockUnit;
  minLevel: number;
}

function validateItem(data: AppData, input: StockItemInput, exceptId?: string) {
  const errors: Record<string, string> = {};
  const name = clean(input.name);
  if (!name) errors.name = 'Ürün adı gerekli.';
  else if (name.length > 60) errors.name = 'Ürün adı en fazla 60 karakter olabilir.';
  else if (
    data.stockItems.some(
      (i) => i.id !== exceptId && i.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'),
    )
  )
    errors.name = 'Bu adla kayıtlı bir ürün zaten var.';
  if (!Number.isFinite(input.minLevel) || input.minLevel < 0)
    errors.minLevel = 'Minimum seviye 0 veya daha büyük olmalı.';
  return errors;
}

export function addStockItem(
  data: AppData,
  input: StockItemInput,
  initialQty: number,
  enteredBy: string,
): { data: AppData; id: string } {
  const errors = validateItem(data, input);
  if (!Number.isFinite(initialQty) || initialQty < 0)
    errors.initialQty = 'Başlangıç miktarı 0 veya daha büyük olmalı.';
  requireBy(enteredBy, errors);
  assertValid(errors);
  const item: StockItem = {
    id: uid(),
    name: clean(input.name),
    category: input.category,
    unit: input.unit,
    minLevel: round(input.minLevel),
    createdAt: now(),
  };
  let next: AppData = {
    ...data,
    stockItems: [...data.stockItems, item],
    events: [
      ...data.events,
      event('stok-urun', `Stok ürünü eklendi: ${item.name}.`, enteredBy, { itemId: item.id }),
    ],
  };
  if (initialQty > 0)
    next = addMovement(next, item.id, 'giris', initialQty, today(), 'Başlangıç stoku', enteredBy);
  return { data: next, id: item.id };
}

export function updateStockItem(
  data: AppData,
  id: string,
  input: StockItemInput,
  enteredBy: string,
): AppData {
  const errors = validateItem(data, input, id);
  requireBy(enteredBy, errors);
  assertValid(errors);
  const prev = data.stockItems.find((i) => i.id === id);
  if (!prev) throw new ValidationError({}, 'Ürün bulunamadı.');
  if (prev.unit !== input.unit && data.movements.some((m) => m.itemId === id))
    throw new ValidationError({ unit: 'Hareket kaydı olan bir ürünün birimi değiştirilemez.' });
  return {
    ...data,
    stockItems: data.stockItems.map((i) =>
      i.id === id
        ? {
            ...i,
            name: clean(input.name),
            category: input.category,
            unit: input.unit,
            minLevel: round(input.minLevel),
          }
        : i,
    ),
    events: [
      ...data.events,
      event('stok-urun', `Stok ürünü güncellendi: ${clean(input.name)}.`, enteredBy, {
        itemId: id,
      }),
    ],
  };
}

const round = (n: number) => Math.round(n * 100) / 100;

export function stockQuantity(data: AppData, itemId: string): number {
  return round(
    data.movements
      .filter((m) => m.itemId === itemId)
      .reduce((sum, m) => sum + (m.type === 'giris' ? m.quantity : -m.quantity), 0),
  );
}

export function addMovement(
  data: AppData,
  itemId: string,
  type: MovementType,
  quantity: number,
  date: ISODate,
  note: string,
  enteredBy: string,
): AppData {
  const errors: Record<string, string> = {};
  const item = data.stockItems.find((i) => i.id === itemId);
  if (!item) errors.itemId = 'Ürün seçin.';
  if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = 'Miktar 0’dan büyük olmalı.';
  else if (round(quantity) !== quantity) errors.quantity = 'En fazla iki ondalık basamak kullanın.';
  if (!isValidISODate(date)) errors.date = 'Geçerli bir tarih girin.';
  else if (date > today()) errors.date = 'Hareket tarihi ileri bir tarih olamaz.';
  requireBy(enteredBy, errors);
  if (item && type === 'cikis' && !errors.quantity) {
    const current = stockQuantity(data, itemId);
    if (quantity > current)
      errors.quantity = `Stokta ${formatQty(current)} ${STOCK_UNIT[item.unit]} var; bundan fazla çıkış yapılamaz.`;
  }
  assertValid(errors);
  const mv = {
    id: uid(),
    itemId,
    type,
    quantity,
    date,
    note: clean(note),
    enteredBy: clean(enteredBy),
    createdAt: now(),
  };
  return {
    ...data,
    movements: [...data.movements, mv],
    events: [
      ...data.events,
      event(
        'stok-hareket',
        `${MOVEMENT[type]}: ${formatQty(quantity)} ${STOCK_UNIT[item!.unit]} ${item!.name}.`,
        enteredBy,
        { itemId },
      ),
    ],
  };
}

export function formatQty(n: number): string {
  return n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
}

// ───────────────────────── Seçiciler ─────────────────────────

export const isInShelter = (a: Animal) => !a.closed && a.adoptionStatus !== 'sahiplendirildi';

export function activeAnimalIds(data: AppData): Set<string> {
  return new Set(data.animals.filter((a) => !a.closed).map((a) => a.id));
}

/** Bugün yapılması gereken ya da gecikmiş planlı işlemler. Kapalı kayıtlar hariç. */
export function pendingCare(data: AppData, ref: ISODate = today()): CareRecord[] {
  const active = activeAnimalIds(data);
  return data.care
    .filter((c) => c.status === 'planlandi' && c.date <= ref && active.has(c.animalId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function upcomingCare(data: AppData, days: number, ref: ISODate = today()): CareRecord[] {
  const active = activeAnimalIds(data);
  const until = addDays(ref, days);
  return data.care
    .filter(
      (c) => c.status === 'planlandi' && c.date > ref && c.date <= until && active.has(c.animalId),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function criticalItems(data: AppData): { item: StockItem; qty: number }[] {
  return data.stockItems
    .map((item) => ({ item, qty: stockQuantity(data, item.id) }))
    .filter(({ item, qty }) => qty <= item.minLevel)
    .sort((a, b) => a.qty / (a.item.minLevel || 1) - b.qty / (b.item.minLevel || 1));
}

export function recentEvents(data: AppData, n: number) {
  return [...data.events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, n);
}
