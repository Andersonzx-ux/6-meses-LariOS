/**
 * Fotos das lembranças. O navegador guarda tudo em LocalStorage (poucos MB),
 * então a imagem é reduzida e comprimida antes de ser salva.
 */

export const PHOTO_MAX_SIDE = 800;
const MAX_CHARS = 140_000;

/** Tamanho final mantendo a proporção, sem ampliar. */
export function fitSize(width: number, height: number, max: number = PHOTO_MAX_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= 0) return { width: 0, height: 0 };
  const scale = Math.min(1, max / longest);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Endereço usável em <img>: data URL como está; caminho como arquivo de public/. */
export function photoSrc(photo: string): string {
  if (/^(data:|https?:|blob:)/.test(photo)) return photo;
  return `${import.meta.env.BASE_URL}${photo.replace(/^\/+/, '')}`;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('imagem inválida'));
    image.src = url;
  });
}

/** Lê o arquivo escolhido e devolve um JPEG pequeno como data URL. Rejeita se não for uma imagem. */
export async function readPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('não é uma imagem');
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const size = fitSize(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('sem canvas');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
    let quality = 0.82;
    let result = canvas.toDataURL('image/jpeg', quality);
    while (result.length > MAX_CHARS && quality > 0.45) {
      quality -= 0.1;
      result = canvas.toDataURL('image/jpeg', quality);
    }
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
