/**
 * videoService.js - Multi-Modal Video Generation Service für Byokspace
 * Unterstützt Text-to-Video, Image-to-Video, Task-Polling (Kie.ai, Luma, Kling, Runway, Fal.ai) & IndexedDB
 */

import { t as i18nT } from '../i18n/index.js';
import { uploadKieBase64Image } from './api.js';

const VIDEO_DB_NAME = 'Byokspace_VideoDB_v1';
const LEGACY_VIDEO_DB_NAME = 'Mosaicoder_VideoDB_v1';
const VIDEO_DB_VERSION = 1;
const STORE_VIDEOS = 'generated_videos';

export const COMPATIBLE_VIDEO_MODELS = [
  // Offizielle Kie.ai Text-to-Video Modelle
  { id: 'kling-3.0/video', name: 'Kling 3.0 Video (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.klingDesc'); } },
  { id: 'wan/3-0-video-prime', name: 'Wan 3.0 Video Prime (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5], get desc() { return i18nT('services.video.models.wanDesc'); } },
  { id: 'hailuo/02-text-to-video-standard', name: 'Hailuo 02 MiniMax Video (Kie.ai)', provider: 'kie', minDuration: 6, maxDuration: 6, defaultDuration: 6, stepDuration: 1, allowedDurations: [6], get desc() { return i18nT('services.video.models.hailuoDesc'); } },
  { id: 'bytedance/seedance-2-5-flash', name: 'ByteDance Seedance 2.5 Flash (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return 'ByteDance High Consistency Video'; } },
  { id: 'sora-turbo', name: 'OpenAI Sora Turbo', provider: 'openai', minDuration: 5, maxDuration: 20, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10, 15, 20], get desc() { return i18nT('services.video.models.soraDesc'); } },
  
  // Offizielle Kie.ai Image-to-Video Modelle
  { id: 'kling-2.6/image-to-video', name: 'Kling 2.6 Image-to-Video (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.klingDesc'); } },
  { id: 'kling/v2-1-pro', name: 'Kling 2.1 Pro Image-to-Video (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.klingDesc'); } },
  { id: 'hailuo/02-image-to-video-standard', name: 'Hailuo 02 Image-to-Video (Kie.ai)', provider: 'kie', minDuration: 6, maxDuration: 10, defaultDuration: 6, stepDuration: 4, allowedDurations: [6, 10], get desc() { return i18nT('services.video.models.hailuoDesc'); } },
  { id: 'wan/2-6-flash-image-to-video', name: 'Wan 2.6 Flash Image-to-Video (Kie.ai)', provider: 'kie', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5], get desc() { return i18nT('services.video.models.wanDesc'); } },
  
  // Kompatibilitäts-Aliase (werden automatisch auf die offiziellen IDs geroutet)
  { id: 'kling-1.5', name: 'Kling 1.5 Video (Legacy Alias)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.klingDesc'); } },
  { id: 'wan-2.1-t2v', name: 'Wan 2.1 Video (Legacy Alias)', provider: 'kie', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5], get desc() { return i18nT('services.video.models.wanDesc'); } },
  { id: 'hailuo-video', name: 'Hailuo MiniMax Video (Legacy Alias)', provider: 'kie', minDuration: 6, maxDuration: 6, defaultDuration: 6, stepDuration: 1, allowedDurations: [6], get desc() { return i18nT('services.video.models.hailuoDesc'); } },
  { id: 'runway-gen3', name: 'Runway Gen-3 Alpha (Legacy Alias)', provider: 'kie', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.runwayDesc'); } },
  { id: 'luma-dream-machine', name: 'Luma Dream Machine (Legacy Alias)', provider: 'kie', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5], get desc() { return i18nT('services.video.models.lumaDesc'); } }
];

export const VIDEO_STYLES = [
  { id: 'none', label: 'Kein Preset (Ohne Stil)', icon: '🚫', promptSuffix: '' },
  { id: 'cinematic', label: 'Cinematic Movie', icon: '🎬', promptSuffix: ', cinematic lighting, 8k, photorealistic, 35mm lens, depth of field' },
  { id: 'anime', label: 'Anime & Makoto Shinkai', icon: '✨', promptSuffix: ', high quality anime style, vibrant sky, detailed cel shading, 4k' },
  { id: 'photoreal', label: 'Ultra Photoreal', icon: '📷', promptSuffix: ', hyperrealistic, shot on RED camera, natural soft sunlight, masterpiece' },
  { id: 'cyberpunk', label: 'Cyberpunk Sci-Fi', icon: '🏙️', promptSuffix: ', neon reflections, rainy streets, futuristic atmosphere, raytraced' },
  { id: 'nature', label: 'Nature Documentary', icon: '🌿', promptSuffix: ', National Geographic style, telephoto macro lens, ultra crisp detail' },
  { id: 'retro', label: 'Retro 80s VHS', icon: '📼', promptSuffix: ', 1980s VHS tape aesthetic, analog glitch, vintage color grade, nostalgic' }
];

