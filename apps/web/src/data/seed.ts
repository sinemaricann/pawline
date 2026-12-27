// Tamamen kurgusal örnek veriler. Tüm tarihler oluşturulduğu güne göre hesaplanır,
// böylece demo hangi gün açılırsa açılsın "Bugün" ekranı anlamlı görünür.

import { addDays, birthFromAge, parseISODate, today } from '@bakim-defteri/domain/dates';
import { ADOPTION, CARE_TYPE, MOVEMENT, STOCK_UNIT } from '@bakim-defteri/domain/labels';
import { formatQty } from '@bakim-defteri/domain/ops';
import type {
  AdoptionStatus,
  Animal,
  AnimalArt,
  AppData,
  CareRecord,
  CareType,
  HistoryEvent,
  StockItem,
  StockMovement,
} from '@bakim-defteri/domain/types';

export const COATS = {
  kum: { coat: '#D6B588', accent: '#A47C48', muzzle: '#F2E6CF', label: 'Kum' },
  karamel: { coat: '#B9783F', accent: '#7A4A25', muzzle: '#EBD3AF', label: 'Karamel' },
  komur: { coat: '#3D3834', accent: '#24201D', muzzle: '#8E847A', label: 'Kömür' },
  krem: { coat: '#EEE3CF', accent: '#C9AF8A', muzzle: '#FBF7EE', label: 'Krem' },
  gri: { coat: '#8F8B85', accent: '#5D5954', muzzle: '#DAD5CD', label: 'Gri' },
  kizil: { coat: '#A65B34', accent: '#6C3720', muzzle: '#E4C29F', label: 'Kızıl' },
} as const;
export type CoatKey = keyof typeof COATS;

export const BACKGROUNDS = ['#DCE9F5', '#E7DFF2', '#F9E7B5', '#EAC5C5'] as const;

export function makeArt(
  coat: CoatKey,
  ears: AnimalArt['ears'],
  marking: AnimalArt['marking'],
  bg: number,
): AnimalArt {
  const c = COATS[coat];
  return {
    coat: c.coat,
    accent: c.accent,
    muzzle: c.muzzle,
    bg: BACKGROUNDS[bg % BACKGROUNDS.length],
    ears,
    marking,
  };
}

export function coatKeyOf(art: AnimalArt): CoatKey {
  return (Object.keys(COATS) as CoatKey[]).find((k) => COATS[k].coat === art.coat) ?? 'kum';
}

const uid = () => crypto.randomUUID();

