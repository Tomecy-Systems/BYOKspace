/**
 * Utilities for reading, resizing, and extracting image attachments
 * from file inputs and clipboard paste events.
 */

/**
 * Reads an image File/Blob as a Data URL, optionally downscaling if either
 * dimension exceeds `maxDimension` to keep API payloads compact.
 * @param {File|Blob} file
 * @param {number} maxDimension
 * @returns {Promise<string>}
 */
export function readImageFileAsDataUrl(file, maxDimension = 2048) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Not an image file'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid image data'));
        return;
      }

      // Skip canvas resize for SVGs or small files (< 512 KB)
      if (file.type === 'image/svg+xml' || file.size < 512 * 1024) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(maxDimension / width, maxDimension / height);
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.9));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts image File objects from a ClipboardEvent's clipboardData.
 * @param {DataTransfer} clipboardData
 * @returns {File[]}
 */
export function extractClipboardImages(clipboardData) {
  if (!clipboardData) return [];
  const files = [];
  if (clipboardData.items) {
    for (let i = 0; i < clipboardData.items.length; i++) {
      const item = clipboardData.items[i];
      if (item.kind === 'file' && item.type?.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
  }
  if (files.length === 0 && clipboardData.files) {
    for (let i = 0; i < clipboardData.files.length; i++) {
      const f = clipboardData.files[i];
      if (f && f.type?.startsWith('image/')) {
        files.push(f);
      }
    }
  }
  return files;
}
