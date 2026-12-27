// Fictional sample records for trying the app.

import { addDays, birthFromAge } from '@bakim-defteri/domain/dates';
import { nameKey } from '@bakim-defteri/domain/text';
import type {
  Actor,
  AdoptionStatus,
  Animal,
  AnimalArt,
  CareRecord,
  CareType,
  EventData,
  HistoryEvent,
  IsoDate,
  StockItem,
  StockMovement,
  Timestamp,
} from '@bakim-defteri/domain/types';
import { today } from '../lib/clock';
import type { AppData } from './appData';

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

const actor = (name: string): Actor => ({ id: `sample-${name}`, name });

/** A moment on the given day. Istanbul has been at UTC+3 all year since 2016. */
function stamp(day: IsoDate, hour: number, minute = 0): Timestamp {
  const pad = (n: number) => String(n).padStart(2, '0');
  return new Date(`${day}T${pad(hour)}:${pad(minute)}:00+03:00`).toISOString();
}

function lookUp<T>(map: Map<string, T>, key: string): T {
  const value = map.get(key);
  if (value === undefined) throw new Error(`Sample data refers to an unknown key: ${key}`);
  return value;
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
    species: 'dog',
    sex: 'female',
    age: [3, 2],
    intake: -420,
    location: 'A bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'ready',
    notes:
      'İnsanlara çok alışkın, tasmayla yürümeyi biliyor. Diğer dişi köpeklerle aynı alanda sorun çıkarmıyor.',
    art: makeArt('karamel', 'floppy', 'none', 0),
    by: 'Elif',
  },
  {
    key: 'zeytin',
    name: 'Zeytin',
    species: 'dog',
    sex: 'male',
    age: [5, 0],
    intake: -95,
    location: 'B bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'observation',
    adoption: 'not-ready',
    notes:
      'Sırtında tüy dökülmesi var; veteriner kontrolüne kadar ayrı yatakta kalıyor. Yemekte çekingen, ayrı kapta besleniyor.',
    art: makeArt('komur', 'upright', 'none', 1),
    by: 'Mert',
  },
  {
    key: 'pamuk',
    name: 'Pamuk',
    species: 'dog',
    sex: 'female',
    age: [0, 8],
    intake: -60,
    location: 'Yavru alanı',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'in-review',
    notes: 'Oyuncu ve meraklı. Çocuklarla tanışma ziyaretinde sakin kaldı.',
    art: makeArt('krem', 'semi', 'none', 2),
    by: 'Selin',
  },
  {
    key: 'duman',
    name: 'Duman',
    species: 'dog',
    sex: 'male',
    age: [6, 6],
    intake: -800,
    location: 'C bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'chronic',
    adoption: 'not-ready',
    notes:
      'Arka bacaklarında eklem sorunu nedeniyle düzenli takipte. Yumuşak zeminde yatıyor, merdivenli alana alınmıyor.',
    art: makeArt('gri', 'upright', 'none', 3),
    by: 'Elif',
  },
  {
    key: 'tarcin',
    name: 'Tarçın',
    species: 'dog',
    sex: 'female',
    age: [2, 0],
    intake: -21,
    location: 'Revir',
    chip: false,
    sterilized: 'no',
    health: 'treatment',
    adoption: 'not-ready',
    notes:
      'Sol ön bacağında yara ile geldi. Veterinerin belirlediği pansuman programı uygulanıyor. Yara bölgesine dokunulunca huzursuzlanıyor.',
    art: makeArt('kizil', 'floppy', 'none', 1),
    by: 'Deniz',
  },
  {
    key: 'badem',
    name: 'Badem',
    species: 'dog',
    sex: 'male',
    age: [4, 3],
    intake: -300,
    location: 'A bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'ready',
    notes: 'Enerjik, uzun yürüyüşleri seviyor. Kedilerle aynı ortamda denenmedi.',
    art: makeArt('kum', 'upright', 'none', 2),
    by: 'Mert',
  },
  {
    key: 'leblebi',
    name: 'Leblebi',
    species: 'dog',
    sex: 'female',
    age: [1, 4],
    intake: -200,
    location: '—',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'adopted',
    notes: 'Sahiplendirildi. Sahiplendirme sonrası ilk ay telefonla iki kez haber alındı.',
    art: makeArt('kum', 'semi', 'forehead', 0),
    by: 'Selin',
  },
  {
    key: 'karamel',
    name: 'Karamel',
    species: 'dog',
    sex: 'male',
    age: [7, 0],
    intake: -1100,
    location: 'C bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'ready',
    notes: 'Barınağın en eski sakinlerinden. Sakin, yaşlı köpeklerle iyi anlaşıyor.',
    art: makeArt('karamel', 'upright', 'forehead', 3),
    by: 'Elif',
  },
  {
    key: 'misir',
    name: 'Mısır',
    species: 'dog',
    sex: 'male',
    age: [0, 5],
    intake: -12,
    location: 'Yavru alanı',
    chip: false,
    sterilized: 'no',
    health: 'observation',
    adoption: 'not-ready',
    notes:
      'Kardeşleriyle birlikte bulundu. Aşı takvimi tamamlanana kadar diğer yavrulardan ayrı tutuluyor.',
    art: makeArt('krem', 'floppy', 'eye', 0),
    by: 'Deniz',
  },
  {
    key: 'poyraz',
    name: 'Poyraz',
    species: 'dog',
    sex: 'male',
    age: [3, 0],
    intake: -150,
    location: 'B bölümü',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'in-review',
    notes:
      'İlk günlerde çekingendi, artık gönüllülere kendisi yaklaşıyor. Araba yolculuğunda huzursuzlanıyor.',
    art: makeArt('gri', 'upright', 'forehead', 2),
    by: 'Mert',
  },
  {
    key: 'boncuk',
    name: 'Boncuk',
    species: 'cat',
    sex: 'female',
    age: [2, 0],
    intake: -90,
    location: 'Kedi odası',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'ready',
    notes: 'Kucağa gelmeyi seviyor. Diğer kedilerle aynı odada sorunsuz.',
    art: makeArt('kum', 'upright', 'none', 1),
    by: 'Selin',
  },
  {
    key: 'sis',
    name: 'Sis',
    species: 'cat',
    sex: 'male',
    age: [9, 0],
    intake: -500,
    location: 'Kedi odası',
    chip: true,
    sterilized: 'yes',
    health: 'healthy',
    adoption: 'not-ready',
    notes:
      'Yaşlı ve sakin. Kalabalıkta saklanıyor; ziyaret saatlerinde ayrı odaya alınması iyi geliyor.',
    art: makeArt('gri', 'upright', 'none', 3),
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
  ['findik', 'vaccine', 'Kuduz aşısı', -356, true, 'Veteriner hekim tarafından uygulandı.', 'Elif'],
  ['findik', 'vaccine', 'Kuduz aşısı (yıllık)', 9, false, '', 'Elif'],
  ['findik', 'care', 'Banyo ve tüy bakımı', -14, true, '', 'Selin'],
  [
    'zeytin',
    'exam',
    'Deri muayenesi',
    -16,
    true,
    'Veteriner hekim kontrolü yaptı; tedavi planı hekim notunda.',
    'Mert',
  ],
  ['zeytin', 'checkup', 'Deri kontrolü', -2, false, 'Veteriner hekimin istediği kontrol.', 'Mert'],
  [
    'pamuk',
    'treatment',
    'Kısırlaştırma operasyonu',
    -30,
    true,
    'Operasyon klinikte yapıldı, dikişler alındı.',
    'Selin',
  ],
  ['pamuk', 'care', 'Tırnak kesimi', 0, false, '', 'Selin'],
  [
    'duman',
    'exam',
    'Eklem muayenesi',
    -30,
    true,
    'Hekim notu dosyada. Yürüyüş süresi kısa tutuluyor.',
    'Elif',
  ],
  ['duman', 'checkup', 'Eklem kontrolü', 12, false, '', 'Elif'],
  [
    'tarcin',
    'exam',
    'Geliş muayenesi',
    -21,
    true,
    'Sol ön bacakta yara. Hekim pansuman programı belirledi.',
    'Deniz',
  ],
  ['tarcin', 'treatment', 'Pansuman', -7, true, 'Program dahilinde yapıldı.', 'Deniz'],
  ['tarcin', 'care', 'Pansuman değişimi', 0, false, 'Program dahilinde.', 'Deniz'],
  ['tarcin', 'checkup', 'Yara kontrolü', 3, false, '', 'Deniz'],
  ['badem', 'care', 'İç-dış parazit uygulaması', 1, false, '', 'Mert'],
  ['badem', 'vaccine', 'Karma aşı', -120, true, '', 'Mert'],
  ['leblebi', 'exam', 'Sahiplendirme öncesi genel muayene', -45, true, '', 'Selin'],
  ['karamel', 'exam', 'Yıllık genel muayene', -40, true, 'Kilo takibi devam edecek.', 'Elif'],
  ['karamel', 'care', 'Diş temizliği', -40, true, '', 'Elif'],
  ['misir', 'exam', 'Geliş muayenesi', -12, true, '', 'Deniz'],
  ['misir', 'vaccine', 'Karma aşı 1. doz', -10, true, '', 'Deniz'],
  ['misir', 'vaccine', 'Karma aşı 2. doz', 5, false, '', 'Deniz'],
  ['poyraz', 'vaccine', 'Kuduz aşısı', -60, true, '', 'Mert'],
  [
    'poyraz',
    'care',
    'Mikroçip okutma kontrolü',
    -1,
    false,
    'Sahiplendirme görüşmesi öncesi.',
    'Mert',
  ],
  ['boncuk', 'vaccine', 'Kedi karma aşısı', 20, false, '', 'Selin'],
  ['boncuk', 'exam', 'Genel muayene', -80, true, '', 'Selin'],
  ['sis', 'checkup', 'Diş kontrolü', 7, false, '', 'Elif'],
  ['sis', 'exam', 'Yaşlı kedi genel muayenesi', -150, true, '', 'Elif'],
];