function stamp(date: string, hour: number, minute = 0): string {
  const d = parseISODate(date);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

interface SeedAnimal {
  key: string;
  name: string;
  species: Animal['species'];
  sex: Animal['sex'];
  age: [number, number];
  intake: number;
  location: string;
  chip: boolean;
  sterilized: Animal['sterilized'];
  health: Animal['healthStatus'];
  adoption: AdoptionStatus;
  notes: string;
  art: AnimalArt;
  by: string;
}

const ANIMALS: SeedAnimal[] = [
  {
    key: 'findik',
    name: 'Fındık',
    species: 'kopek',
    sex: 'disi',
    age: [3, 2],
    intake: -420,
    location: 'A bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'hazir',
    notes:
      'İnsanlara çok alışkın, tasmayla yürümeyi biliyor. Diğer dişi köpeklerle aynı alanda sorun çıkarmıyor.',
    art: makeArt('karamel', 'yatik', 'yok', 0),
    by: 'Elif',
  },
  {
    key: 'zeytin',
    name: 'Zeytin',
    species: 'kopek',
    sex: 'erkek',
    age: [5, 0],
    intake: -95,
    location: 'B bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'gozlemde',
    adoption: 'hazir-degil',
    notes:
      'Sırtında tüy dökülmesi var; veteriner kontrolüne kadar ayrı yatakta kalıyor. Yemekte çekingen, ayrı kapta besleniyor.',
    art: makeArt('komur', 'dik', 'yok', 1),
    by: 'Mert',
  },
  {
    key: 'pamuk',
    name: 'Pamuk',
    species: 'kopek',
    sex: 'disi',
    age: [0, 8],
    intake: -60,
    location: 'Yavru alanı',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'degerlendirme',
    notes: 'Oyuncu ve meraklı. Çocuklarla tanışma ziyaretinde sakin kaldı.',
    art: makeArt('krem', 'yari', 'yok', 2),
    by: 'Selin',
  },
  {
    key: 'duman',
    name: 'Duman',
    species: 'kopek',
    sex: 'erkek',
    age: [6, 6],
    intake: -800,
    location: 'C bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'kronik',
    adoption: 'hazir-degil',
    notes:
      'Arka bacaklarında eklem sorunu nedeniyle düzenli takipte. Yumuşak zeminde yatıyor, merdivenli alana alınmıyor.',
    art: makeArt('gri', 'dik', 'yok', 3),
    by: 'Elif',
  },
  {
    key: 'tarcin',
    name: 'Tarçın',
    species: 'kopek',
    sex: 'disi',
    age: [2, 0],
    intake: -21,
    location: 'Revir',
    chip: false,
    sterilized: 'hayir',
    health: 'tedavide',
    adoption: 'hazir-degil',
    notes:
      'Sol ön bacağında yara ile geldi. Veterinerin belirlediği pansuman programı uygulanıyor. Yara bölgesine dokunulunca huzursuzlanıyor.',
    art: makeArt('kizil', 'yatik', 'yok', 1),
    by: 'Deniz',
  },
  {
    key: 'badem',
    name: 'Badem',
    species: 'kopek',
    sex: 'erkek',
    age: [4, 3],
    intake: -300,
    location: 'A bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'hazir',
    notes: 'Enerjik, uzun yürüyüşleri seviyor. Kedilerle aynı ortamda denenmedi.',
    art: makeArt('kum', 'dik', 'yok', 2),
    by: 'Mert',
  },
  {
    key: 'leblebi',
    name: 'Leblebi',
    species: 'kopek',
    sex: 'disi',
    age: [1, 4],
    intake: -200,
    location: '—',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'sahiplendirildi',
    notes: 'Sahiplendirildi. Sahiplendirme sonrası ilk ay telefonla iki kez haber alındı.',
    art: makeArt('kum', 'yari', 'alin', 0),
    by: 'Selin',
  },
  {
    key: 'karamel',
    name: 'Karamel',
    species: 'kopek',
    sex: 'erkek',
    age: [7, 0],
    intake: -1100,
    location: 'C bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'hazir',
    notes: 'Barınağın en eski sakinlerinden. Sakin, yaşlı köpeklerle iyi anlaşıyor.',
    art: makeArt('karamel', 'dik', 'alin', 3),
    by: 'Elif',
  },
  {
    key: 'misir',
    name: 'Mısır',
    species: 'kopek',
    sex: 'erkek',
    age: [0, 5],
    intake: -12,
    location: 'Yavru alanı',
    chip: false,
    sterilized: 'hayir',
    health: 'gozlemde',
    adoption: 'hazir-degil',
    notes:
      'Kardeşleriyle birlikte bulundu. Aşı takvimi tamamlanana kadar diğer yavrulardan ayrı tutuluyor.',
    art: makeArt('krem', 'yatik', 'goz', 0),
    by: 'Deniz',
  },
  {
    key: 'poyraz',
    name: 'Poyraz',
    species: 'kopek',
    sex: 'erkek',
    age: [3, 0],
    intake: -150,
    location: 'B bölümü',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'degerlendirme',
    notes:
      'İlk günlerde çekingendi, artık gönüllülere kendisi yaklaşıyor. Araba yolculuğunda huzursuzlanıyor.',
    art: makeArt('gri', 'dik', 'alin', 2),
    by: 'Mert',
  },
  {
    key: 'boncuk',
    name: 'Boncuk',
    species: 'kedi',
    sex: 'disi',
    age: [2, 0],
    intake: -90,
    location: 'Kedi odası',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'hazir',
    notes: 'Kucağa gelmeyi seviyor. Diğer kedilerle aynı odada sorunsuz.',
    art: makeArt('kum', 'dik', 'yok', 1),
    by: 'Selin',
  },
  {
    key: 'sis',
    name: 'Sis',
    species: 'kedi',
    sex: 'erkek',
    age: [9, 0],
    intake: -500,
    location: 'Kedi odası',
    chip: true,
    sterilized: 'evet',
    health: 'saglikli',
    adoption: 'hazir-degil',
    notes:
      'Yaşlı ve sakin. Kalabalıkta saklanıyor; ziyaret saatlerinde ayrı odaya alınması iyi geliyor.',
    art: makeArt('gri', 'dik', 'yok', 3),
    by: 'Elif',
  },
];

type SeedCare = [
  key: string,
  type: CareType,
  title: string,
  offset: number,
  done: boolean,
  notes: string,
  by: string,
];

const CARE: SeedCare[] = [
  ['findik', 'asi', 'Kuduz aşısı', -356, true, 'Veteriner hekim tarafından uygulandı.', 'Elif'],
  ['findik', 'asi', 'Kuduz aşısı (yıllık)', 9, false, '', 'Elif'],
  ['findik', 'bakim', 'Banyo ve tüy bakımı', -14, true, '', 'Selin'],
  [
    'zeytin',
    'muayene',
    'Deri muayenesi',
    -16,
    true,
    'Veteriner hekim kontrolü yaptı; tedavi planı hekim notunda.',
    'Mert',
  ],
  ['zeytin', 'kontrol', 'Deri kontrolü', -2, false, 'Veteriner hekimin istediği kontrol.', 'Mert'],
  [
    'pamuk',
    'tedavi',
    'Kısırlaştırma operasyonu',
    -30,
    true,
    'Operasyon klinikte yapıldı, dikişler alındı.',
    'Selin',
  ],
  ['pamuk', 'bakim', 'Tırnak kesimi', 0, false, '', 'Selin'],
  [
    'duman',
    'muayene',
    'Eklem muayenesi',
    -30,
    true,
    'Hekim notu dosyada. Yürüyüş süresi kısa tutuluyor.',
    'Elif',
  ],
  ['duman', 'kontrol', 'Eklem kontrolü', 12, false, '', 'Elif'],
  [
    'tarcin',
    'muayene',
    'Geliş muayenesi',
    -21,
    true,
    'Sol ön bacakta yara. Hekim pansuman programı belirledi.',
    'Deniz',
  ],
  ['tarcin', 'tedavi', 'Pansuman', -7, true, 'Program dahilinde yapıldı.', 'Deniz'],
  ['tarcin', 'bakim', 'Pansuman değişimi', 0, false, 'Program dahilinde.', 'Deniz'],
  ['tarcin', 'kontrol', 'Yara kontrolü', 3, false, '', 'Deniz'],
  ['badem', 'bakim', 'İç-dış parazit uygulaması', 1, false, '', 'Mert'],
  ['badem', 'asi', 'Karma aşı', -120, true, '', 'Mert'],
  ['leblebi', 'muayene', 'Sahiplendirme öncesi genel muayene', -45, true, '', 'Selin'],
  ['karamel', 'muayene', 'Yıllık genel muayene', -40, true, 'Kilo takibi devam edecek.', 'Elif'],
  ['karamel', 'bakim', 'Diş temizliği', -40, true, '', 'Elif'],
  ['misir', 'muayene', 'Geliş muayenesi', -12, true, '', 'Deniz'],
  ['misir', 'asi', 'Karma aşı 1. doz', -10, true, '', 'Deniz'],
  ['misir', 'asi', 'Karma aşı 2. doz', 5, false, '', 'Deniz'],
  ['poyraz', 'asi', 'Kuduz aşısı', -60, true, '', 'Mert'],
  [
    'poyraz',
    'bakim',
    'Mikroçip okutma kontrolü',
    -1,
    false,
    'Sahiplendirme görüşmesi öncesi.',
    'Mert',
  ],
  ['boncuk', 'asi', 'Kedi karma aşısı', 20, false, '', 'Selin'],
  ['boncuk', 'muayene', 'Genel muayene', -80, true, '', 'Selin'],
  ['sis', 'kontrol', 'Diş kontrolü', 7, false, '', 'Elif'],
  ['sis', 'muayene', 'Yaşlı kedi genel muayenesi', -150, true, '', 'Elif'],
];

type SeedItem = [
  key: string,
  name: string,
  cat: StockItem['category'],
  unit: StockItem['unit'],
  min: number,
];
const ITEMS: SeedItem[] = [
  ['yetiskin', 'Yetişkin köpek maması', 'mama', 'kg', 300],
  ['yavru', 'Yavru köpek maması', 'mama', 'kg', 60],
  ['kedi', 'Kedi maması', 'mama', 'kg', 15],
  ['konserve', 'Konserve mama', 'mama', 'kutu', 40],
  ['damla', 'Antiparaziter damla', 'ilac', 'adet', 30],
  ['sargi', 'Sargı bezi', 'ilac', 'paket', 10],
  ['dezenfektan', 'Yüzey dezenfektanı', 'temizlik', 'litre', 20],
  ['battaniye', 'Battaniye', 'malzeme', 'adet', 25],
];

type SeedMove = [
  key: string,
  type: StockMovement['type'],
  qty: number,
  offset: number,
  note: string,
  by: string,
];
const MOVES: SeedMove[] = [
  ['yetiskin', 'giris', 750, -20, 'Bağış teslimatı', 'Mert'],
  ['yetiskin', 'cikis', 180, -13, 'Haftalık kullanım', 'Elif'],
  ['yetiskin', 'cikis', 175, -6, 'Haftalık kullanım', 'Elif'],
  ['yetiskin', 'giris', 200, -3, 'Satın alma', 'Mert'],
  ['yetiskin', 'cikis', 170, -1, 'Haftalık kullanım', 'Deniz'],
  ['yavru', 'giris', 120, -25, 'Bağış teslimatı', 'Selin'],
  ['yavru', 'cikis', 40, -12, 'Yavru alanı', 'Selin'],
  ['yavru', 'cikis', 35, -2, 'Yavru alanı', 'Deniz'],
  ['kedi', 'giris', 40, -30, 'Bağış teslimatı', 'Selin'],
  ['kedi', 'cikis', 12, -10, 'Kedi odası', 'Selin'],
  ['konserve', 'giris', 96, -18, 'Bağış teslimatı', 'Mert'],
  ['konserve', 'cikis', 30, -9, 'Revir ve yaşlı köpekler', 'Deniz'],
  ['konserve', 'cikis', 34, -1, 'Revir ve yaşlı köpekler', 'Deniz'],
  ['damla', 'giris', 80, -40, 'Satın alma', 'Mert'],
  ['damla', 'cikis', 30, -15, 'Aylık uygulama', 'Mert'],
  ['sargi', 'giris', 24, -50, 'Bağış teslimatı', 'Elif'],
  ['sargi', 'cikis', 6, -8, 'Revir', 'Deniz'],
  ['dezenfektan', 'giris', 60, -22, 'Satın alma', 'Mert'],
  ['dezenfektan', 'cikis', 25, -5, 'Genel temizlik', 'Elif'],
  ['battaniye', 'giris', 40, -35, 'Bağış teslimatı', 'Selin'],
];

type SeedAdoption = [
  key: string,
  from: AdoptionStatus,
  to: AdoptionStatus,
  offset: number,
  note: string,
  by: string,
];
const ADOPTIONS: SeedAdoption[] = [
  ['leblebi', 'hazir-degil', 'hazir', -60, '', 'Selin'],
  ['leblebi', 'hazir', 'degerlendirme', -30, 'Bir aile ile tanışma ziyareti yapıldı.', 'Selin'],
  ['leblebi', 'degerlendirme', 'sahiplendirildi', -20, '', 'Selin'],
  [
    'pamuk',
    'hazir',
    'degerlendirme',
    -4,
    'Tanışma ziyareti yapıldı, aile ikinci ziyaret için arayacak.',
    'Selin',
  ],
  ['poyraz', 'hazir', 'degerlendirme', -7, '', 'Mert'],
];

export function createSeed(ref = today()): AppData {
  const events: HistoryEvent[] = [];
  const idByKey = new Map<string, string>();
  const counters = new Map<number, number>();

  const animals: Animal[] = [...ANIMALS]
    .sort((a, b) => a.intake - b.intake)
    .map((s) => {
      const id = uid();
      idByKey.set(s.key, id);
      const intakeDate = addDays(ref, s.intake);
      const year = Number(intakeDate.slice(0, 4));
      const n = (counters.get(year) ?? 0) + 1;
      counters.set(year, n);
      const code = `BD-${year}-${String(n).padStart(3, '0')}`;
      const at = stamp(intakeDate, 10, 15);
      events.push({
        id: uid(),
        at,
        kind: 'hayvan-kaydi',
        text: `${s.name} (${code}) kaydedildi.`,
        enteredBy: s.by,
        animalId: id,
      });
      return {
        id,
        code,
        name: s.name,
        species: s.species,
        sex: s.sex,
        estimatedBirth: birthFromAge(s.age[0], s.age[1], ref),
        intakeDate,
        location: s.location === '—' ? '' : s.location,
        microchip: s.chip
          ? `9001${String(Math.abs(s.intake * 7919) % 1e11).padStart(11, '0')}`
          : '',
        sterilized: s.sterilized,
        healthStatus: s.health,
        adoptionStatus: s.adoption,
        notes: s.notes,
        art: s.art,
        createdAt: at,
        updatedAt: at,
      };
    });

  const care: CareRecord[] = CARE.map(([key, type, title, offset, done, notes, by], i) => {
    const animalId = idByKey.get(key)!;
    const date = addDays(ref, offset);
    const createdDate = done ? date : addDays(ref, Math.min(offset, 0) - 7);
    const createdAt = stamp(createdDate, 11 + (i % 6), (i * 7) % 60);
    events.push({
      id: uid(),
      at: createdAt,
      kind: done ? 'bakim-eklendi' : 'bakim-planlandi',
      text: `${CARE_TYPE[type]} ${done ? 'kaydedildi' : 'planlandı'}: ${title}.`,
      enteredBy: by,
      animalId,
    });
    return {
      id: uid(),
      animalId,
      type,
      title,
      date,
      status: done ? 'tamamlandi' : 'planlandi',
      completedAt: done ? date : undefined,
      notes,
      enteredBy: by,
      createdAt,
    };
  });

  const itemIdByKey = new Map<string, string>();
  const stockItems: StockItem[] = ITEMS.map(([key, name, category, unit, minLevel]) => {
    const id = uid();
    itemIdByKey.set(key, id);
    const createdAt = stamp(addDays(ref, -60), 9);
    return { id, name, category, unit, minLevel, createdAt };
  });

  const movements: StockMovement[] = MOVES.map(([key, type, quantity, offset, note, by], i) => {
    const itemId = itemIdByKey.get(key)!;
    const item = stockItems.find((s) => s.id === itemId)!;
    const date = addDays(ref, offset);
    const createdAt = stamp(date, 9 + (i % 8), (i * 11) % 60);
    events.push({
      id: uid(),
      at: createdAt,
      kind: 'stok-hareket',
      text: `${MOVEMENT[type]}: ${formatQty(quantity)} ${STOCK_UNIT[item.unit]} ${item.name}.`,
      enteredBy: by,
      itemId,
    });
    return { id: uid(), itemId, type, quantity, date, note, enteredBy: by, createdAt };
  });

  for (const [key, from, to, offset, note, by] of ADOPTIONS) {
    events.push({
      id: uid(),
      at: stamp(addDays(ref, offset), 15, 30),
      kind: 'sahiplendirme-durumu',
      text: `Sahiplendirme durumu: ${ADOPTION[from]} → ${ADOPTION[to]}.${note ? ` Not: ${note}` : ''}`,
      enteredBy: by,
      animalId: idByKey.get(key),
    });
  }

  return { version: 1, seededOn: ref, animals, care, stockItems, movements, events };
}
