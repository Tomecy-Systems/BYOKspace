/**
 * Utilities for reading and parsing .safetensors files locally from disk
 * and looking up model metadata / AIR on Civitai (Solution B).
 */

import { t as i18nT } from '../i18n/index.js';

/**
 * Formats byte size into human readable string
 */
export function formatBytes(bytes, decimals = 1) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Reads Safetensors JSON header (starts at byte 8, length defined by first 8 bytes unsigned 64-bit LE)
 */
export async function readSafetensorsMetadata(file) {
  try {
    if (file.size < 8) return null;

    // 1. Read first 8 bytes to get header length
    const lenBuffer = await file.slice(0, 8).arrayBuffer();
    const view = new DataView(lenBuffer);
    // getBigUint64(0, true) for little-endian
    const headerLenBig = view.getBigUint64(0, true);
    const headerLen = Number(headerLenBig);

    // Sanity check: header length should be positive and not unreasonably huge (> 64 MB)
    if (headerLen <= 0 || headerLen > 64 * 1024 * 1024 || (headerLen + 8) > file.size) {
      return null;
    }

    // 2. Read the header JSON string
    const headerSlice = file.slice(8, 8 + headerLen);
    const headerText = await headerSlice.text();
    const parsed = JSON.parse(headerText);

    const meta = parsed.__metadata__ || {};

    // Detect architecture and type
    const netModule = meta.ss_network_module || '';
    const isLora = netModule.includes('lora') || 
                   meta['modelspec.architecture']?.includes('lora') || 
                   file.name.toLowerCase().includes('lora') ||
                   (file.size < 400 * 1024 * 1024); // Checkpoints are usually > 1.5 GB

    // Extract trained words / trigger tags
    let triggerWords = [];
    if (meta.ss_tag_frequency) {
      try {
        const tagFreq = typeof meta.ss_tag_frequency === 'string' 
          ? JSON.parse(meta.ss_tag_frequency) 
          : meta.ss_tag_frequency;
        
        // Accumulate tags across all sub-dictionaries
        const tags = [];
        for (const bucket of Object.values(tagFreq)) {
          if (bucket && typeof bucket === 'object') {
            for (const [tag, count] of Object.entries(bucket)) {
              tags.push({ tag, count: Number(count) || 0 });
            }
          }
        }
        tags.sort((a, b) => b.count - a.count);
        triggerWords = tags.slice(0, 15).map(t => t.tag);
      } catch (err) {
        console.warn('Could not parse ss_tag_frequency:', err);
      }
    } else if (meta.ss_trained_words) {
      triggerWords = String(meta.ss_trained_words)
        .split(',')
        .map(w => w.trim())
        .filter(Boolean);
    }

    // Detect base model version
    let baseModel = meta.ss_base_model_version || meta['modelspec.architecture'] || '';
    if (baseModel.includes('sdxl') || baseModel.includes('xl')) baseModel = 'SDXL 1.0';
    else if (baseModel.includes('flux')) baseModel = 'Flux.1';
    else if (baseModel.includes('v1-5') || baseModel.includes('1.5')) baseModel = 'SD 1.5';
    else if (baseModel.includes('pony')) baseModel = 'Pony';

    return {
      title: meta['modelspec.title'] || meta.ss_output_name || file.name.replace(/\.[^/.]+$/, ''),
      baseModel: baseModel || (file.size > 5 * 1024 * 1024 * 1024 ? 'Flux / SDXL' : 'SDXL 1.0'),
      type: isLora ? 'LORA' : 'Checkpoint',
      triggerWords,
      rawMeta: meta
    };
  } catch (err) {
    console.warn('Error reading safetensors metadata header:', err);
    return null;
  }
}

/**
 * Calculates Automatic1111 AutoV1 fast hash (offset 0x100000, 64KB read).
 * Takes < 1 ms even for 10 GB files and is indexed directly by Civitai.
 */
export async function calculateAutoV1Hash(file) {
  try {
    if (file.size < 0x100000 + 0x10000) return null;
    const slice = file.slice(0x100000, 0x100000 + 0x10000);
    const buffer = await slice.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hex = Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .substring(0, 8);
    return hex.toUpperCase();
  } catch (err) {
    console.warn('AutoV1 hash error:', err);
    return null;
  }
}

/**
 * Calculates full SHA-256 hash for files up to 256MB (e.g. LoRAs)
 */
export async function calculateSha256(file) {
  try {
    if (file.size > 256 * 1024 * 1024) return null; // Avoid browser memory exhaustion
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hex = Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return hex;
  } catch (err) {
    console.warn('SHA-256 hash error:', err);
    return null;
  }
}

/**
 * Queries Civitai API by hash to fetch AIR, preview image, trigger words, and model info
 */
export async function lookupCivitaiByHash(hash) {
  if (!hash) return null;
  try {
    const res = await fetch(`https://civitai.com/api/v1/model-versions/by-hash/${encodeURIComponent(hash)}`);
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`Civitai returned HTTP ${res.status}`);
    }
    const data = await res.json();
    return parseCivitaiModelVersion(data);
  } catch (err) {
    console.warn(`Civitai lookup failed for hash ${hash}:`, err);
    return null;
  }
}

/**
 * Searches Civitai by model name or keyword if hash doesn't match
 */
