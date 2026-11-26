/**
 * Mask and Image Utilities for Canvas, Inpainting, and Img2Img
 */

export function dataURLtoBlob(dataUrl) {
  try {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  } catch (err) {
    console.error('dataURLtoBlob failed:', err);
    return null;
  }
}

/**
 * Converts a Blob or base64 DataURL into a plain byte array (Array of integers 0-255).
 * Required by Cloudflare Workers AI and raw binary JSON endpoints.
 */
export async function toByteArray(dataOrBlob) {
  if (!dataOrBlob) return null;
  if (dataOrBlob instanceof Blob) {
    const ab = await dataOrBlob.arrayBuffer();
    return Array.from(new Uint8Array(ab));
  }
  if (typeof dataOrBlob === 'string') {
    if (dataOrBlob.startsWith('data:')) {
      const arr = dataOrBlob.split(',');
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return Array.from(u8arr);
    }
    const res = await fetch(dataOrBlob);
    const blob = await res.blob();
    const ab = await blob.arrayBuffer();
    return Array.from(new Uint8Array(ab));
  }
  return null;
}

export function optimizeImageForImg2Img(dataUrl, callback) {
  const img = new Image();
  img.onload = () => {
    const TARGET = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = TARGET;
    canvas.height = TARGET;
    const ctx = canvas.getContext('2d');

    // Fill background (transparent/neutral)
    ctx.clearRect(0, 0, TARGET, TARGET);

    // Maintain aspect ratio centered in 1024x1024 square
    const scale = Math.min(TARGET / (img.width || 1), TARGET / (img.height || 1));
    const nw = Math.max(1, Math.round(img.width * scale));
    const nh = Math.max(1, Math.round(img.height * scale));
    const nx = Math.round((TARGET - nw) / 2);
    const ny = Math.round((TARGET - nh) / 2);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, nx, ny, nw, nh);

    const optimizedDataUrl = canvas.toDataURL('image/png', 0.95);
    canvas.toBlob((blob) => {
      callback(optimizedDataUrl, blob);
    }, 'image/png', 0.95);
  };
  img.onerror = () => {
    callback(dataUrl, dataURLtoBlob(dataUrl));
  };
  img.src = dataUrl;
}

export function exportMasks(maskCanvas, maskTarget = 'modify', callback) {
  if (!maskCanvas) {
    callback(null, null);
    return;
  }
  const w = maskCanvas.width;
  const h = maskCanvas.height;
  const ctx = maskCanvas.getContext('2d');
  const srcData = ctx.getImageData(0, 0, w, h).data;

  // 1. Black & White mask (white = edit, black = keep)
  const bwCanvas = document.createElement('canvas');
  bwCanvas.width = w;
  bwCanvas.height = h;
  const bwCtx = bwCanvas.getContext('2d');
  const bwImgData = bwCtx.createImageData(w, h);
  const bwPixels = bwImgData.data;

  // 2. OpenAI transparent mask (transparent alpha 0 = edit, opaque alpha 255 = keep)
  const oaiCanvas = document.createElement('canvas');
  oaiCanvas.width = w;
  oaiCanvas.height = h;
  const oaiCtx = oaiCanvas.getContext('2d');
  const oaiImgData = oaiCtx.createImageData(w, h);
  const oaiPixels = oaiImgData.data;

  const targetModify = (maskTarget === 'modify');

  for (let i = 0; i < srcData.length; i += 4) {
    const isDrawn = srcData[i + 3] > 20;
    const shouldEdit = targetModify ? isDrawn : !isDrawn;

    if (shouldEdit) {
      // Edit area
      bwPixels[i] = 255;
      bwPixels[i + 1] = 255;
      bwPixels[i + 2] = 255;
      bwPixels[i + 3] = 255;

      oaiPixels[i] = 0;
      oaiPixels[i + 1] = 0;
      oaiPixels[i + 2] = 0;
      oaiPixels[i + 3] = 0;
    } else {
      // Keep area
      bwPixels[i] = 0;
      bwPixels[i + 1] = 0;
      bwPixels[i + 2] = 0;
      bwPixels[i + 3] = 255;

      oaiPixels[i] = 255;
      oaiPixels[i + 1] = 255;
      oaiPixels[i + 2] = 255;
      oaiPixels[i + 3] = 255;
    }
  }

  bwCtx.putImageData(bwImgData, 0, 0);
  oaiCtx.putImageData(oaiImgData, 0, 0);

  const bwDataUrl = bwCanvas.toDataURL('image/png');
  oaiCanvas.toBlob((oaiBlob) => {
    callback(oaiBlob, bwDataUrl);
  }, 'image/png');
}