export function getModelDurationLimits(modelId, modelObj = null) {
  if (modelObj?.allowedDurations && Array.isArray(modelObj.allowedDurations) && modelObj.allowedDurations.length > 0) {
    const sorted = [...modelObj.allowedDurations].sort((a, b) => a - b);
    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      step: modelObj.stepDuration || modelObj.step || (sorted.length > 1 ? sorted[1] - sorted[0] : 1),
      default: modelObj.defaultDuration || sorted[0],
      allowed: sorted
    };
  }
  if (modelObj?.minDuration && modelObj?.maxDuration) {
    return {
      min: Number(modelObj.minDuration),
      max: Number(modelObj.maxDuration),
      step: Number(modelObj.stepDuration || modelObj.step || 1),
      default: Number(modelObj.defaultDuration || modelObj.minDuration),
      allowed: Array.isArray(modelObj.allowedDurations) ? modelObj.allowedDurations : null
    };
  }

  const id = (modelId || modelObj?.id || '').toLowerCase();

  if (id.includes('kling')) {
    return { min: 5, max: 10, step: 5, default: 5, allowed: [5, 10] };
  }
  if (id.includes('runway')) {
    return { min: 5, max: 10, step: 5, default: 5, allowed: [5, 10] };
  }
  if (id.includes('sora')) {
    return { min: 5, max: 20, step: 5, default: 5, allowed: [5, 10, 15, 20] };
  }
  if (id.includes('hailuo') || id.includes('minimax')) {
    return { min: 6, max: 6, step: 1, default: 6, allowed: [6] };
  }
  if (id.includes('wan')) {
    return { min: 5, max: 5, step: 1, default: 5, allowed: [5] };
  }
  if (id.includes('luma')) {
    return { min: 5, max: 5, step: 1, default: 5, allowed: [5] };
  }
  if (id.includes('pika')) {
    return { min: 3, max: 10, step: 1, default: 5, allowed: null };
  }
  if (id.includes('cogvideo')) {
    return { min: 6, max: 6, step: 1, default: 6, allowed: [6] };
  }

  return { min: 5, max: 10, step: 1, default: 5, allowed: [5, 10] };
}

export const VIDEO_ASPECT_RATIOS = [
  { id: '16:9', label: '16:9 Landscape', get desc() { return i18nT('services.video.aspectRatios.landscapeDesc'); }, width: 1280, height: 720 },
  { id: '9:16', label: '9:16 Portrait', get desc() { return i18nT('services.video.aspectRatios.portraitDesc'); }, width: 720, height: 1280 },
  { id: '1:1', label: '1:1 Square', get desc() { return i18nT('services.video.aspectRatios.squareDesc'); }, width: 1024, height: 1024 }
];

// ==========================================
// 1. IndexedDB Datenbank für Video-Verlauf
// ==========================================

let videoDbPromise = null;

function getVideoDB() {
  if (videoDbPromise) return videoDbPromise;

  videoDbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error(i18nT('services.video.indexedDbUnsupported')));
      return;
    }

    const req = window.indexedDB.open(VIDEO_DB_NAME, VIDEO_DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        const store = db.createObjectStore(STORE_VIDEOS, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      console.error('[videoService] IndexedDB Fehler:', req.error);
      reject(req.error);
    };
  });

  return videoDbPromise;
}

