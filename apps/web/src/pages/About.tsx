import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { useData } from '../data/DataContext';
import { STORAGE_KEY } from '../data/storage';
import { formatLong } from '../lib/format';
import { DISCLAIMER } from '../components/Layout';
import { PageHeader, Section } from '../components/ui';
import {
  exportAnimals,
  exportCare,
  exportEvents,
  exportMovements,
  exportStock,
} from '../lib/exports';

const ASSUMPTIONS = [
  'Kayıtlar tek tek hayvan bazında tutuluyor; grup halinde gelen yavrular için de ayrı kayıt açılıyor.',
  'Bakım işlemlerini kaydeden kişi gönüllü ya da çalışan olabilir; ayrı yetki seviyelerine şimdilik gerek yok.',
  'Sahada kayıt çoğunlukla telefondan giriliyor.',
  'Stok tek depo üzerinden izleniyor ve her ürünün tek bir ölçü birimi var.',
  'Sahiplendirme süreci dört aşamayla yeterince anlatılabiliyor.',
  'Veteriner kayıtlarının asıl kopyası klinikte tutuluyor; burada yalnızca özet ve takip bilgisi gerekiyor.',
  'Kayıt numarası biçimi (BD-yıl-sıra) yeni; derneğin mevcut bir numaralandırması varsa ona uyulmalı.',
];

const QUESTIONS = [
  'Şu an kayıtları nerede ve nasıl tutuyorsunuz?',
  'Günün hangi işi en çok zaman alıyor ya da en sık unutuluyor?',
  'Kayıtları kimler giriyor, kimler okuyor?',
  'Sahada internet bağlantısı ve telefon kullanımı nasıl?',
  'Hangi bilgiler kesinlikle gizli kalmalı?',
];

export function About() {
  const { data, resetDemo } = useData();
  const [confirming, setConfirming] = useState(false);
  const bytes = new Blob([localStorage.getItem(STORAGE_KEY) ?? '']).size;

  return (
    <div className="page narrow">
      <PageHeader title="Prototip ve veriler" />

      <p className="callout">{DISCLAIMER}</p>

      <Section title="Bu prototip ne için?" id="a-amac">
        <p className="prose">
          Bakım Defteri; hayvan kayıtlarını, sağlık ve bakım geçmişini, mama ve malzeme stoklarını
          ve sahiplendirme durumlarını tek yerde tutmak için tasarlanmış bir kurum içi kayıt aracı
          fikridir. Amaç, gerçek ihtiyaçları konuşmadan önce somut bir başlangıç noktası
          göstermektir. Sistem tıbbi öneri, teşhis ya da tedavi kararı üretmez; yalnızca girilen
          bilgiyi kaydeder.
        </p>
      </Section>

      <Section title="Görüşmede doğrulanacak varsayımlar" id="a-varsayim">
        <p className="field-hint">
          Bunlar kesinleşmiş gereksinimler değil, tasarım sırasında yapılan tahminlerdir.
        </p>
        <ul className="checklist">
          {ASSUMPTIONS.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Section>

      <Section title="Sorulacak sorular" id="a-soru">
        <ol className="checklist numbered">
          {QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </Section>

      <Section title="Verileri dışa aktar" id="a-csv">
        <p className="field-hint">
          Dosyalar Excel’de doğrudan açılır (noktalı virgül ayraçlı, UTF-8).
        </p>
        <div className="export-grid">
          <button className="btn btn-secondary" onClick={() => exportAnimals(data)}>
            <Download size={16} aria-hidden /> Hayvanlar
          </button>
          <button className="btn btn-secondary" onClick={() => exportCare(data)}>
            <Download size={16} aria-hidden /> Bakım kayıtları
          </button>
          <button className="btn btn-secondary" onClick={() => exportStock(data)}>
            <Download size={16} aria-hidden /> Stok durumu
          </button>
          <button className="btn btn-secondary" onClick={() => exportMovements(data)}>
            <Download size={16} aria-hidden /> Stok hareketleri
          </button>
          <button className="btn btn-secondary" onClick={() => exportEvents(data)}>
            <Download size={16} aria-hidden /> İşlem günlüğü
          </button>
        </div>
      </Section>

      <Section title="Demo verileri" id="a-demo">
        <p className="prose">
          Veriler yalnızca bu tarayıcıda saklanır ({(bytes / 1024).toFixed(0)} KB kullanılıyor).
          Örnek veriler {formatLong(data.seededOn)} tarihine göre oluşturuldu. Sıfırlamak,
          yaptığınız tüm değişiklikleri siler ve örnek kayıtları bugünün tarihine göre yeniden
          oluşturur.
        </p>
        {confirming ? (
          <div className="panel confirm" role="alertdialog" aria-labelledby="reset-q">
            <p id="reset-q" className="strong">
              Bu cihazdaki tüm değişiklikler silinsin mi?
            </p>
            <div className="form-actions">
              <button className="btn btn-ghost" onClick={() => setConfirming(false)}>
                Vazgeç
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  resetDemo();
                  setConfirming(false);
                }}
              >
                Evet, sıfırla
              </button>
            </div>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={() => setConfirming(true)}>
            <RotateCcw size={16} aria-hidden /> Demo verilerini sıfırla
          </button>
        )}
      </Section>

      <Section title="Teknik not" id="a-teknik">
        <p className="prose">
          React ve TypeScript ile yazıldı; sunucu ya da harici servis kullanmaz. İş kuralları
          depolamadan ayrı tutulduğu için ileride gerçek bir veritabanına geçmek, yalnızca kayıt
          katmanını değiştirmeyi gerektirir. Hayvan görselleri bu prototip için çizilmiş özgün
          illüstrasyonlardır.
        </p>
      </Section>
    </div>
  );
}