export async function searchCivitaiByName(query) {
  if (!query) return [];
  try {
    const res = await fetch(`https://civitai.com/api/v1/models?query=${encodeURIComponent(query)}&limit=5`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items || []).map(item => {
      const primaryVersion = item.modelVersions?.[0];
      return {
        id: item.id,
        name: item.name,
        type: item.type,
        thumbnail: item.images?.[0]?.url || primaryVersion?.images?.[0]?.url || null,
        versionId: primaryVersion?.id,
        baseModel: primaryVersion?.baseModel,
        air: primaryVersion?.air || `urn:air:${(primaryVersion?.baseModel || 'sdxl').toLowerCase()}:${(item.type || 'lora').toLowerCase()}:civitai:${item.id}@${primaryVersion?.id || 0}`,
        trainedWords: primaryVersion?.trainedWords || []
      };
    });
  } catch (err) {
    console.warn('Civitai search error:', err);
    return [];
  }
}

function parseCivitaiModelVersion(data) {
  const images = data.images || [];
  const thumbnail = images[0]?.url || null;
  const trainedWords = data.trainedWords || [];
  const modelName = data.model?.name || data.name || 'Civitai Model';
  const type = (data.model?.type || 'LORA').toUpperCase();
  const baseModel = data.baseModel || 'SDXL 1.0';

  // Construct AIR URN if not explicitly in data
  const air = data.air || `urn:air:${baseModel.toLowerCase().replace(/[^a-z0-9]/g, '')}:${type.toLowerCase()}:civitai:${data.modelId}@${data.id}`;

  return {
    civitaiId: data.id,
    modelId: data.modelId,
    name: modelName,
    versionName: data.name,
    type: type === 'CHECKPOINT' ? 'Checkpoint' : 'LORA',
    baseModel,
    air,
    thumbnail,
    trainedWords,
    downloadUrl: data.downloadUrl,
    stats: data.stats
  };
}

/**
 * High-level processor for an uploaded or selected .safetensors file from disk
 */
export async function processSafetensorsFile(file, onProgress = () => {}) {
  onProgress({ step: 'reading_header', message: i18nT('services.safetensor.readingHeader') });
  const meta = await readSafetensorsMetadata(file);

  onProgress({ step: 'hashing', message: i18nT('services.safetensor.hashing') });
  
  // 1. Try fast AutoV1 hash first
  const autoV1 = await calculateAutoV1Hash(file);
  let civitaiMatch = null;
  let hashUsed = autoV1;

  if (autoV1) {
    onProgress({ step: 'checking_civitai', message: i18nT('services.safetensor.checkingCivitai', { hash: autoV1 }) });
    civitaiMatch = await lookupCivitaiByHash(autoV1);
  }

  // 2. If AutoV1 didn't match and file is <= 256MB, try full SHA-256
  if (!civitaiMatch && file.size <= 256 * 1024 * 1024) {
    onProgress({ step: 'sha256', message: i18nT('services.safetensor.sha256') });
    const fullSha = await calculateSha256(file);
    if (fullSha) {
      hashUsed = fullSha;
      onProgress({ step: 'checking_civitai', message: i18nT('services.safetensor.checkingCivitaiSha') });
      civitaiMatch = await lookupCivitaiByHash(fullSha);
    }
  }

  // 3. Fallback: Search by clean filename if still not found (exclude overly generic names)
  if (!civitaiMatch) {
    const cleanName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    const genericNames = new Set([
      'model', 'models', 'lora', 'loras', 'checkpoint', 'checkpoints',
      'v1', 'v2', 'v3', 'test', 'weights', 'final', 'flux', 'sdxl', 'sd15',
      'base', 'output', 'latest'
    ]);
    if (cleanName.length > 3 && !genericNames.has(cleanName.toLowerCase())) {
      onProgress({ step: 'searching', message: i18nT('services.safetensor.searchingCivitai', { name: cleanName }) });
      const searchResults = await searchCivitaiByName(cleanName);
      if (searchResults && searchResults.length > 0) {
        const top = searchResults[0];
        civitaiMatch = {
          name: top.name,
          versionName: 'Version 1',
          type: top.type === 'Checkpoint' ? 'Checkpoint' : 'LORA',
          baseModel: top.baseModel || meta?.baseModel || 'SDXL 1.0',
          air: top.air,
          thumbnail: top.thumbnail,
          trainedWords: top.trainedWords || [],
          isNameMatch: true
        };
      }
    }
  }

  onProgress({ step: 'done', message: 'Fertig!' });

  const cleanFileName = file.name.replace(/\.[^/.]+$/, '');
  const isLora = civitaiMatch ? (civitaiMatch.type === 'LORA') : (meta?.type === 'LORA' || file.size < 400 * 1024 * 1024);

  return {
    id: `st_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    fileName: file.name,
    fileSize: file.size,
    fileSizeFormatted: formatBytes(file.size),
    name: civitaiMatch?.name || meta?.title || cleanFileName,
    versionName: civitaiMatch?.versionName || '',
    type: isLora ? 'LORA' : 'Checkpoint',
    baseModel: civitaiMatch?.baseModel || meta?.baseModel || 'SDXL 1.0',
    air: civitaiMatch?.air || null,
    hash: hashUsed || null,
    thumbnail: civitaiMatch?.thumbnail || null,
    triggerWords: (civitaiMatch?.trainedWords?.length ? civitaiMatch.trainedWords : meta?.triggerWords) || [],
    strength: 0.8,
    enabled: true,
    matchedCivitai: !!civitaiMatch
  };
}