/**
 * Creates a dithered anchor mask for DALL-E 2 img2img when no manual mask was drawn.
 * Preserves anchor pixels from the reference image according to (1 - strength),
 * forcing DALL-E 2 to respect the composition, face, and colors of the original image.
 */
export function createImg2ImgDitherMask(strength = 0.65) {
  if (typeof document === 'undefined') return Promise.resolve(null);
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const imgData = ctx.createImageData(1024, 1024);
  const data = imgData.data;

  // 4x4 Bayer Matrix
  const bayer = [
    [  0/16,  8/16,  2/16, 10/16 ],
    [ 12/16,  4/16, 14/16,  6/16 ],
    [  3/16, 11/16,  1/16,  9/16 ],
    [ 15/16,  7/16, 13/16,  5/16 ]
  ];

  const clamped = Math.max(0.15, Math.min(0.85, strength));

  let ptr = 0;
  for (let y = 0; y < 1024; y++) {
    const by = y % 4;
    for (let x = 0; x < 1024; x++) {
      const bx = x % 4;
      const threshold = bayer[by][bx];
      // alpha 0 = edit/repaint; alpha 255 = keep original image pixel
      const isEdit = threshold < clamped;
      data[ptr] = 0;
      data[ptr + 1] = 0;
      data[ptr + 2] = 0;
      data[ptr + 3] = isEdit ? 0 : 255;
      ptr += 4;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return new Promise(res => c.toBlob(res, 'image/png'));
}

/**
 * Creates an intelligent clothing-area auto-mask for Clothes Swap when no manual mask was drawn.
 * Preserves the person's head, face, hair, and background (opaque = keep),
 * while marking the body/torso/garment area (transparent = edit) to be replaced with the new clothes.
 */
export function createClothesSwapAutoMask(width = 1024, height = 1024) {
  if (typeof document === 'undefined') return Promise.resolve({ maskBlob: null, maskDataUrl: null });
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  // Fill with opaque white (keep head, face, hair, background)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Clear the clothing/body zone (transparent in OpenAI edits = edit/replace area)
  // Keeps top 22% (head/face) and bottom 12% untouched
  const startY = Math.round(height * 0.22);
  const endY = Math.round(height * 0.88);
  const startX = Math.round(width * 0.10);
  const bodyWidth = Math.round(width * 0.80);
  ctx.clearRect(startX, startY, bodyWidth, endY - startY);

  // B&W mask for SDXL (white = edit, black = keep)
  const bwCanvas = document.createElement('canvas');
  bwCanvas.width = width;
  bwCanvas.height = height;
  const bwCtx = bwCanvas.getContext('2d');
  bwCtx.fillStyle = '#000000';
  bwCtx.fillRect(0, 0, width, height);
  bwCtx.fillStyle = '#ffffff';
  bwCtx.fillRect(startX, startY, bodyWidth, endY - startY);

  const bwDataUrl = bwCanvas.toDataURL('image/png');
  return new Promise(res => {
    c.toBlob(blob => {
      res({ maskBlob: blob, maskDataUrl: bwDataUrl });
    }, 'image/png');
  });
}

/**
 * Fast detection of non-transparent mask pixels in an ImageData structure.
 */
export function checkHasMaskPixels(imageData) {
  if (!imageData || !imageData.data) return false;
  const data = imageData.data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 10) return true;
  }
  return false;
}

/**
 * Manages an Undo / Redo history stack for canvas drawing and modifications.
 */
export class CanvasHistoryManager {
  constructor(maxSteps = 30) {
    this.maxSteps = maxSteps;
    this.undoStack = [];
    this.redoStack = [];
  }

  push(snapshot) {
    if (!snapshot) return;
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(currentSnapshot) {
    if (!this.canUndo) return null;
    if (currentSnapshot) {
      this.redoStack.push(currentSnapshot);
    }
    return this.undoStack.pop();
  }

  redo(currentSnapshot) {
    if (!this.canRedo) return null;
    if (currentSnapshot) {
      this.undoStack.push(currentSnapshot);
    }
    return this.redoStack.pop();
  }

  get canUndo() {
    return this.undoStack.length > 0;
  }

  get canRedo() {
    return this.redoStack.length > 0;
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }
}

/**
 * Steps backward or forward in the image history array.
 * Note: Index 0 is the newest image, index (length - 1) is the oldest.
 */
export function stepImageHistory(history, currentId, direction = 'back') {
  if (!Array.isArray(history) || history.length === 0) return null;
  const idx = history.findIndex(item => item && item.id === currentId);
  if (idx === -1) {
    return direction === 'forward' ? history[0] : null;
  }
  if (direction === 'back') {
    return idx < history.length - 1 ? history[idx + 1] : null;
  }
  if (direction === 'forward') {
    return idx > 0 ? history[idx - 1] : null;
  }
  return null;
}

