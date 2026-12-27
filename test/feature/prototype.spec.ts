import { expect, test } from '@playwright/test';

const USER = 'Test Kullanıcısı';

test('adds an animal and finds it in the list', async ({ page }) => {
  await page.goto('/#/hayvanlar/yeni');
  await page.getByLabel('İsim').fill('Kestane');
  await page.getByLabel('Kaydı giren').fill(USER);
  await page.getByRole('button', { name: 'Kaydı oluştur' }).click();
  await expect(page.getByRole('heading', { name: 'Kestane', level: 1 })).toBeVisible();

  await page.reload();
  await page.goto('/#/hayvanlar');
  await expect(page.getByRole('heading', { name: 'Kestane' })).toBeVisible();
});

test('shows an error next to a missing required field', async ({ page }) => {
  await page.goto('/#/hayvanlar/yeni');
  await page.getByLabel('Kaydı giren').fill(USER);
  await page.getByRole('button', { name: 'Kaydı oluştur' }).click();
  await expect(page.getByText('İsim gerekli.')).toBeVisible();
  await expect(page.getByLabel('İsim')).toBeFocused();
});

test('completes pending care and can undo it', async ({ page }) => {
  await page.goto('/');
  const pending = page.getByRole('region', { name: 'Bekleyen bakım işlemleri' });
  const buttons = pending.getByRole('button', { name: 'Tamamlandı' });
  await expect(buttons.first()).toBeVisible();
  const before = await buttons.count();

  await buttons.first().click();
  await page.getByPlaceholder('Adınız').fill(USER);
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(buttons).toHaveCount(before - 1);

  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(buttons).toHaveCount(before);
});

test('records stock and refuses to take out more than there is', async ({ page }) => {
  await page.goto('/#/stok/yeni');
  await page.getByLabel('Ürün adı').fill('Deneme maması');
  await page.getByLabel('Minimum stok seviyesi').fill('2');
  await page.getByLabel('Başlangıç miktarı (isteğe bağlı)').fill('10');
  await page.getByLabel('Kaydı giren').fill(USER);
  await page.getByRole('button', { name: 'Ürünü ekle' }).click();
  await expect(page.getByRole('heading', { name: 'Deneme maması', level: 1 })).toBeVisible();

  await page.getByRole('radio', { name: 'Çıkış' }).click();
  await page.getByLabel('Miktar (kg)').fill('10,5');
  await page.getByRole('button', { name: 'Çıkış kaydet' }).click();
  await expect(page.getByText('bundan fazla çıkış yapılamaz')).toBeVisible();

  await page.getByLabel('Miktar (kg)').fill('4,5');
  await page.getByRole('button', { name: 'Çıkış kaydet' }).click();
  await expect(page.getByText('Mevcut: 5,5 kg')).toBeVisible();

  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(page.getByText('Mevcut: 10 kg')).toBeVisible();
  await expect(page.getByRole('cell', { name: /^Geri alma/ })).toBeVisible();
});

test('edits, closes and reopens a record, and logs each step', async ({ page }) => {
  await page.goto('/#/hayvanlar');
  await page.getByRole('link', { name: /Badem/ }).click();
  await page.getByRole('link', { name: 'Düzenle' }).click();
  await page.getByLabel('Bulunduğu alan').fill('Revir');
  await page.getByLabel('Sağlık durumu').selectOption('Tedavide');
  await page.getByLabel('Kaydı giren').fill(USER);
  await page.getByRole('button', { name: 'Değişiklikleri kaydet' }).click();

  const log = page.getByRole('region', { name: 'İşlem geçmişi' });
  await expect(log.getByText('Kayıt bilgileri güncellendi: bulunduğu alan.')).toBeVisible();
  await expect(log.getByText('Sağlık durumu: Sağlıklı → Tedavide.')).toBeVisible();

  await page.getByRole('button', { name: 'Kaydı kapat' }).click();
  await page.getByRole('button', { name: 'Kaydı kapat' }).last().click();
  await expect(log.getByText('Kayıt kapatıldı (Başka kuruma nakil).')).toBeVisible();

  await page.getByRole('button', { name: 'Kaydı yeniden aç' }).click();
  await expect(log.getByText('Kayıt yeniden açıldı.')).toBeVisible();
});

test('changes an adoption status and can undo it', async ({ page }) => {
  await page.goto('/#/sahiplendirme');
  const ready = page.getByRole('region', { name: /Sahiplendirmeye hazır/ });
  const adopted = page.getByRole('region', { name: /^Sahiplendirildi/ });
  const card = ready.getByRole('listitem').filter({ hasText: 'Badem' });

  await card.getByRole('button', { name: 'Durumu değiştir' }).click();
  await card.getByLabel('Yeni durum').selectOption('Sahiplendirildi');
  await card.getByLabel('Kaydı giren').fill(USER);
  await card.getByRole('button', { name: 'Durumu kaydet' }).click();
  await expect(adopted.getByRole('link', { name: 'Badem' })).toBeVisible();

  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(ready.getByRole('link', { name: 'Badem' })).toBeVisible();
});

test('downloads the stock list as CSV', async ({ page }) => {
  await page.goto('/#/stok');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Stok durumu (CSV)' }).click();
  expect((await download).suggestedFilename()).toMatch(/^stok-durumu-\d{4}-\d{2}-\d{2}\.csv$/);
});
