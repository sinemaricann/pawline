# Bakım Defteri

Patiliköy için bağımsız olarak hazırlanmış bir **konsept prototipi**. Tüm kayıtlar örnek amaçlıdır; dernekle resmi bir bağlantısı yoktur.

Hayvan kayıtları, sağlık ve bakım geçmişi, mama ve malzeme stokları ve sahiplendirme durumları için kurum içi bir kayıt aracı fikri. Amaç, dernekle görüşmeden önce somut bir başlangıç noktası göstermek. Uygulamadaki iş akışları **varsayımdır**, kesinleşmiş gereksinim değildir. Liste uygulamanın "Prototip ve veriler" sayfasında.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ klasörüne statik dosyalar
```

`dist/` klasörü herhangi bir statik barındırmada çalışır (GitHub Pages, Netlify vb.). Yönlendirme hash tabanlıdır (`#/hayvanlar`), bu yüzden ek sunucu ayarı gerekmez.

## GitHub Pages'te yayınlama

Depoda `.github/workflows/deploy.yml` var. `main` dalına her gönderimde site derlenir ve yayınlanır.

1. GitHub'da **herkese açık** bir depo oluşturun (ör. `bakim-defteri`). Ücretsiz hesapta Pages yalnızca açık depolarda çalışır.
2. Depoda **Settings → Pages → Build and deployment → Source** ayarını **GitHub Actions** yapın.
3. Kodu `main` dalına gönderin. Birkaç dakika sonra site `https://<kullanıcı-adı>.github.io/bakim-defteri/` adresinde açılır.

Her ziyaretçinin verisi kendi tarayıcısında tutulur. Siteyi açan kişiler birbirinin değişikliklerini görmez.

## Kapsam

- **Bugün:** bekleyen ve gecikmiş işlemler, önümüzdeki 14 günün planı, kritik stoklar, son kayıtlar. Hepsi diğer modüllerin verisinden hesaplanır.
- **Hayvanlar:** arama, filtreleme, kayıt oluşturma ve düzenleme. Kayıtlar silinmez, kapatılır (nakil, vefat, diğer) ve istenirse yeniden açılabilir.
- **Sağlık ve bakım:** muayene, aşı, tedavi notu, bakım işlemi ve kontrol kayıtları. Planlı işlemler "Tamamlandı" olarak işaretlenebilir. Sistem öneri ya da teşhis üretmez.
- **Stok:** miktarlar giriş ve çıkış hareketlerinden hesaplanır. Negatif stoka izin verilmez.
- **Sahiplendirme:** dört durum, notlu durum değişikliği ve sahiplendirmeden iade kaydı. Başvuru ya da kişisel veri tutulmaz.
- Her değişiklik bir **işlem günlüğüne** yazılır. Tüm veriler CSV olarak dışa aktarılabilir (Excel uyumlu, `;` ayraçlı).
- Demo verileri, uygulamanın ilk açıldığı güne göre oluşturulur ve "Prototip ve veriler" sayfasından sıfırlanabilir.

## Kod yapısı

```
src/
  domain/      Alan modeli ve iş kuralları (saf fonksiyonlar, depolamadan bağımsız)
    types.ts     Veri tipleri. Gerçek veritabanındaki tablolara karşılık gelir.
    ops.ts       Doğrulama ve kurallar (negatif stok, geçmiş kaydı vb.) ve seçiciler
    dates.ts     Tarih yardımcıları (yerel 'YYYY-MM-DD')
    labels.ts    Türkçe etiketler
  data/
    storage.ts   StorageAdapter arayüzü ve localStorage uygulaması
    seed.ts      Kurgusal örnek veriler (tarihler bugüne göre)
    DataContext  Durum, kaydetme, geri alma, bildirimler
  components/    Arayüz parçaları, özgün hayvan çizimleri (AnimalArt)
  pages/         Ekranlar
  lib/           CSV dışa aktarma, fotoğraf küçültme
```

### Gerçek bir veritabanına geçiş

İş kuralları (`domain/ops.ts`) depolamayı bilmez. Geçiş için:

1. `domain/types.ts` tiplerine göre tablolar oluşturulur: `animals`, `care_records`, `stock_items`, `stock_movements`, `events`.
2. `data/storage.ts` içine yeni bir adapter yazılır ve `App.tsx` içindeki tek satır değiştirilir.
3. Çok kullanıcılı kullanımda negatif stok gibi kurallar sunucu tarafında da uygulanmalıdır (ör. veritabanı kısıtı).

## Bilinen sınırlar

- Veriler yalnızca o tarayıcıda saklanır. Cihazlar arasında senkronizasyon yoktur.
- Fotoğraflar küçültülüp tarayıcıda saklanır. localStorage yaklaşık 5 MB ile sınırlıdır.
- Kullanıcı hesabı yoktur. "Kaydı giren" alanı serbest metindir.
- Bakım kayıtları ve stok hareketleri sonradan düzenlenemez; geri alma yalnızca son işlem için çalışır.

## Görseller

Hayvan çizimleri bu proje için yazılmış özgün, parametrik SVG'lerdir. Dış görsel kullanılmamıştır. Yazı tipleri: Source Serif 4 ve Public Sans (SIL Open Font License).