type SeedItem = [
  key: string,
  name: string,
  cat: StockItem['category'],
  unit: StockItem['unit'],
  min: number,
];
const ITEMS: SeedItem[] = [
  ['yetiskin', 'Yetişkin köpek maması', 'food', 'kg', 300],
  ['yavru', 'Yavru köpek maması', 'food', 'kg', 60],
  ['cat', 'Kedi maması', 'food', 'kg', 15],
  ['konserve', 'Konserve mama', 'food', 'box', 40],
  ['damla', 'Antiparaziter damla', 'medicine', 'piece', 30],
  ['sargi', 'Sargı bezi', 'medicine', 'pack', 10],
  ['dezenfektan', 'Yüzey dezenfektanı', 'cleaning', 'liter', 20],
  ['battaniye', 'Battaniye', 'supplies', 'piece', 25],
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
  ['yetiskin', 'in', 750, -20, 'Bağış teslimatı', 'Mert'],
  ['yetiskin', 'out', 180, -13, 'Haftalık kullanım', 'Elif'],
  ['yetiskin', 'out', 175, -6, 'Haftalık kullanım', 'Elif'],
  ['yetiskin', 'in', 200, -3, 'Satın alma', 'Mert'],
  ['yetiskin', 'out', 170, -1, 'Haftalık kullanım', 'Deniz'],
  ['yavru', 'in', 120, -25, 'Bağış teslimatı', 'Selin'],
  ['yavru', 'out', 40, -12, 'Yavru alanı', 'Selin'],
  ['yavru', 'out', 35, -2, 'Yavru alanı', 'Deniz'],
  ['cat', 'in', 40, -30, 'Bağış teslimatı', 'Selin'],
  ['cat', 'out', 12, -10, 'Kedi odası', 'Selin'],
  ['konserve', 'in', 96, -18, 'Bağış teslimatı', 'Mert'],
  ['konserve', 'out', 30, -9, 'Revir ve yaşlı köpekler', 'Deniz'],
  ['konserve', 'out', 34, -1, 'Revir ve yaşlı köpekler', 'Deniz'],
  ['damla', 'in', 80, -40, 'Satın alma', 'Mert'],
  ['damla', 'out', 30, -15, 'Aylık uygulama', 'Mert'],
  ['sargi', 'in', 24, -50, 'Bağış teslimatı', 'Elif'],
  ['sargi', 'out', 6, -8, 'Revir', 'Deniz'],
  ['dezenfektan', 'in', 60, -22, 'Satın alma', 'Mert'],
  ['dezenfektan', 'out', 25, -5, 'Genel temizlik', 'Elif'],
  ['battaniye', 'in', 40, -35, 'Bağış teslimatı', 'Selin'],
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
  ['leblebi', 'not-ready', 'ready', -60, '', 'Selin'],
  ['leblebi', 'ready', 'in-review', -30, 'Bir aile ile tanışma ziyareti yapıldı.', 'Selin'],
  ['leblebi', 'in-review', 'adopted', -20, '', 'Selin'],
  [
    'pamuk',
    'ready',
    'in-review',
    -4,
    'Tanışma ziyareti yapıldı, aile ikinci ziyaret için arayacak.',
    'Selin',
  ],
  ['poyraz', 'ready', 'in-review', -7, '', 'Mert'],
];

