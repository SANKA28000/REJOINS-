// Vérifie qu'un visage est visible sur la photo, directement sur le téléphone
// (aucune image n'est envoyée à un service extérieur).
//
// Détection adaptée de pico.js et de son modèle « facefinder »
// (https://github.com/nenadmarkus/picojs et https://github.com/nenadmarkus/pico),
// licence MIT, Copyright (c) 2013 Nenad Markus.
// The above copyright notice is kept; the software is provided "AS IS",
// without warranty of any kind.

type Cascade = { depth: number; trees: number; codes: Int8Array; preds: Float32Array; thresholds: Float32Array };

const SIZE = 400; // taille d'analyse
const MIN_SCORE = 8; // en dessous, on considère qu'il n'y a pas de visage
const ANGLES = [0, 15, -15, 25, -25]; // tête penchée

let cascadePromise: Promise<Cascade> | null = null;

async function loadCascade(): Promise<Cascade> {
  const response = await fetch('/facefinder');
  if (!response.ok) throw new Error('cascade');
  const buffer = await response.arrayBuffer();
  const view = new DataView(buffer);
  const depth = view.getInt32(8, true);
  const trees = view.getInt32(12, true);
  const leaves = 1 << depth;
  if (depth !== 6 || buffer.byteLength !== 16 + trees * (leaves * 8)) throw new Error('cascade');

  const codes = new Int8Array(trees * leaves * 4);
  const preds = new Float32Array(trees * leaves);
  const thresholds = new Float32Array(trees);
  let p = 16;
  for (let t = 0; t < trees; t++) {
    codes.set(new Int8Array(buffer, p, leaves * 4 - 4), t * leaves * 4 + 4);
    p += leaves * 4 - 4;
    for (let i = 0; i < leaves; i++, p += 4) preds[t * leaves + i] = view.getFloat32(p, true);
    thresholds[t] = view.getFloat32(p, true);
    p += 4;
  }
  return { depth, trees, codes, preds, thresholds };
}

function classify(k: Cascade, r: number, c: number, s: number, pixels: Uint8Array, width: number) {
  r *= 256;
  c *= 256;
  const leaves = 1 << k.depth;
  let root = 0;
  let score = 0;
  for (let t = 0; t < k.trees; t++) {
    let idx = 1;
    for (let d = 0; d < k.depth; d++) {
      const n = root + 4 * idx;
      const a = pixels[((r + k.codes[n] * s) >> 8) * width + ((c + k.codes[n + 1] * s) >> 8)];
      const b = pixels[((r + k.codes[n + 2] * s) >> 8) * width + ((c + k.codes[n + 3] * s) >> 8)];
      idx = 2 * idx + (a <= b ? 1 : 0);
    }
    score += k.preds[leaves * t + idx - leaves];
    if (score <= k.thresholds[t]) return -1;
    root += 4 * leaves;
  }
  return score - k.thresholds[k.trees - 1];
}

// Position du visage, en proportion de la photo (size : par rapport au petit côté).
export type Face = { x: number; y: number; size: number };

// Renvoie le visage si un visage assez grand, entier et au centre de l'image est trouvé.
function findFace(k: Cascade, pixels: Uint8Array, width: number, height: number): Face | null {
  const found: number[][] = [];
  const max = Math.min(width, height);
  for (let s = Math.round(max * 0.15); s <= max; s *= 1.05) {
    const step = Math.max(0.05 * s, 1) >> 0;
    const offset = (s / 2 + 1) >> 0;
    for (let r = offset; r <= height - offset; r += step) {
      for (let c = offset; c <= width - offset; c += step) {
        const q = classify(k, r, c, s, pixels, width);
        if (q > 0) found.push([r, c, s, q]);
      }
    }
  }
  found.sort((a, b) => b[3] - a[3]);

  const used = new Array(found.length).fill(false);
  for (let i = 0; i < found.length; i++) {
    if (used[i]) continue;
    const [r1, c1, s1] = found[i];
    let total = 0;
    let count = 0;
    let row = 0;
    let col = 0;
    let size = 0;
    for (let j = i; j < found.length; j++) {
      const [r2, c2, s2, q2] = found[j];
      const h = Math.max(0, Math.min(r1 + s1 / 2, r2 + s2 / 2) - Math.max(r1 - s1 / 2, r2 - s2 / 2));
      const w = Math.max(0, Math.min(c1 + s1 / 2, c2 + s2 / 2) - Math.max(c1 - s1 / 2, c2 - s2 / 2));
      if ((h * w) / (s1 * s1 + s2 * s2 - h * w) > 0.2) {
        used[j] = true;
        total += q2;
        row += r2;
        col += c2;
        size += s2;
        count++;
      }
    }
    if (total >= MIN_SCORE) {
      const y = row / count / height;
      const x = col / count / width;
      // Sur une photo carrée : au moins un tiers de la largeur, ni coupé ni sur un bord.
      if (size / count >= 0.33 * max && x > 0.3 && x < 0.7 && y > 0.25 && y < 0.68) return { x, y, size: size / count / max };
    }
  }
  return null;
}

// Niveaux de gris, avec en option un contraste renforcé pour les photos sombres.
function grayPixels(data: Uint8ClampedArray, equalize: boolean) {
  const gray = new Uint8Array(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (data[4 * i] * 299 + data[4 * i + 1] * 587 + data[4 * i + 2] * 114) / 1000;
  }
  if (!equalize) return gray;
  const counts = new Array(256).fill(0);
  gray.forEach((v) => counts[v]++);
  let sum = 0;
  const map = counts.map((n) => {
    sum += n;
    return Math.round((255 * sum) / gray.length);
  });
  return gray.map((v) => map[v]);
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

// null : aucun visage. 'unknown' : l'analyse n'a pas pu se faire (réseau, vieux
// téléphone), la photo est alors acceptée telle quelle.
export async function locateFace(blob: Blob): Promise<Face | null | 'unknown'> {
  if (typeof document === 'undefined') return 'unknown';
  try {
    cascadePromise = cascadePromise || loadCascade();
    const cascade = await cascadePromise;
    const image = await loadImage(blob);
    const scale = Math.min(1, SIZE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context || !width || !height) return 'unknown';

    for (const angle of ANGLES) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = '#808080';
      context.fillRect(0, 0, width, height);
      context.translate(width / 2, height / 2);
      context.rotate((angle * Math.PI) / 180);
      context.drawImage(image, -width / 2, -height / 2, width, height);
      const { data } = context.getImageData(0, 0, width, height);
      for (const equalize of [false, true]) {
        // Laisse l'écran se mettre à jour entre deux essais.
        await new Promise((done) => setTimeout(done, 0));
        const face = findFace(cascade, grayPixels(data, equalize), width, height);
        if (face) {
          // Le visage a été trouvé sur l'image tournée : on revient à la photo d'origine.
          const turn = (-angle * Math.PI) / 180;
          const dx = (face.x - 0.5) * width;
          const dy = (face.y - 0.5) * height;
          return {
            x: 0.5 + (dx * Math.cos(turn) - dy * Math.sin(turn)) / width,
            y: 0.5 + (dx * Math.sin(turn) + dy * Math.cos(turn)) / height,
            size: face.size,
          };
        }
      }
    }
    return null;
  } catch {
    cascadePromise = null;
    return 'unknown';
  }
}
