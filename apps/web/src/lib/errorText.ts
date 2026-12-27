import {
  DomainError,
  ValidationError,
  type DomainErrorCode,
  type FieldError,
  type FieldErrorCode,
} from '@bakim-defteri/domain/errors';
import { formatQty } from './format';

const BY_CODE: Record<FieldErrorCode, string> = {
  required: 'Bu alan gerekli.',
  'too-long': 'Metin çok uzun.',
  'invalid-value': 'Geçersiz değer.',
  'invalid-date': 'Geçerli bir tarih girin.',
  'future-date': 'İleri bir tarih olamaz.',
  'too-old-date': 'Planlanan tarih bir yıldan daha eski olamaz.',
  'invalid-age': 'Yaş 0 ile 30 yıl, ay 0 ile 11 arasında olmalı.',
  'invalid-microchip': 'Mikroçip numarası 15 haneli olmalı.',
  negative: '0 veya daha büyük bir sayı girin.',
  'not-positive': 'Miktar 0’dan büyük olmalı.',
  'too-many-decimals': 'En fazla iki ondalık basamak kullanın.',
  'insufficient-stock': 'Stokta yeterli miktar yok.',
  'duplicate-name': 'Bu adla kayıtlı bir ürün zaten var.',
  'invalid-email': 'Geçerli bir e-posta adresi girin.',
  'unit-locked': 'Hareket kaydı olan bir ürünün birimi değiştirilemez.',
};

/** What to say when a required field is empty. */
const REQUIRED: Record<string, string> = {
  name: 'İsim gerekli.',
  title: 'Kısa bir başlık yazın (ör. Kuduz aşısı).',
  enteredBy: 'Kaydı giren kişinin adını yazın.',
  animalId: 'Kaydın ilişkilendirileceği hayvanı seçin.',
  itemId: 'Ürün seçin.',
};

const RECORD_ERRORS: Record<DomainErrorCode, string> = {
  'not-found': 'Kayıt bulunamadı.',
  'record-closed': 'Bu kayıt kapalı. Önce kaydı yeniden açın.',
  stale: 'Bu kayıt siz düzenlerken değiştirildi. Sayfayı yenileyip tekrar deneyin.',
  'no-invite': 'Bu e-posta adresi için geçerli bir davet yok. Yöneticinizden yeni davet isteyin.',
  'last-admin': 'Barınakta en az bir yönetici kalmalı.',
  'cannot-undo': 'Kayıt bu arada değiştiği için işlem geri alınamadı.',
};

function fieldText(field: string, { code, limit }: FieldError): string {
  if (code === 'required') return REQUIRED[field] ?? BY_CODE.required;
  if (code === 'too-long' && limit) return `En fazla ${limit} karakter olabilir.`;
  if (code === 'insufficient-stock' && limit !== undefined) {
    return `Stokta ${formatQty(limit)} var; bundan fazla çıkış yapılamaz.`;
  }
  return BY_CODE[code];
}

export interface ErrorText {
  message: string;
  fields: Record<string, string>;
}

/** Text for an error a rule reported, or null if it is some other kind of error. */
export function errorText(error: unknown): ErrorText | null {
  if (error instanceof ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(error.fields).map(([field, value]) => [field, fieldText(field, value)]),
    );
    return { message: 'Lütfen işaretli alanları kontrol edin.', fields };
  }
  if (error instanceof DomainError) return { message: RECORD_ERRORS[error.code], fields: {} };
  return null;
}
