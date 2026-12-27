import type { HistoryEvent } from '@bakim-defteri/domain/types';
import { formatQty } from './format';
import {
  ADOPTION,
  ANIMAL_FIELD,
  CARE_TYPE,
  CLOSE_REASON,
  HEALTH,
  MOVEMENT,
  ROLE,
  STOCK_UNIT,
} from './labels';

const withNote = (text: string, note: string) => (note ? `${text} Not: ${note}` : text);

/** One activity log entry as a sentence. */
export function eventText(e: HistoryEvent): string {
  switch (e.kind) {
    case 'animal-created':
      return `${e.name} (${e.code}) kaydedildi.`;
    case 'animal-updated':
      return `Kayıt bilgileri güncellendi: ${e.fields.map((f) => ANIMAL_FIELD[f]).join(', ')}.`;
    case 'health-changed':
      return `Sağlık durumu: ${HEALTH[e.from]} → ${HEALTH[e.to]}.`;
    case 'adoption-changed': {
      const subject = e.from === 'adopted' ? 'Sahiplendirmeden iade' : 'Sahiplendirme durumu';
      return withNote(`${subject}: ${ADOPTION[e.from]} → ${ADOPTION[e.to]}.`, e.note);
    }
    case 'adoption-reverted':
      return `Sahiplendirme durumu geri alındı: ${ADOPTION[e.from]} → ${ADOPTION[e.to]}.`;
    case 'animal-closed':
      return withNote(`Kayıt kapatıldı (${CLOSE_REASON[e.reason]}).`, e.note);
    case 'animal-reopened':
      return 'Kayıt yeniden açıldı.';
    case 'care-planned':
      return `${CARE_TYPE[e.careType]} planlandı: ${e.title}.`;
    case 'care-recorded':
      return `${CARE_TYPE[e.careType]} kaydedildi: ${e.title}.`;
    case 'care-completed':
      return `${CARE_TYPE[e.careType]} tamamlandı: ${e.title}.`;
    case 'care-reopened':
      return `${CARE_TYPE[e.careType]} yeniden planlandı: ${e.title}.`;
    case 'member-joined':
      return `${e.memberName} ekibe katıldı (${ROLE[e.role]}).`;
    case 'member-role-changed':
      return `${e.memberName} için yeni yetki: ${ROLE[e.role]}.`;
    case 'member-removed':
      return `${e.memberName} ekipten çıkarıldı.`;
    case 'stock-item-created':
      return `Stok ürünü eklendi: ${e.itemName}.`;
    case 'stock-item-updated':
      return `Stok ürünü güncellendi: ${e.itemName}.`;
    case 'stock-moved':
    case 'stock-reversed': {
      const amount = `${formatQty(e.quantity)} ${STOCK_UNIT[e.unit]} ${e.itemName}`;
      const undone = e.kind === 'stock-reversed' ? ' (geri alma)' : '';
      return `${MOVEMENT[e.movement]}${undone}: ${amount}.`;
    }
  }
}
