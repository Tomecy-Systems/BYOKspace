/**
 * videoService.js - Multi-Modal Video Generation Service für Byokspace
 * Unterstützt Text-to-Video, Image-to-Video, Task-Polling (Kie.ai, Luma, Kling, Runway, Fal.ai) & IndexedDB
 */

import { t as i18nT } from '../i18n/index.js';

const VIDEO_DB_NAME = 'Byokspace_VideoDB_v1';
const LEGACY_VIDEO_DB_NAME = 'Mosaicoder_VideoDB_v1';
const VIDEO_DB_VERSION = 1;
const STORE_VIDEOS = 'generated_videos';

export const COMPATIBLE_VIDEO_MODELS = [
  { id: 'kling-1.5', name: 'Kling 1.5 Video (High Dynamic)', provider: 'kie', get desc() { return i18nT('services.video.models.klingDesc'); } },
  { id: 'runway-gen3', name: 'Runway Gen-3 Alpha (Cinematic)', provider: 'kie', get desc() { return i18nT('services.video.models.runwayDesc'); } },
  { id: 'luma-dream-machine', name: 'Luma Dream Machine', provider: 'kie', get desc() { return i18nT('services.video.models.lumaDesc'); } },
  { id: 'hailuo-video', name: 'Hailuo MiniMax Video-01', provider: 'kie', get desc() { return i18nT('services.video.models.hailuoDesc'); } },
  { id: 'wan-2.1-t2v', name: 'Wan 2.1 Video (State-of-the-Art)', provider: 'kie', get desc() { return i18nT('services.video.models.wanDesc'); } },
  { id: 'sora-turbo', name: 'OpenAI Sora Turbo', provider: 'openai', get desc() { return i18nT('services.video.models.soraDesc'); } }
];

export const VIDEO_STYLES = [
  { id: 'cinematic', label: 'Cinematic Movie', icon: '🎬', promptSuffix: ', cinematic lighting, 8k, photorealistic, 35mm lens, depth of field' },
  { id: 'anime', label: 'Anime & Makoto Shinkai', icon: '✨', promptSuffix: ', high quality anime style, vibrant sky, detailed cel shading, 4k' },
  { id: 'photoreal', label: 'Ultra Photoreal', icon: '📷', promptSuffix: ', hyperrealistic, shot on RED camera, natural soft sunlight, masterpiece' },
  { id: 'cyberpunk', label: 'Cyberpunk Sci-Fi', icon: '🏙️', promptSuffix: ', neon reflections, rainy streets, futuristic atmosphere, raytraced' },
  { id: 'nature', label: 'Nature Documentary', icon: '🌿', promptSuffix: ', National Geographic style, telephoto macro lens, ultra crisp detail' },
  { id: 'retro', label: 'Retro 80s VHS', icon: '📼', promptSuffix: ', 1980s VHS tape aesthetic, analog glitch, vintage color grade, nostalgic' }
];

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

export function getAvailableVideoModelsForEndpoint(endpoint, dynamicModelsCache = null) {
  if (!endpoint) return COMPATIBLE_VIDEO_MODELS;

  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || '').toLowerCase();
  const isKie = epType === 'kie' || epUrl.includes('kie.ai') || endpoint.id === 'kie';

  if (isKie) {
    if (dynamicModelsCache?.['kie']?.videoModels?.length > 0) {
      return dynamicModelsCache['kie'].videoModels;
    }
    return COMPATIBLE_VIDEO_MODELS;
  }

  if (dynamicModelsCache) {
    const list = dynamicModelsCache[endpoint.id]?.videoModels || dynamicModelsCache[epType]?.videoModels || [];
    if (list.length > 0) return list;
  }

  return COMPATIBLE_VIDEO_MODELS;
}

// ==========================================
// 3. Video-Generierungs-Anfrage (Task-Polling)
// ==========================================

export async function generateVideoRequest({
  prompt,
  negativePrompt = '',
  model = 'kling-1.5',
  aspectRatio = '16:9',
  duration = 5,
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
  const isKie = targetEndpoint.includes('kie.ai') || model.includes('kling') || model.includes('runway') || model.includes('hailuo') || model.includes('luma') || model.includes('wan');

  if (onProgress) {
    onProgress({ state: 'queued', percent: 10, message: i18nT('services.video.initializingTask') });
  }

  // 1. Task-Payload für Kie.ai oder All-in-One Gateway erstellen
  if (isKie) {
    let taskUrl = targetEndpoint.includes('/jobs/createTask')
      ? targetEndpoint
      : 'https://api.kie.ai/api/v1/jobs/createTask';

    const inputPayload = {
      prompt: prompt.trim(),
      aspect_ratio: aspectRatio,
      duration: Number(duration) || 5,
      motion: Number(motion) || 5
    };

    if (negativePrompt && negativePrompt.trim()) {
      inputPayload.negative_prompt = negativePrompt.trim();
    }

    if (referenceImage) {
      inputPayload.image_url = referenceImage;
      inputPayload.input_image = referenceImage;
    }

    if (lastFrameImage) {
      inputPayload.tail_image_url = lastFrameImage;
      inputPayload.last_frame = lastFrameImage;
    }

    const taskPayload = {
      model,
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

    const json = await res.json();
    const taskId = json.data?.taskId || json.taskId || json.id;

    if (!taskId) {
      if (json.data?.url || json.url || json.data?.video_url) {
        const finalUrl = json.data?.url || json.url || json.data?.video_url;
        return { videoUrl: finalUrl, taskId: null };
      }
      throw new Error(i18nT('services.video.noTaskId'));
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

      const taskData = pollJson.data || pollJson;
      const successFlag = taskData.successFlag;
      const state = (taskData.state || taskData.status || '').toLowerCase();

      if (successFlag === -1 || state === 'fail' || state === 'failed') {
        throw new Error(taskData.errorMessage || taskData.failReason || i18nT('services.video.generationFailed'));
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
            aspectRatio
          };
        }
      }
    }

    throw new Error(i18nT('services.video.timeout'));
  }

  throw new Error(i18nT('services.video.noDriver', { endpoint: targetEndpoint }));
}
