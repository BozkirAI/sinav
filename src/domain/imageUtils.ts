const MAX_RAW_BYTES = 12 * 1024 * 1024; // 12 MB

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Görsel okunamadı.'));
      }
    };
    reader.onerror = () => reject(new Error('Görsel dosyası açılamadı.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(
  file: Blob,
  options?: { maxDim?: number; quality?: number; preserveTransparency?: boolean },
): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Yalnızca görsel dosyaları (PNG, JPG, WebP) eklenebilir.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Görsel boyutu 12 MB sınırını aşıyor.');
  }

  const rawDataUrl = await readAsDataUrl(file);
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return rawDataUrl;
  }

  const maxDim = options?.maxDim ?? 1100;
  const quality = options?.quality ?? 0.84;
  const preserveTransparency = options?.preserveTransparency ?? file.type === 'image/png';

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { naturalWidth: w, naturalHeight: h } = img;
        if (!w || !h) {
          resolve(rawDataUrl);
          return;
        }
        if (w > maxDim || h > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        if (!preserveTransparency) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);

        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        const out = canvas.toDataURL(mime, quality);
        resolve(out.length < rawDataUrl.length ? out : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function extractClipboardImage(e: React.ClipboardEvent): File | null {
  const items = e.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item.type && item.type.startsWith('image/')) {
      return item.getAsFile();
    }
  }
  return null;
}