export async function saveVideoToDB(videoItem) {
  try {
    const db = await getVideoDB();
    const itemToSave = {
      id: videoItem.id || `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      prompt: videoItem.prompt || '',
      negativePrompt: videoItem.negativePrompt || '',
      model: videoItem.model || 'kling-1.5',
      aspectRatio: videoItem.aspectRatio || '16:9',
      duration: videoItem.duration || 5,
      cfgScale: videoItem.cfgScale !== undefined ? videoItem.cfgScale : 0.5,
      motion: videoItem.motion !== undefined ? videoItem.motion : 5,
      videoUrl: videoItem.videoUrl || null,
      videoBlob: videoItem.videoBlob || null,
      referenceImageUrl: videoItem.referenceImageUrl || null,
      createdAt: videoItem.createdAt || Date.now()
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      const req = store.put(itemToSave);
      req.onsuccess = () => resolve(itemToSave);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('saveVideoToDB Fehler:', err);
    return null;
  }
}

export async function getStoredVideos() {
  try {
    const db = await getVideoDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const store = tx.objectStore(STORE_VIDEOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        const withUrls = list.map(item => ({
          ...item,
          videoUrl: item.videoBlob ? URL.createObjectURL(item.videoBlob) : item.videoUrl || null
        })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(withUrls);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('getStoredVideos Warnung:', err);
    return [];
  }
}

export async function deleteVideoFromDB(id) {
  try {
    const db = await getVideoDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('deleteVideoFromDB Fehler:', err);
    return false;
  }
}

// ==========================================
// 2. Verfügbare Modelle für Endpunkte ermitteln
// ==========================================

export function extractModelMetadataStrings(modelId, modelObj = null) {
  const parts = [];
  if (typeof modelId === 'string' && modelId) parts.push(modelId);
  if (modelObj && typeof modelObj === 'object') {
    if (modelObj.id) parts.push(modelObj.id);
    if (modelObj.name) parts.push(modelObj.name);
    if (modelObj.label) parts.push(modelObj.label);
    if (modelObj.desc) parts.push(modelObj.desc);
    if (modelObj.description) parts.push(modelObj.description);
    if (modelObj.task) parts.push(modelObj.task);
    if (modelObj.task_type) parts.push(modelObj.task_type);
    if (modelObj.category) parts.push(modelObj.category);
    if (Array.isArray(modelObj.capabilities)) parts.push(...modelObj.capabilities.map(String));
    if (Array.isArray(modelObj.tasks)) parts.push(...modelObj.tasks.map(String));
    if (Array.isArray(modelObj.modes)) parts.push(...modelObj.modes.map(String));
    if (Array.isArray(modelObj.tags)) parts.push(...modelObj.tags.map(String));
    if (Array.isArray(modelObj.inputs)) parts.push(...modelObj.inputs.map(String));
    if (Array.isArray(modelObj.input_modalities)) parts.push(...modelObj.input_modalities.map(String));
  }
  return parts.join(' ').toLowerCase();
}

/**
 * Ermittelt, ob ein Modell ein reines Image-to-Video Modell ist
 * (erfordert zwingend ein Quellbild, z.B. Kling 2.1 Pro, Wan I2V, SVD)
 */
export function isStrictlyImageToVideo(modelId, modelObj = null) {
  const id = String(modelId || modelObj?.id || '').toLowerCase();
  const text = extractModelMetadataStrings(modelId, modelObj);

  // Bekannte reine I2V-Modelle, die bei reinem Text einen Fehler (z.B. 422 image_url is required) werfen
  const isKnownI2vOnly = (
    id.includes('kling/v2-1-pro') ||
    id.includes('kling-2.1-pro') ||
    id.includes('v2-1-pro') ||
    id.includes('kling/v2-0-pro') ||
    id.includes('kling-2.0-pro') ||
    id.includes('-i2v') ||
    id.includes('_i2v') ||
    id.includes('/i2v') ||
    id.endsWith('i2v')
  );
  if (isKnownI2vOnly) return true;

  const hasT2vExplicit = /\b(t2v|text-to-video|text2video|txt2vid|text-zu-video)\b/.test(text) ||
    id.includes('t2v') || id.includes('text-to-video') || id.includes('text2video');
  const hasI2vExplicit = /\b(i2v|image-to-video|image2video|img2vid|img2video|image_to_video|bild-zu-video|bild zu video|foto-zu-video|photo-to-video|svd|stable-video-diffusion|animatediff|liveportrait)\b/.test(text) ||
    id.includes('i2v') || id.includes('image-to-video') || id.includes('image2video') || id.includes('img2vid') || id.includes('svd');

  if (hasI2vExplicit && !hasT2vExplicit) {
    return true;
  }

  return false;
}

/**
 * Ermittelt, ob ein Modell ein reines Text-to-Video Modell ist
 * (unterstützt keine Bild-Eingabe, z.B. Sora Turbo, Wan T2V, CogVideoX)
 */
export function isStrictlyTextToVideo(modelId, modelObj = null) {
  const id = String(modelId || modelObj?.id || '').toLowerCase();
  const text = extractModelMetadataStrings(modelId, modelObj);

  if (
    id.includes('sora') ||
    id.includes('wan-2.1-t2v') ||
    id.includes('wan-t2v') ||
    id.includes('-t2v') ||
    id.includes('_t2v') ||
    id.includes('/t2v') ||
    id.endsWith('t2v') ||
    id.includes('cogvideox-5b') ||
    id.includes('cogvideox-2b') ||
    id.includes('mochi') ||
    id.includes('hunyuan') ||
    id.includes('ltx-video') ||
    id.includes('videocrafter')
  ) {
    if (!id.includes('i2v') && !id.includes('image-to-video')) {
      return true;
    }
  }

  const hasT2vExplicit = /\b(t2v|text-to-video|text2video|txt2vid|text-zu-video)\b/.test(text) ||
    id.includes('t2v') || id.includes('text-to-video');
  const hasI2vExplicit = /\b(i2v|image-to-video|image2video|img2vid|img2video|image_to_video|bild-zu-video|bild zu video|foto-zu-video|photo-to-video|svd|stable-video-diffusion|animatediff|liveportrait)\b/.test(text);

  if (hasT2vExplicit && !hasI2vExplicit) {
    return true;
  }

  return false;
}

/**
 * Prüft, ob ein Modell Text-to-Video unterstützt
 */
export function supportsTextToVideo(modelId, modelObj = null) {
  if (isStrictlyImageToVideo(modelId, modelObj)) {
    return false;
  }
  return true;
}

/**
 * Prüft, ob ein Modell Image-to-Video unterstützt
 */
export function supportsImageToVideo(modelId, modelObj = null) {
  if (isStrictlyTextToVideo(modelId, modelObj)) {
    return false;
  }

  if (isStrictlyImageToVideo(modelId, modelObj)) {
    return true;
  }

  const id = String(modelId || modelObj?.id || '').toLowerCase();
  const text = extractModelMetadataStrings(modelId, modelObj);

  // Bekannte Architekturen mit Image-Conditioning
  return (
    id.includes('kling') ||
    id.includes('runway') ||
    id.includes('luma') ||
    id.includes('hailuo') ||
    id.includes('minimax') ||
    id.includes('pika') ||
    id.includes('vidu') ||
    id.includes('pixverse') ||
    id.includes('animate') ||
    id.includes('svd') ||
    /\b(i2v|image-to-video|img2video|img2vid|image2video|image_to_video|animate|motion|start-frame|source-image)\b/.test(text)
  );
}

// Kompatibilitäts-Aliase
export const isImageToVideoModel = (modelId, modelObj = null) => isStrictlyImageToVideo(modelId, modelObj);
export const isTextToVideoModel = (modelId, modelObj = null) => supportsTextToVideo(modelId, modelObj);

export const PROVIDER_VIDEO_TEMPLATES = {
  openai: [
    { id: 'sora-turbo', name: 'OpenAI Sora Turbo', provider: 'openai', minDuration: 5, maxDuration: 20, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10, 15, 20], get desc() { return i18nT('services.video.models.soraDesc'); } },
    { id: 'sora', name: 'OpenAI Sora', provider: 'openai', minDuration: 5, maxDuration: 20, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10, 15, 20], get desc() { return i18nT('services.video.models.soraDesc'); } }
  ],
  gemini: [
    { id: 'veo-2.0-generate-001', name: 'Google Veo 2 (HQ)', provider: 'gemini', minDuration: 5, maxDuration: 8, defaultDuration: 5, stepDuration: 1, allowedDurations: [5, 6, 7, 8], get desc() { return 'Google Veo 2 High Definition'; } },
    { id: 'veo-2', name: 'Google Veo 2 Turbo', provider: 'gemini', minDuration: 5, maxDuration: 8, defaultDuration: 5, stepDuration: 1, allowedDurations: [5, 6, 7, 8], get desc() { return 'Google Veo 2 Fast Generation'; } }
  ],
  runway: [
    { id: 'runway-gen3', name: 'Runway Gen-3 Alpha (Cinematic)', provider: 'runway', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return i18nT('services.video.models.runwayDesc'); } },
    { id: 'runway-gen3-turbo', name: 'Runway Gen-3 Alpha Turbo', provider: 'runway', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10], get desc() { return 'Fast High-Speed Video'; } },
    { id: 'runway-gen2', name: 'Runway Gen-2 Image-to-Video', provider: 'runway', minDuration: 4, maxDuration: 8, defaultDuration: 4, stepDuration: 4, allowedDurations: [4, 8], get desc() { return 'Classic Image Animation'; } }
  ],
  luma: [
    { id: 'luma-dream-machine', name: 'Luma Dream Machine', provider: 'luma', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5], get desc() { return i18nT('services.video.models.lumaDesc'); } },
    { id: 'luma-ray', name: 'Luma Ray 2', provider: 'luma', minDuration: 5, maxDuration: 9, defaultDuration: 5, stepDuration: 4, allowedDurations: [5, 9], get desc() { return 'Next-Gen Camera Motion'; } }
  ],
  fal: [
    { id: 'fal-ai/kling-video/v1/standard/text-to-video', name: 'Kling 1.5 Video Standard (T2V)', provider: 'fal', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10] },
    { id: 'fal-ai/kling-video/v1/pro/text-to-video', name: 'Kling 1.5 Video Pro (T2V)', provider: 'fal', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10] },
    { id: 'fal-ai/kling-video/v1/standard/image-to-video', name: 'Kling 1.5 Image-to-Video Standard', provider: 'fal', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10] },
    { id: 'fal-ai/kling-video/v1/pro/image-to-video', name: 'Kling 1.5 Image-to-Video Pro', provider: 'fal', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10] },
    { id: 'fal-ai/minimax/video-01', name: 'Hailuo MiniMax Video-01', provider: 'fal', minDuration: 6, maxDuration: 6, defaultDuration: 6, stepDuration: 1, allowedDurations: [6] },
    { id: 'fal-ai/luma-dream-machine', name: 'Luma Dream Machine', provider: 'fal', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5] },
    { id: 'fal-ai/wan-2.1/t2v-14b', name: 'Wan 2.1 Text-to-Video 14B', provider: 'fal', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5] },
    { id: 'fal-ai/wan-2.1/i2v-720p', name: 'Wan 2.1 Image-to-Video 720p', provider: 'fal', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5] },
    { id: 'fal-ai/fast-svd/lcm', name: 'Fast SVD Stable Video Diffusion', provider: 'fal', minDuration: 2, maxDuration: 5, defaultDuration: 4, stepDuration: 1, allowedDurations: [2, 3, 4, 5] }
  ],
  replicate: [
    { id: 'kling-ai/kling-v1.5', name: 'Kling 1.5 Video', provider: 'replicate', minDuration: 5, maxDuration: 10, defaultDuration: 5, stepDuration: 5, allowedDurations: [5, 10] },
    { id: 'minimax/video-01', name: 'Hailuo MiniMax Video-01', provider: 'replicate', minDuration: 6, maxDuration: 6, defaultDuration: 6, stepDuration: 1, allowedDurations: [6] },
    { id: 'wan-video/wan-2.1-t2v-14b', name: 'Wan 2.1 Text-to-Video', provider: 'replicate', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5] },
    { id: 'wan-video/wan-2.1-i2v-720p', name: 'Wan 2.1 Image-to-Video', provider: 'replicate', minDuration: 5, maxDuration: 5, defaultDuration: 5, stepDuration: 1, allowedDurations: [5] },
    { id: 'stability-ai/stable-video-diffusion', name: 'Stable Video Diffusion (SVD)', provider: 'replicate', minDuration: 2, maxDuration: 5, defaultDuration: 4, stepDuration: 1, allowedDurations: [2, 3, 4, 5] }
  ]
};

export function getAvailableVideoModelsForEndpoint(endpoint, dynamicModelsCache = null, mode = 'all') {
  let list = COMPATIBLE_VIDEO_MODELS;

  if (endpoint) {
    const epId = (endpoint.id || '').toLowerCase();
    const epType = (endpoint.type || '').toLowerCase();
    const epUrl = (endpoint.endpoint || '').toLowerCase();
    const isKie = epType === 'kie' || epUrl.includes('kie.ai') || epId === 'kie';

    // 1. Zuerst aus dynamicModelsCache prüfen
    if (isKie && dynamicModelsCache?.['kie']?.videoModels?.length > 0) {
      list = dynamicModelsCache['kie'].videoModels;
    } else if (dynamicModelsCache?.[endpoint.id]?.videoModels?.length > 0) {
      list = dynamicModelsCache[endpoint.id].videoModels;
    } else if (dynamicModelsCache?.[epType]?.videoModels?.length > 0) {
      list = dynamicModelsCache[epType].videoModels;
    } else {
      // 2. Provider-Templates (auch wenn der Provider noch nicht verbunden / kein Key hinterlegt ist)
      if (epId === 'openai' || epUrl.includes('openai.com')) {
        list = PROVIDER_VIDEO_TEMPLATES.openai;
      } else if (epId === 'gemini' || epUrl.includes('googleapis.com')) {
        list = PROVIDER_VIDEO_TEMPLATES.gemini;
      } else if (epId === 'runway' || epUrl.includes('runwayml.com')) {
        list = PROVIDER_VIDEO_TEMPLATES.runway;
      } else if (epId === 'luma' || epUrl.includes('lumalabs.ai')) {
        list = PROVIDER_VIDEO_TEMPLATES.luma;
      } else if (epId === 'fal' || epUrl.includes('fal.ai') || epUrl.includes('fal.run')) {
        list = PROVIDER_VIDEO_TEMPLATES.fal;
      } else if (epId === 'replicate' || epUrl.includes('replicate.com')) {
        list = PROVIDER_VIDEO_TEMPLATES.replicate;
      } else {
        list = COMPATIBLE_VIDEO_MODELS;
      }
    }
  }

  // Text-to-Video Modus: Ausschließlich Modelle, die Text-to-Video können
  if (mode === 'text-to-video' || mode === 't2v') {
    const filtered = list.filter(m => supportsTextToVideo(m.id, m));
    const verifiedT2v = ['kling-1.5', 'runway-gen3', 'luma-dream-machine', 'hailuo-video', 'wan-2.1-t2v', 'sora-turbo', 'veo-2.0-generate-001'];
    const result = filtered.length > 0 ? filtered : COMPATIBLE_VIDEO_MODELS.filter(m => supportsTextToVideo(m.id, m));
    return [...result].sort((a, b) => {
      const aIdx = verifiedT2v.indexOf(a.id);
      const bIdx = verifiedT2v.indexOf(b.id);
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return 0;
    });
  }

  // Image-to-Video Modus: Ausschließlich Modelle, die Image-to-Video können
  if (mode === 'image-to-video' || mode === 'i2v') {
    const filtered = list.filter(m => supportsImageToVideo(m.id, m));
    const verifiedI2v = ['kling/v2-1-pro', 'kling-1.5', 'wan-2.1-i2v', 'runway-gen3', 'hailuo-video', 'luma-dream-machine', 'veo-2.0-generate-001'];
    const result = filtered.length > 0 ? filtered : COMPATIBLE_VIDEO_MODELS.filter(m => supportsImageToVideo(m.id, m));
    return [...result].sort((a, b) => {
      const aIdx = verifiedI2v.indexOf(a.id);
      const bIdx = verifiedI2v.indexOf(b.id);
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      const aStrict = isStrictlyImageToVideo(a.id, a);
      const bStrict = isStrictlyImageToVideo(b.id, b);
      if (aStrict && !bStrict) return -1;
      if (!aStrict && bStrict) return 1;
      return 0;
    });
  }

  return list;
}

export function resolveKieVideoModel(model, isImageToVideo = false) {
  const m = String(model || '').toLowerCase().trim();

  // If already an official Kie.ai path/slug, keep it
  if (
    m === 'kling-3.0/video' ||
    m === 'kling-4-0' ||
    m === 'kling-2.6/image-to-video' ||
    m === 'kling-2.6/motion-control' ||
    m === 'kling/v2-1-pro' ||
    m === 'hailuo/02-text-to-video-standard' ||
    m === 'hailuo/02-text-to-video-pro' ||
    m === 'hailuo/02-image-to-video-standard' ||
    m === 'hailuo/02-image-to-video-pro' ||
    m === 'wan/3-0-video-prime' ||
    m === 'wan/2-6-flash-image-to-video' ||
    m === 'wan/2-7-videoedit' ||
    m === 'wan/2-7-r2v' ||
    m === 'bytedance/seedance-2-5-flash'
  ) {
    return model;
  }

  // Legacy & friendly aliases mapped to real official Kie.ai endpoints
  if (m === 'kling-1.5' || m === 'kling-1-5' || m === 'kling') {
    return isImageToVideo ? 'kling-2.6/image-to-video' : 'kling-3.0/video';
  }
  if (m === 'wan-2.1-t2v' || m === 'wan-2.1-video' || m === 'wan-2.1' || m === 'wan') {
    return isImageToVideo ? 'wan/2-6-flash-image-to-video' : 'wan/3-0-video-prime';
  }
  if (m === 'wan-2.1-i2v') {
    return 'wan/2-6-flash-image-to-video';
  }
  if (m === 'hailuo-video' || m.includes('hailuo') || m.includes('minimax')) {
    return isImageToVideo ? 'hailuo/02-image-to-video-standard' : 'hailuo/02-text-to-video-standard';
  }
  if (m.includes('seedance') || m.includes('bytedance')) {
    return 'bytedance/seedance-2-5-flash';
  }
  if (m.includes('kling')) {
    return isImageToVideo ? 'kling-2.6/image-to-video' : 'kling-3.0/video';
  }
  if (m.includes('runway') || m.includes('luma')) {
    // Runway & Luma fallback to top-tier Kling 3.0 / 2.6 on Kie.ai
    return isImageToVideo ? 'kling-2.6/image-to-video' : 'kling-3.0/video';
  }

  return model;
}

// ==========================================
// 3. Video-Generierungs-Anfrage (Task-Polling)
// ==========================================

/**
 * Returns model-specific capability flags so optional fields are only sent
 * when supported by the target video model.
 */
export function getVideoModelCapabilities(modelId = '') {
  const m = String(modelId || '').toLowerCase();
  const isKling = m.includes('kling');
  const isKling3 = m.includes('kling-3') || m.includes('kling_3');
  const isWan = m.includes('wan');
  const isHailuo = m.includes('hailuo') || m.includes('minimax');
  const isRunway = m.includes('runway');

  return {
    supportsNegativePrompt: isWan || isRunway,
    supportsMotion: isRunway,
    supportsCfgScale: isKling && !isKling3,
    requiresMultiShots: isKling,
    supportsPromptOptimizer: isHailuo,
    defaultResolution: isWan ? '720P' : null
  };
}

export async function generateVideoRequest({
  prompt,
  negativePrompt = '',
  model = 'kling-3.0/video',
  aspectRatio = '16:9',
  duration = 5,
  cfgScale = 0.5,
  referenceImage = null,
  lastFrameImage = null,
  motion = 5,
  endpoint,
  apiKey,
  corsMode = 'auto',
  onProgress = null
}) {
  if (!prompt || !prompt.trim()) {
    throw new Error(i18nT('services.video.missingPrompt'));
  }

  const cleanKey = apiKey ? apiKey.trim() : '';
  const targetEndpoint = (endpoint && endpoint.trim()) ? endpoint.trim() : 'https://api.kie.ai/api/v1/jobs/createTask';
  const isKie = targetEndpoint.includes('kie.ai') || model.includes('kling') || model.includes('runway') || model.includes('hailuo') || model.includes('luma') || model.includes('wan') || model.includes('bytedance');

  if (onProgress) {
    onProgress({ state: 'queued', percent: 10, message: i18nT('services.video.initializingTask') });
  }

  // 1. Task-Payload für Kie.ai oder All-in-One Gateway erstellen
  if (isKie) {
    if (!cleanKey) {
      throw new Error(i18nT('services.video.missingApiKey'));
    }

    let taskUrl = targetEndpoint.includes('/jobs/createTask')
      ? targetEndpoint
      : 'https://api.kie.ai/api/v1/jobs/createTask';

    const resolvedModel = resolveKieVideoModel(model, Boolean(referenceImage));
    const modelLower = (resolvedModel || '').toLowerCase();

    const caps = getVideoModelCapabilities(modelLower);
    const inputPayload = {
      prompt: prompt.trim(),
      aspect_ratio: aspectRatio,
      duration: Number(duration) || 5
    };

    if (caps.requiresMultiShots) {
      inputPayload.mode = 'pro';
      inputPayload.multi_shots = false;
    }

    if (caps.supportsCfgScale && cfgScale !== undefined && cfgScale !== null) {
      inputPayload.cfg_scale = Number(cfgScale);
    }

    if (caps.supportsMotion && motion !== undefined && motion !== null) {
      inputPayload.motion = Number(motion);
    }

    if (caps.supportsNegativePrompt && negativePrompt && negativePrompt.trim()) {
      inputPayload.negative_prompt = negativePrompt.trim();
    }

    if (caps.supportsPromptOptimizer) {
      inputPayload.prompt_optimizer = true;
    }

    if (caps.defaultResolution) {
      inputPayload.resolution = caps.defaultResolution;
    }

    if (referenceImage) {
      const uploadedRef = await uploadKieBase64Image(referenceImage, cleanKey, corsMode);
      inputPayload.image_url = uploadedRef;
      inputPayload.input_image = uploadedRef;
      inputPayload.image_urls = [uploadedRef];
      inputPayload.input_urls = [uploadedRef];
    }

    if (lastFrameImage) {
      const uploadedLast = await uploadKieBase64Image(lastFrameImage, cleanKey, corsMode);
      inputPayload.tail_image_url = uploadedLast;
      inputPayload.last_frame = uploadedLast;
    }

    const taskPayload = {
      model: resolvedModel,
      input: inputPayload
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cleanKey}`
    };

    let proxyUrl = taskUrl;
    if (!taskUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      proxyUrl = '/api/chat';
      headers['x-api-endpoint'] = taskUrl;
    }

    if (onProgress) {
      onProgress({ state: 'submitting', percent: 20, message: i18nT('services.video.submittingCluster') });
    }

    let json;
    for (let attempt = 0; attempt < 4; attempt++) {
      let res;
      try {
        res = await fetch(proxyUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(taskPayload)
        });
      } catch (netErr) {
        if (proxyUrl !== '/api/chat' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
          proxyUrl = '/api/chat';
          headers['x-api-endpoint'] = taskUrl;
          res = await fetch('/api/chat', {
            method: 'POST',
            headers,
            body: JSON.stringify(taskPayload)
          });
        } else {
          throw netErr;
        }
      }

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(i18nT('services.video.initFailed', { status: res.status, error: errTxt }));
      }

      try {
        json = await res.json();
      } catch {
        const errTxt = await res.text().catch(() => '');
        throw new Error(i18nT('services.video.initFailed', { status: res.status, error: errTxt || 'Invalid response' }));
      }

      // Kie.ai returns HTTP 200 with { code: 400 | 401 | 402 | 422, msg: "..." }
      if (json.code && json.code !== 200 && json.code !== '200') {
        const errMsg = json.msg || json.message || json.error || (typeof json.data === 'string' ? json.data : JSON.stringify(json));
        const unsupportedMatch = Number(json.code) === 422 && String(errMsg).match(/unsupported field:\s*([a-zA-Z0-9_]+)/i);
        if (unsupportedMatch && attempt < 3) {
          const badField = unsupportedMatch[1];
          if (taskPayload.input && badField in taskPayload.input) {
            delete taskPayload.input[badField];
            continue;
          }
        }
        throw new Error(`Kie.ai Error (${json.code}): ${errMsg}`);
      }
      break;
    }

    if (json.error || json.errorMessage) {
      const errMsg = typeof json.error === 'object' ? (json.error.message || JSON.stringify(json.error)) : (json.error || json.errorMessage);
      throw new Error(errMsg);
    }

    const taskId = json.data?.taskId || json.data?.task_id || json.data?.id || json.data?.jobId || json.data?.job_id || json.taskId || json.task_id || json.id;

    if (!taskId) {
      if (json.data?.url || json.url || json.data?.video_url) {
        const finalUrl = json.data?.url || json.url || json.data?.video_url;
        return { videoUrl: finalUrl, taskId: null };
      }
      const rawDetail = json.msg || json.message || (typeof json === 'object' ? JSON.stringify(json) : '');
      throw new Error(rawDetail ? `Video Provider Error: ${rawDetail}` : i18nT('services.video.noTaskId'));
    }

    // Polling recordInfo
    const recordInfoUrl = `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`;
    const pollHeaders = {
      'Authorization': `Bearer ${cleanKey}`,
      'Content-Type': 'application/json'
    };

    let pollProxyUrl = recordInfoUrl;
    if (!recordInfoUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      pollProxyUrl = '/api/chat';
      pollHeaders['x-api-endpoint'] = recordInfoUrl;
    }

    // Bis zu 90 Durchläufe (~180 Sekunden für Video-Rendering)
    for (let i = 0; i < 90; i++) {
      await new Promise(r => setTimeout(r, 2000));

      const progressPercent = Math.min(95, 25 + Math.floor((i / 80) * 70));
      if (onProgress) {
        onProgress({
          state: 'processing',
          percent: progressPercent,
          message: i18nT('services.video.renderingProgress', { model, seconds: i * 2 })
        });
      }

      let pollRes;
      try {
        pollRes = await fetch(pollProxyUrl, {
          method: 'GET',
          headers: pollHeaders
        });
      } catch {
        if (pollProxyUrl !== '/api/chat' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
          pollRes = await fetch('/api/chat', {
            method: 'GET',
            headers: { ...pollHeaders, 'x-api-endpoint': recordInfoUrl }
          }).catch(() => null);
        }
      }

      if (!pollRes || !pollRes.ok) continue;
      const pollJson = await pollRes.json().catch(() => null);
      if (!pollJson) continue;

      if (pollJson.code && pollJson.code !== 200 && pollJson.code !== '200') {
        throw new Error(`Kie.ai Error (${pollJson.code}): ${pollJson.msg || pollJson.message || 'Poll failed'}`);
      }

      const taskData = pollJson.data || pollJson;
      const successFlag = taskData.successFlag;
      const state = (taskData.state || taskData.status || '').toLowerCase();

      if (successFlag === -1 || state === 'fail' || state === 'failed') {
        throw new Error(taskData.errorMessage || taskData.failReason || taskData.error || i18nT('services.video.generationFailed'));
      }

      if (successFlag === 1 || state === 'success' || state === 'completed') {
        let resultUrl = '';

        if (taskData.resultJson) {
          try {
            const parsed = typeof taskData.resultJson === 'string'
              ? JSON.parse(taskData.resultJson)
              : taskData.resultJson;
            resultUrl = parsed.video_url || parsed.resultUrls?.[0] || parsed.url || parsed.video || '';
          } catch {
            if (typeof taskData.resultJson === 'string' && taskData.resultJson.startsWith('http')) {
              resultUrl = taskData.resultJson;
            }
          }
        }

        if (!resultUrl && Array.isArray(taskData.resultUrls) && taskData.resultUrls[0]) {
          resultUrl = taskData.resultUrls[0];
        }

        if (!resultUrl && (taskData.url || taskData.video_url)) {
          resultUrl = taskData.url || taskData.video_url;
        }

        if (resultUrl) {
          if (onProgress) {
            onProgress({ state: 'finished', percent: 100, message: i18nT('services.video.generatedSuccess') });
          }

          // Lade Video als Blob herunter für lokale Persistenz
          let videoBlob = null;
          try {
            const vidRes = await fetch(resultUrl);
            if (vidRes.ok) videoBlob = await vidRes.blob();
          } catch {}

          return {
            videoUrl: resultUrl,
            videoBlob,
            taskId,
            model,
            duration,
            cfgScale,
            aspectRatio
          };
        }
      }
    }

    throw new Error(i18nT('services.video.timeout'));
  }

  // 2. Universeller Video-Treiber für OpenAI (Sora), Fal.ai, Replicate & universelle Gateways
  if (!cleanKey) {
    throw new Error(i18nT('services.video.missingApiKey'));
  }

  const isOpenAI = targetEndpoint.includes('openai.com') || model.includes('sora');
  const isFal = targetEndpoint.includes('fal.run') || targetEndpoint.includes('fal.ai') || model.startsWith('fal-ai/');

  let requestUrl = targetEndpoint;
  const requestHeaders = {
    'Content-Type': 'application/json'
  };

  if (isFal) {
    requestUrl = `https://queue.fal.run/${model}`;
    requestHeaders['Authorization'] = `Key ${cleanKey}`;
  } else {
    if (isOpenAI && !requestUrl.includes('/videos')) {
      requestUrl = 'https://api.openai.com/v1/videos';
    }
    requestHeaders['Authorization'] = `Bearer ${cleanKey}`;
  }

  const universalPayload = {
    model,
    prompt: prompt.trim(),
    aspect_ratio: aspectRatio,
    duration: Number(duration) || 5,
    size: aspectRatio === '9:16' ? '720x1280' : (aspectRatio === '1:1' ? '1024x1024' : '1280x720')
  };

  if (cfgScale !== undefined && cfgScale !== null) {
    universalPayload.cfg_scale = Number(cfgScale);
  }
  if (motion !== undefined && motion !== null) {
    universalPayload.motion = Number(motion);
  }
  if (negativePrompt && negativePrompt.trim()) {
    universalPayload.negative_prompt = negativePrompt.trim();
  }
  if (referenceImage) {
    universalPayload.image_url = referenceImage;
    universalPayload.input_image = referenceImage;
    universalPayload.image = referenceImage;
  }
  if (lastFrameImage) {
    universalPayload.tail_image_url = lastFrameImage;
    universalPayload.last_frame = lastFrameImage;
  }

  if (onProgress) {
    onProgress({ state: 'submitting', percent: 20, message: i18nT('services.video.submittingCluster') });
  }

  let uniRes;
  try {
    uniRes = await fetch(requestUrl, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify(universalPayload)
    });
  } catch (err) {
    throw new Error(`Video API Network Error: ${err.message || err}`);
  }

  if (!uniRes.ok) {
    const errBody = await uniRes.text().catch(() => '');
    throw new Error(i18nT('services.video.initFailed', { status: uniRes.status, error: errBody }));
  }

  const uniJson = await uniRes.json().catch(() => ({}));
  if (uniJson.error) {
    const msg = typeof uniJson.error === 'object' ? (uniJson.error.message || JSON.stringify(uniJson.error)) : uniJson.error;
    throw new Error(msg);
  }

  // Direkter URL-Treffer
  const directVideoUrl = uniJson.video_url || uniJson.url || uniJson.video?.url || uniJson.data?.[0]?.url || uniJson.data?.url;
  if (directVideoUrl && typeof directVideoUrl === 'string') {
    if (onProgress) {
      onProgress({ state: 'finished', percent: 100, message: i18nT('services.video.generatedSuccess') });
    }
    return {
      videoUrl: directVideoUrl,
      videoBlob: null,
      taskId: uniJson.id || null,
      model,
      duration,
      cfgScale,
      aspectRatio
    };
  }

  const asyncJobId = uniJson.id || uniJson.request_id || uniJson.job_id || uniJson.taskId;
  if (asyncJobId) {
    // Status Polling für generische / Fal / OpenAI Jobs
    let statusUrl = uniJson.status_url || `${requestUrl}/${asyncJobId}`;
    if (isFal) {
      statusUrl = `https://queue.fal.run/${model}/requests/${asyncJobId}/status`;
    }

    for (let i = 0; i < 90; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const progressPercent = Math.min(95, 25 + Math.floor((i / 80) * 70));
      if (onProgress) {
        onProgress({
          state: 'processing',
          percent: progressPercent,
          message: i18nT('services.video.renderingProgress', { model, seconds: i * 2 })
        });
      }

      const pollRes = await fetch(statusUrl, { headers: requestHeaders }).catch(() => null);
      if (!pollRes || !pollRes.ok) continue;

      const pJson = await pollRes.json().catch(() => null);
      if (!pJson) continue;

      const pState = String(pJson.status || pJson.state || '').toLowerCase();
      if (pState === 'failed' || pState === 'error') {
        throw new Error(pJson.error?.message || pJson.error || i18nT('services.video.generationFailed'));
      }

      if (pState === 'completed' || pState === 'success' || pState === 'succeeded') {
        const outUrl = pJson.video_url || pJson.video?.url || pJson.output?.video_url || pJson.output?.url || pJson.data?.[0]?.url || pJson.url;
        if (outUrl) {
          if (onProgress) {
            onProgress({ state: 'finished', percent: 100, message: i18nT('services.video.generatedSuccess') });
          }
          return {
            videoUrl: outUrl,
            videoBlob: null,
            taskId: asyncJobId,
            model,
            duration,
            cfgScale,
            aspectRatio
          };
        }
      }
    }

    throw new Error(i18nT('services.video.timeout'));
  }

  throw new Error(i18nT('services.video.noDriver', { endpoint: targetEndpoint }));
}
