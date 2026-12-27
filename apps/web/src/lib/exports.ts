import { eventText } from './eventText';
import type { AppData } from '../data/appData';
import { SHELTER_TIME_ZONE, today } from './clock';
import {
  ADOPTION,
  CARE_STATUS,
  CARE_TYPE,
  CLOSE_REASON,
  HEALTH,
  MOVEMENT,
  SEX,
  SPECIES,
  STOCK_CATEGORY,
  STOCK_UNIT,
  YESNO,
} from './labels';
import type { Animal, CareRecord, StockMovement } from '@bakim-defteri/domain/types';
import { downloadCsv } from './csv';

const stamp = () => today();

export function exportAnimals(data: AppData, list: Animal[] = data.animals) {
  downloadCsv(
    `hayvanlar-${stamp()}.csv`,
    [
      'Kayıt no',
      'İsim',
      'Tür',
      'Cinsiyet',
      'Tahmini doğum (yıl-ay)',
      'Geliş tarihi',
      'Bulunduğu alan',
      'Mikroçip',
      'Kısırlaştırma',
      'Sağlık durumu',
      'Sahiplendirme durumu',
      'Kayıt durumu',
      'Kapanış tarihi',
      'Bakım notları',
    ],
    list.map((a) => [
      a.code,
      a.name,
      SPECIES[a.species],
      SEX[a.sex],
      a.estimatedBirth,
      a.intakeDate,
      a.location,
      a.microchip,
      YESNO[a.sterilized],
      HEALTH[a.healthStatus],
      ADOPTION[a.adoptionStatus],
      a.closed ? `Kapalı (${CLOSE_REASON[a.closed.reason]})` : 'Açık',
      a.closed?.date ?? '',
      a.notes,
    ]),
  );
}

export function exportCare(data: AppData, list: CareRecord[] = data.care) {
  const byId = new Map(data.animals.map((a) => [a.id, a]));
  downloadCsv(
    `bakim-kayitlari-${stamp()}.csv`,
    [
      'Kayıt no',
      'Hayvan',
      'Tür',
      'Başlık',
      'Tarih',
      'Durum',
      'Tamamlanma tarihi',
      'Notlar',
      'Kaydı giren',
      'Tamamlayan',
    ],
    [...list]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((c) => [
        byId.get(c.animalId)?.code ?? '',
        byId.get(c.animalId)?.name ?? '',
        CARE_TYPE[c.type],
        c.title,
        c.date,
        CARE_STATUS[c.status],
        c.completedAt ?? '',
        c.notes,
        c.createdBy.name,
        c.completedBy?.name ?? '',
      ]),
  );
}

export function exportStock(data: AppData) {
  downloadCsv(
    `stok-durumu-${stamp()}.csv`,
    ['Ürün', 'Kategori', 'Mevcut miktar', 'Birim', 'Minimum seviye', 'Kritik'],
    data.stockItems.map((i) => {
      const q = i.quantity;
      return [
        i.name,
        STOCK_CATEGORY[i.category],
        q,
        STOCK_UNIT[i.unit],
        i.minLevel,
        q <= i.minLevel ? 'Evet' : 'Hayır',
      ];
    }),
  );
}

export function exportMovements(data: AppData, list: StockMovement[] = data.movements) {
  const byId = new Map(data.stockItems.map((i) => [i.id, i]));
  downloadCsv(
    `stok-hareketleri-${stamp()}.csv`,
    ['Tarih', 'Ürün', 'Hareket', 'Miktar', 'Birim', 'Açıklama', 'Kaydı giren'],
    [...list]
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
      .map((m) => {
        const item = byId.get(m.itemId);
        return [
          m.date,
          item?.name ?? '',
          MOVEMENT[m.type],
          m.quantity,
          item ? STOCK_UNIT[item.unit] : '',
          m.note,
          m.createdBy.name,
        ];
      }),
  );
}

export function exportEvents(data: AppData) {
  const animals = new Map(data.animals.map((a) => [a.id, a]));
  const items = new Map(data.stockItems.map((i) => [i.id, i]));
  downloadCsv(
    `islem-gunlugu-${stamp()}.csv`,
    ['Zaman', 'İlgili kayıt', 'İşlem', 'Kaydı giren'],
    [...data.events]
      .sort((a, b) => a.at.localeCompare(b.at))
      .map((e) => [
        new Date(e.at).toLocaleString('tr-TR', { timeZone: SHELTER_TIME_ZONE }),
        'animalId' in e
          ? `${animals.get(e.animalId)?.code ?? ''} ${animals.get(e.animalId)?.name ?? ''}`.trim()
          : 'itemId' in e
            ? (items.get(e.itemId)?.name ?? '')
            : '',
        eventText(e),
        e.by.name,
      ]),
  );
}
