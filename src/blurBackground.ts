// Floute tout ce qui entoure la tête et les épaules, directement sur le téléphone.
// Safari ne sait pas flouter avec un filtre : on réduit fortement l'image puis on l'agrandit.
import type { Face } from './faceCheck';

const MAX = 800;

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

// Change la taille par étapes, pour un flou doux et sans carrés.
function resize(source: HTMLCanvasElement, width: number, height: number) {
  let current = source;
  while (current.width !== Math.round(width)) {
    const ratio = width > current.width ? Math.min(2, width / current.width) : Math.max(0.5, width / current.width);
    const last = ratio !== 2 && ratio !== 0.5;
    const next = canvasOf(last ? width : current.width * ratio, last ? height : current.height * ratio);
    next.context.drawImage(current, 0, 0, next.canvas.width, next.canvas.height);
    current = next.canvas;
  }
  return current;
}

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    image.src = url;
  });
}

// En cas de problème, la photo d'origine est gardée.
export async function blurBackground(blob: Blob, face: Face): Promise<Blob> {
  try {
    const image = await loadImage(blob);
    const scale = Math.min(1, MAX / Math.max(image.naturalWidth, image.naturalHeight));
    const sharp = canvasOf(image.naturalWidth * scale, image.naturalHeight * scale);
    const { width, height } = sharp.canvas;
    sharp.context.drawImage(image, 0, 0, width, height);

    const small = 30 / Math.max(width, height);
    const blurred = resize(resize(sharp.canvas, Math.round(width * small), height * small), width, height);

    // Zone gardée nette : un ovale pour la tête, un autre pour les épaules.
    const mask = canvasOf(width, height);
    const size = face.size * Math.min(width, height);
    const x = face.x * width;
    const y = face.y * height;
    const oval = (cy: number, rx: number, ry: number) => {
      const context = mask.context;
      context.save();
      context.translate(x, cy);
      context.scale(rx, ry);
      const soft = context.createRadialGradient(0, 0, 0.82, 0, 0, 1.15);
      soft.addColorStop(0, 'rgba(0,0,0,1)');
      soft.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = soft;
      context.fillRect(-1.2, -1.2, 2.4, 2.4);
      context.restore();
    };
    oval(y - size * 0.05, size * 0.56, size * 0.88);
    oval(y + size * 1.5, size * 1.15, size * 0.95);

    sharp.context.globalCompositeOperation = 'destination-in';
    sharp.context.drawImage(mask.canvas, 0, 0);

    const result = canvasOf(width, height);
    result.context.drawImage(blurred, 0, 0);
    result.context.drawImage(sharp.canvas, 0, 0);
    return await new Promise((resolve) => result.canvas.toBlob((out) => resolve(out || blob), 'image/jpeg', 0.88));
  } catch {
    return blob;
  }
}
