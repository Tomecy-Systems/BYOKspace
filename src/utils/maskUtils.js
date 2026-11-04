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

export function optimizeImageForImg2Img(dataUrl, callback) {
  const img = new Image();
  img.onload = () => {
    const MAX_DIM = 1024;
    let width = img.width;
    let height = img.height;

    if (width > MAX_DIM || height > MAX_DIM) {
      if (width > height) {
        height = Math.round((height * MAX_DIM) / width);
        width = MAX_DIM;
      } else {
        width = Math.round((width * MAX_DIM) / height);
        height = MAX_DIM;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    const optimizedDataUrl = canvas.toDataURL('image/png', 0.92);
    canvas.toBlob((blob) => {
      callback(optimizedDataUrl, blob);
    }, 'image/png', 0.92);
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