/** Builds the sample records around `ref`, so the Today screen always has something to show. */
export function createSeed(ref: IsoDate = today()): AppData {
  const events: HistoryEvent[] = [];
  const log = (at: Timestamp, by: string, data: EventData) => {
    events.push({ ...data, id: uid(), at, by: actor(by) });
  };
  const animalIds = new Map<string, string>();
  const sequences = new Map<string, number>();

  const animals = [...ANIMALS]
    .sort((a, b) => a.intake - b.intake)
    .map((s): Animal => {
      const id = uid();
      animalIds.set(s.key, id);
      const intakeDate = addDays(ref, s.intake);
      const year = intakeDate.slice(0, 4);
      const sequence = (sequences.get(year) ?? 0) + 1;
      sequences.set(year, sequence);
      const code = `BD-${year}-${String(sequence).padStart(3, '0')}`;
      const at = stamp(intakeDate, 10, 15);
      log(at, s.by, { kind: 'animal-created', animalId: id, name: s.name, code });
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
        version: 1,
        createdAt: at,
        updatedAt: at,
      };
    });

  const care = CARE.map(([key, type, title, offset, done, notes, by], i): CareRecord => {
    const animalId = lookUp(animalIds, key);
    const date = addDays(ref, offset);
    const createdDay = done ? date : addDays(ref, Math.min(offset, 0) - 7);
    const createdAt = stamp(createdDay, 11 + (i % 6), (i * 7) % 60);
    const kind = done ? 'care-recorded' : 'care-planned';
    log(createdAt, by, { kind, animalId, careType: type, title });
    return {
      id: uid(),
      animalId,
      type,
      title,
      date,
      status: done ? 'completed' : 'planned',
      ...(done ? { completedAt: date } : {}),
      notes,
      createdBy: actor(by),
      createdAt,
    };
  });

  const items = new Map<string, StockItem>(
    ITEMS.map(([key, name, category, unit, minLevel]) => [
      key,
      {
        id: uid(),
        name,
        nameKey: nameKey(name),
        category,
        unit,
        minLevel,
        quantity: 0,
        hasMovements: false,
        version: 1,
        createdAt: stamp(addDays(ref, -60), 9),
      },
    ]),
  );

  const movements = MOVES.map(([key, type, quantity, offset, note, by], i): StockMovement => {
    const item = lookUp(items, key);
    item.quantity += type === 'in' ? quantity : -quantity;
    item.hasMovements = true;
    const date = addDays(ref, offset);
    const createdAt = stamp(date, 9 + (i % 8), (i * 11) % 60);
    const { id: itemId, name: itemName, unit } = item;
    log(createdAt, by, { kind: 'stock-moved', itemId, itemName, unit, movement: type, quantity });
    return { id: uid(), itemId, type, quantity, date, note, createdBy: actor(by), createdAt };
  });

  for (const [key, from, to, offset, note, by] of ADOPTIONS) {
    const animalId = lookUp(animalIds, key);
    log(stamp(addDays(ref, offset), 15, 30), by, {
      kind: 'adoption-changed',
      animalId,
      from,
      to,
      note,
    });
  }

  return {
    version: 2,
    seededOn: ref,
    animals,
    care,
    stockItems: [...items.values()],
    movements,
    events,
  };
}
