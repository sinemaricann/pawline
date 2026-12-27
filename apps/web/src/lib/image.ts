// Yüklenen fotoğrafı tarayıcıda küçültüp JPEG'e çevirir. localStorage yaklaşık
// 5 MB ile sınırlı olduğu için fotoğraflar ~30–60 KB'a indirilir.

const MAX_SIDE = 640;
const QUALITY = 0.72;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

export class ImageError extends Error {}

export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new ImageError('Lütfen bir görsel dosyası seçin.');
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('Dosya çok büyük (en fazla 15 MB).');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError('Bu görsel açılamadı. JPEG veya PNG deneyin.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageError('Görsel işlenemedi.');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', QUALITY);
}
