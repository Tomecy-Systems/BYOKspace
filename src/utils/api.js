import { t as i18nT } from '../i18n/index.js';
/**
 * API Client for Chat Completions and Image Generation
 */

import { dataURLtoBlob, createImg2ImgDitherMask, toByteArray } from './maskUtils.js';
import { openaiToolsToAnthropicTools } from './aiTools.js';

export function isEndpointConnected(ep, settings = {}) {
  if (!ep) return false;
  if (ep.connected === true || ep.isConfigured === true) return true;
  if (typeof ep.apiKey === 'string' && ep.apiKey.trim().length > 0) return true;
  const keys = settings?.keys || {};
  const epType = ep.type || ep.id;
  if (keys[epType] && typeof keys[epType] === 'string' && keys[epType].trim().length > 0) return true;
  if (keys[ep.id] && typeof keys[ep.id] === 'string' && keys[ep.id].trim().length > 0) return true;
  if ((epType === 'kie' || ep.id === 'kie' || (ep.endpoint && ep.endpoint.includes('kie.ai'))) && (settings?.apiKey?.trim() || keys.kie?.trim())) {
    return true;
  }
  if (ep.id?.startsWith('custom_') && ep.endpoint?.trim() && (ep.apiKey?.trim() || keys.custom?.trim() || settings?.apiKey?.trim())) {
    return true;
  }
  return false;
}

/**
 * Checks whether a chat model (model object or ID string) supports Vision / image inputs.
 */
export function isVisionCapableModel(modelOrId) {
  if (!modelOrId) return false;
  const isObj = typeof modelOrId === 'object';
  const rawId = isObj ? (modelOrId.id || modelOrId.name || '') : String(modelOrId);
  const id = rawId.toLowerCase().trim();
  if (!id) return false;

  if (isObj) {
    if (modelOrId.vision === true || modelOrId.supports_vision === true || modelOrId.supportsVision === true) {
      return true;
    }
    const modality = String(modelOrId.architecture?.modality || modelOrId.modality || '').toLowerCase();
    if (modality.includes('image->') || modality.includes('image+text') || modality.includes('text+image') || modality.includes('multimodal')) {
      return true;
    }
    const inputMods = [
      ...(Array.isArray(modelOrId.input_modalities) ? modelOrId.input_modalities : []),
      ...(Array.isArray(modelOrId.architecture?.input_modalities) ? modelOrId.architecture.input_modalities : []),
      ...(Array.isArray(modelOrId.capabilities) ? modelOrId.capabilities : [])
    ].map(x => String(x).toLowerCase());
    if (inputMods.some(m => m === 'image' || m === 'vision' || m.includes('vision'))) {
      return true;
    }
  }

  // Explicit non-vision exclusions
  if (
    id.includes('gpt-3.5') ||
    id.includes('o1-mini') ||
    id.includes('o1-preview') ||
    id.includes('deepseek-chat') ||
    id.includes('deepseek-coder') ||
    id.includes('deepseek-reasoner') ||
    id.includes('deepseek-r1') ||
    id.includes('deepseek-v3')
  ) {
    return false;
  }

  // Known vision-capable model families
  const visionPatterns = [
    'gpt-4o',
    'gpt-4.1',
    'gpt-4.5',
    'gpt-4-turbo',
    'gpt-4-vision',
    'chatgpt-4o',
    'o1',
    'o3',
    'o4',
    'claude-3',
    'claude-4',
    'claude-sonnet-4',
    'claude-opus-4',
    'claude-haiku-4',
    'gemini-1.5',
    'gemini-2',
    'gemini-3',
    'gemini-exp',
    'learnlm',
    'llama-3.2-11b-vision',
    'llama-3.2-90b-vision',
    'llama-4',
    'qwen-vl',
    'qwen2-vl',
    'qwen2.5-vl',
    'qwen3-vl',
    'qvq',
    'pixtral',
    'mistral-small-3',
    'gemma-3',
    'grok-2-vision',
    'grok-3',
    'grok-4',
    'deepseek-vl',
    'llava',
    'vision',
    '-vl-'
  ];

  return visionPatterns.some(p => id.includes(p));
}

/**
 * Checks whether a model is free based on the pricing metadata returned by the
 * provider. Unknown/missing pricing is never treated as free.
 */
export function isFreeModel(modelOrPricing) {
  if (!modelOrPricing || typeof modelOrPricing !== 'object') return false;

  const pricing = modelOrPricing.pricing && typeof modelOrPricing.pricing === 'object'
    ? modelOrPricing.pricing
    : modelOrPricing;
  if (!pricing || typeof pricing !== 'object') return false;

  const text = [pricing.input, pricing.output, pricing.credits, pricing.summary, modelOrPricing.price]
    .filter(value => typeof value === 'string')
    .join(' ')
    .toLowerCase();
  if (/(^|[^a-z])(free|kostenlos|gratis|free tier)([^a-z]|$)/i.test(text)) return true;

  const fields = [pricing.input, pricing.output, pricing.credits];
  let sawNumber = false;
  let allZero = true;

  for (const field of fields) {
    if (field === null || field === undefined || field === '') continue;
    const matches = String(field).match(/\d+(?:[.,]\d+)?/g);
    if (!matches) continue;
    for (const raw of matches) {
      const num = parseFloat(raw.replace(',', '.'));
      if (!Number.isFinite(num)) continue;
      sawNumber = true;
      if (num > 0) allZero = false;
    }
  }

  return sawNumber && allZero;
}

/**
 * Detects the active image provider from endpoint and/or model ID
 */
export function getImageProviderFromEndpoint(endpoint = '', defaultImgModel = '') {
  const ep = (endpoint || '').toLowerCase().trim();
  const m = (defaultImgModel || '').toLowerCase().trim();

  if (ep.includes('kie.ai') || m.includes('kie') || m.includes('4o-image') || m.includes('flux-kontext') || m.includes('nano-banana') || m.includes('seedream')) {
    return 'kie';
  }
  if (ep.includes('api.openai.com')) return 'openai';
  if (ep.includes('requesty.ai')) return 'requesty';
  if (ep.includes('cloudflare.com')) return 'cloudflare';
  if (ep.includes('stability.ai')) return 'stability';
  if (ep.includes('civitai.com')) return 'civitai';
  if (ep.includes('anthropic.com') || ep.includes('mwapi.dev')) return 'anthropic';
  if (ep.includes('deepseek.com')) return 'deepseek';

  if (m.includes('dall-e')) return 'openai';
  if (m.includes('flux') || m.includes('@cf/')) return 'cloudflare';
  if (m.includes('sdxl') || m.includes('civitai')) return 'civitai';

  return 'kie';
}

/**
 * Mode-specific compatibility check for Kie.ai image models
 */
export function checkKieImageModelSupportsMode(modelId = '', mode = 'txt2img', modelMeta = null) {
  const m = (modelId || '').toLowerCase().trim();
  if (!m) return false;

  // Check explicit capabilities if metadata is provided
  if (modelMeta && typeof modelMeta === 'object') {
    const caps = [
      ...(Array.isArray(modelMeta.capabilities) ? modelMeta.capabilities : []),
      ...(Array.isArray(modelMeta.tasks) ? modelMeta.tasks : []),
      ...(Array.isArray(modelMeta.modes) ? modelMeta.modes : []),
      ...(Array.isArray(modelMeta.task_types) ? modelMeta.task_types : [])
    ].map(c => String(c).toLowerCase());

    if (caps.length > 0) {
      if (mode === 'txt2img') {
        const canTxt = caps.some(c => c.includes('text') || c.includes('txt') || c.includes('generate') || c.includes('t2i'));
        if (canTxt) return true;
      }
      if (mode === 'img2img') {
        const canImg = caps.some(c => c.includes('image-to-image') || c.includes('img2img') || c.includes('i2i') || c.includes('variation') || c.includes('edit') || c.includes('transform'));
        if (canImg) return true;
      }
      if (mode === 'inpaint' || mode === 'clothes') {
        const canInp = caps.some(c => c.includes('inpaint') || c.includes('fill') || c.includes('mask') || c.includes('tryon') || c.includes('clothes'));
        if (canInp) return true;
      }
    }
  }

  const isInpaint = m.includes('inpaint') || m.includes('fill') || m.includes('mask') || m.includes('tryon') || m.includes('clothes') || m.includes('outfit') || m.includes('replace') || m.includes('erase') || m.includes('edit-image') || m.includes('kontext') || m.includes('4o-image');
  
  const isPureTextOnly = m.includes('text-to-image') || m.includes('txt2img') || m.includes('t2i') || m.includes('schnell') || m.includes('dall-e-3');

  // Mode 1: txt2img (Text to Image)
  if (mode === 'txt2img') {
    // Pure inpainting/fill models require an image + mask input and cannot generate from text alone
    const isPureInpaintOnly = (m.includes('inpaint') || m.includes('fill')) && !m.includes('kontext') && !m.includes('4o-image') && !m.includes('sdxl') && !m.includes('flux-dev');
    if (isPureInpaintOnly) return false;
    return true;
  }

  // Mode 2: img2img (Image to Image reference / transformation)
  if (mode === 'img2img') {
    // Pure text-only models cannot accept reference images
    if (isPureTextOnly) return false;
    
    // Explicit img2img or models with image-conditioning capability
    const isImg2ImgCapable = 
      m.includes('img2img') ||
      m.includes('image-to-image') ||
      m.includes('i2i') ||
      m.includes('variation') ||
      m.includes('transform') ||
      m.includes('edit') ||
      m.includes('kontext') ||
      m.includes('4o-image') ||
      m.includes('seedream') ||
      m.includes('banana') ||
      m.includes('recraft') ||
      m.includes('topaz') ||
      m.includes('upscale') ||
      m.includes('redux') ||
      m.includes('depth') ||
      m.includes('canny') ||
      m.includes('control') ||
      m.includes('sdxl') ||
      m.includes('stable-diffusion') ||
      m.includes('sd-1.5') ||
      m.includes('sd-2.1') ||
      m.includes('sd3') ||
      m.includes('qwen-image') ||
      m.includes('qwen-vl');

    return isImg2ImgCapable;
  }

  // Mode 3: inpaint & clothes (Masked inpainting and virtual try-on)
  if (mode === 'inpaint' || mode === 'clothes') {
    return isInpaint;
  }

  return true;
}

/**
 * Checks whether a specific model supports a given Studio mode:
 * 'txt2img' | 'img2img' | 'inpaint' | 'clothes'
 * 
 * Strict and accurate: Only returns true if the model can ACTUALLY
 * perform the given function on the provider's API.
 */
export function checkModelSupportsMode(modelId = '', mode = 'txt2img', endpoint = '') {
  const m = (modelId || '').toLowerCase().trim();
  const ep = (endpoint || '').toLowerCase().trim();
  const provider = getImageProviderFromEndpoint(ep, m);

  if (!m) return false;

  // Kie.ai mode-specific compatibility check
  if (provider === 'kie' || ep.includes('kie.ai')) {
    return checkKieImageModelSupportsMode(m, mode);
  }

  const isInpaintModel = m.includes('inpaint') || m.includes('fill') || m.includes('edit-image');
  const isLightning = m.includes('lightning');
  const isFluxSchnell = m.includes('flux') && (m.includes('schnell') || provider === 'cloudflare');
  const isDallE3 = m.includes('dall-e-3') || m.includes('gpt-image');

  // 1. Text to Image (txt2img)
  if (mode === 'txt2img') {
    // Pure inpainting-only models require an input image + mask; exclude from text-to-image
    if (isInpaintModel) return false;
    return true;
  }

  // 2. Image to Image (img2img - unmasked reference image transformation)
  if (mode === 'img2img') {
    // Pure inpainting-only models require a mask and shouldn't be used for pure img2img
    if (isInpaintModel) return false;
    // DALL-E 3, SDXL Lightning, and CF Flux Schnell do NOT support img2img via API
    if (isDallE3 || isLightning || isFluxSchnell) return false;

    if (provider === 'cloudflare') {
      // On Cloudflare Workers AI, only base SDXL 1.0 supports image input for img2img
      return m.includes('stable-diffusion-xl-base') || m.includes('sdxl-base') || m.includes('img2img');
    }

    if (provider === 'openai') {
      return m.includes('dall-e-2');
    }

    if (m.includes('dall-e-2')) return true;
    if (m.includes('sdxl') || m.includes('stable-diffusion') || provider === 'stability' || provider === 'civitai') {
      return true;
    }
    return false;
  }

  // 3. Inpaint & Clothes Swap (mask-based regeneration)
  if (mode === 'inpaint' || mode === 'clothes') {
    // Specifically named inpainting/fill models ALWAYS support inpaint
    if (isInpaintModel) return true;

    // DALL-E 2 natively supports inpainting via /images/edits
    if (m.includes('dall-e-2')) return true;

    // Explicitly reject models known to NOT support inpainting
    if (isDallE3 || isLightning || isFluxSchnell) return false;

    if (provider === 'cloudflare') {
      // On Cloudflare Workers AI, only dedicated inpainting models support mask input
      return isInpaintModel;
    }

    if (provider === 'stability' || provider === 'civitai') {
      return isInpaintModel;
    }

    return false;
  }

  return true;
}

/**
 * Checks if a given image model & endpoint support Image-to-Image / Inpainting
 */
export function checkImageModelSupport(model, endpoint, mode = 'txt2img') {
  const m = (model || '').toLowerCase().trim();
  const ep = (endpoint || '').toLowerCase().trim();

  const modeLabel = mode === 'inpaint' ? 'Inpainting' : mode === 'clothes' ? 'Clothes Swap' : mode === 'img2img' ? 'Image-to-Image' : 'Text-to-Image';

  if (!m) {
    return {
      supported: false,
      reason: `Kein Modell ausgewählt oder in der aktuellen API kein Modell für ${modeLabel} vorhanden.`
    };
  }

  // Kie.ai check
  if (ep.includes('kie.ai') || m.includes('kie') || getImageProviderFromEndpoint(ep, m) === 'kie') {
    const isSupported = checkKieImageModelSupportsMode(m, mode);
    if (!isSupported) {
      return {
        supported: false,
        reason: `${model} unterstützt ${modeLabel} nicht. Bitte wähle ein dafür geeignetes Modell (z. B. ${mode === 'img2img' ? '4o Image API, Flux Kontext, Nano Banana Pro oder Seedream' : 'Flux Kontext oder 4o Image API'}).`
      };
    }
    return { supported: true, reason: '' };
  }

  if (mode === 'txt2img') {
    if (m.includes('inpaint')) {
      return {
        supported: false,
        reason: `${model} ist ein reines Inpainting-Modell und benötigt eine Maske. Bitte wechsle zu einem Text-zu-Bild-Modell.`
      };
    }
    return { supported: true, reason: '' };
  }

  if (m === 'dall-e-3' || m.includes('dall-e-3') || m.includes('gpt-image')) {
    return {
      supported: false,
      reason: `${model} unterstützt über die API kein ${modeLabel}. Bitte wechsle zu einem kompatiblen Modell (z. B. DALL-E 2 oder SD 1.5 Inpainting).`
    };
  }

  if (m.includes('lightning')) {
    return {
      supported: false,
      reason: `${model} ist ein reines Text-zu-Bild-Modell und unterstützt kein ${modeLabel}.`
    };
  }

  if (ep.includes('cloudflare.com') && m.includes('flux')) {
    return {
      supported: false,
      reason: 'Cloudflare Flux 1 Schnell unterstützt nur Text-zu-Bild.'
    };
  }

  if (ep.includes('anthropic.com') || ep.includes('mwapi.dev') || ep.includes('deepseek.com')) {
    return {
      supported: false,
      reason: 'Der aktuelle Provider bietet keine native Bild-Generierung.'
    };
  }

  const supported = checkModelSupportsMode(model, mode, endpoint);
  return {
    supported,
    reason: supported ? '' : `${model} unterstützt den Modus "${modeLabel}" über diese API nicht.`
  };
}

export function checkImageModelImg2ImgSupport(model, endpoint) {
  return checkImageModelSupport(model, endpoint, 'img2img');
}

/**
 * Helper to parse and format an API pricing value cleanly.
 * Automatically converts per-token pricing (e.g. OpenRouter numbers < 0.005) to per-1M-token pricing ($X.XX).
 */
export function formatApiPrice(val, isImage = false) {
  if (val === undefined || val === null || val === '') return null;

  const formatNumber = (num) => {
    if (isNaN(num)) return null;
    if (num === 0) return '$0.00';
    if (isImage) {
      if (num < 0.001) return `$${num.toPrecision(2)}`;
      const fixed = num.toFixed(2);
      if (parseFloat(fixed) === num) return `$${fixed}`;
      return `$${parseFloat(num.toPrecision(3))}`;
    }
    // Per-token pricing (e.g. OpenRouter 0.000003 -> $3.00 per 1M tokens)
    if (num > 0 && num < 0.005) {
      const per1M = num * 1000000;
      const fixed1M = per1M.toFixed(2);
      if (parseFloat(fixed1M) === per1M) return `$${fixed1M}`;
      return `$${parseFloat(per1M.toPrecision(3))}`;
    }
    const fixed = num.toFixed(2);
    if (parseFloat(fixed) === num) return `$${fixed}`;
    return `$${parseFloat(num.toPrecision(3))}`;
  };

  // Numeric values
  if (typeof val === 'number') {
    return formatNumber(val);
  }

  // String values
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed === '-' || trimmed === 'null' || trimmed === 'undefined') return null;

    // Check if numeric string e.g. "0.000003" or "$2.50"
    const cleaned = trimmed.replace(/^\$/, '');
    const num = parseFloat(cleaned);
    if (!isNaN(num)) {
      return formatNumber(num);
    }
    return trimmed;
  }

  return null;
}

/**
 * Structured pricing helper: input, output, credits (per 1M tokens or per image).
 * Only returns pricing data if explicitly provided by the API/model object (strictly no fallback pricing).
 */
export function getDetailedPricing(mObj, rawId, cat = 'chat') {
  if (!mObj || typeof mObj !== 'object') {
    return null;
  }

  const pObj = Array.isArray(mObj.pricing)
    ? (mObj.pricing[0] || {})
    : ((mObj.pricing && typeof mObj.pricing === 'object') ? mObj.pricing : {});
  const costObj = Array.isArray(mObj.cost)
    ? (mObj.cost[0] || {})
    : ((mObj.cost && typeof mObj.cost === 'object') ? mObj.cost : {});
  const infoObj = (mObj.model_info && typeof mObj.model_info === 'object') ? mObj.model_info : {};

  const idLow = (rawId || '').toLowerCase();
  const isImage = cat === 'image' || idLow.includes('image') || idLow.includes('flux') || idLow.includes('dall-e') || idLow.includes('seedream') || idLow.includes('banana') || idLow.includes('diffusion');

  // Input price candidates (prompt / input tokens)
  const rawInput = pObj.prompt ?? pObj.input ?? pObj.prompt_token ?? pObj.input_token
    ?? pObj.input_cost_per_token ?? pObj.input_cost_per_million ?? pObj.input_price
    ?? mObj.input_price ?? mObj.input_cost_per_token ?? mObj.input_cost_per_million ?? mObj.input_cost
    ?? costObj.prompt ?? costObj.input
    ?? infoObj.input_cost_per_token ?? infoObj.input_cost_per_million ?? infoObj.input_price ?? infoObj.prompt ?? infoObj.input;

  // Output price candidates (completion / output tokens)
  const rawOutput = pObj.completion ?? pObj.output ?? pObj.completion_token ?? pObj.output_token
    ?? pObj.output_cost_per_token ?? pObj.output_cost_per_million ?? pObj.output_price
    ?? mObj.output_price ?? mObj.output_cost_per_token ?? mObj.output_cost_per_million ?? mObj.output_cost
    ?? costObj.completion ?? costObj.output
    ?? infoObj.output_cost_per_token ?? infoObj.output_cost_per_million ?? infoObj.output_price ?? infoObj.completion ?? infoObj.output;

  // Direct image/generation price
  const rawCost = (typeof mObj.cost === 'string' || typeof mObj.cost === 'number')
    ? mObj.cost
    : ((typeof mObj.price === 'string' || typeof mObj.price === 'number') ? mObj.price : (pObj.image ?? costObj.image));

  // Credits
  const rawCredits = mObj.credits ?? mObj.credit ?? pObj.credits ?? pObj.credit;

  const inputVal = formatApiPrice(rawInput, false);
  const outputVal = formatApiPrice(rawOutput, isImage);
  const costVal = formatApiPrice(rawCost, isImage);

  let creditsVal = null;
  if (rawCredits !== undefined && rawCredits !== null && rawCredits !== '') {
    const credNum = Number(String(rawCredits).replace(/[^\d.]/g, ''));
    if (!isNaN(credNum)) {
      creditsVal = credNum;
    }
  }

  // Strictly no fallback: If no explicit pricing fields exist in API payload, return null
  if (!inputVal && !outputVal && !costVal && creditsVal === null) {
    return null;
  }

  if (isImage) {
    const finalOutput = costVal || outputVal;
    if (!finalOutput && creditsVal === null) {
      return null;
    }
    const summaryParts = [];
    if (finalOutput) summaryParts.push(finalOutput);
    if (creditsVal !== null) summaryParts.push(`${creditsVal} Cr`);

    return {
      type: 'image',
      input: inputVal || null,
      output: finalOutput || null,
      credits: creditsVal !== null ? `${creditsVal} Cr` : null,
      summary: summaryParts.join(' ')
    };
  }

  // Chat / LLM
  const summaryParts = [];
  if (inputVal) summaryParts.push(`In: ${inputVal}`);
  if (outputVal) summaryParts.push(`Out: ${outputVal}`);
  if (creditsVal !== null) summaryParts.push(`${creditsVal} Cr`);

  return {
    type: 'chat',
    input: inputVal || null,
    output: outputVal || null,
    credits: creditsVal !== null ? `${creditsVal} Cr` : null,
    summary: summaryParts.join(' | ')
  };
}

/**
 * Checks if a model supports LoRA adapters and matches the required LoRA baseModel architecture.
 */
export function isModelLoraCompatible(modelId = '', baseModel = '') {
  const m = (modelId || '').toLowerCase().trim();
  const base = (baseModel || '').toLowerCase().trim();

  // If no baseModel constraint is specified, check general open-weights / LoRA-capable architectures
  const isGeneralLoraArchitecture =
    m.includes('flux') ||
    m.includes('sdxl') ||
    m.includes('stable-diffusion') ||
    m.includes('sd-1.5') ||
    m.includes('sd-2') ||
    m.includes('sd3') ||
    m.includes('wan') ||
    m.includes('animatediff') ||
    m.includes('civitai');

  // Closed models known NOT to support LoRA weights
  if (
    m.includes('dall-e') ||
    m.includes('gpt-image') ||
    m.includes('4o-image') ||
    m.includes('midjourney') ||
    m.includes('imagen') ||
    m.includes('recraft') ||
    m.includes('kling')
  ) {
    return false;
  }

  if (!base) {
    return isGeneralLoraArchitecture;
  }

  // Check specific baseModel matching
  if (base.includes('flux')) {
    return m.includes('flux');
  }
  if (base.includes('sdxl') || base.includes('xl')) {
    return m.includes('sdxl') || m.includes('stable-diffusion-xl') || m.includes('sd-xl');
  }
  if (base.includes('1.5') || base.includes('sd 1.5') || base.includes('v1-5')) {
    return m.includes('1-5') || m.includes('1.5') || (m.includes('stable-diffusion') && !m.includes('xl') && !m.includes('sd3'));
  }
  if (base.includes('sd3') || base.includes('3.5')) {
    return m.includes('sd3') || m.includes('3.5');
  }
  if (base.includes('wan')) {
    return m.includes('wan');
  }

  return isGeneralLoraArchitecture;
}

/**
 * Returns ONLY the models available for the active API endpoint and the given Studio mode
 */
export function getAvailableImageModelsForMode({
  providerId = '',
  endpoint = '',
  dynamicModels = [],
  mode = 'txt2img',
  activeLoras = []
}) {
  const provider = providerId || getImageProviderFromEndpoint(endpoint);
  let candidates = [];

  const attachImagePricing = (m) => {
    const rawId = typeof m === 'string' ? m : (m?.id || m?.name || '');
    const label = typeof m === 'string' ? m : (m?.label || m?.name || m?.id || '');
    const pricing = m?.pricing || getDetailedPricing(m, rawId, 'image');
    return {
      id: rawId,
      label,
      category: m?.category || 'image',
      capabilities: m?.capabilities,
      description: m?.description,
      pricing: pricing || undefined,
      price: pricing?.summary || m?.price || undefined,
      lab: m?.lab || provider
    };
  };

  if (provider === 'kie' || endpoint.includes('kie.ai')) {
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(attachImagePricing).filter(m => !!m.id);
    } else {
      candidates = [
        { id: '4o-image-api', label: '4o Image API (Kie.ai)' },
        { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)' },
        { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)' },
        { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)' },
        { id: 'seedream', label: 'Seedream (Kie.ai)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)' }
      ].map(attachImagePricing);
    }
  } else if (provider === 'openai') {
    candidates = [
      { id: 'dall-e-3', label: 'DALL-E 3 (OpenAI)' },
      { id: 'dall-e-2', label: 'DALL-E 2 (OpenAI)' }
    ];
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      const oaiImgModels = dynamicModels.filter(m => m.id && m.id.toLowerCase().includes('dall-e'));
      if (oaiImgModels.length > 0) {
        candidates = oaiImgModels.map(m => {
          const isD3 = m.id.toLowerCase().includes('dall-e-3');
          return {
            id: m.id,
            label: isD3 ? 'DALL-E 3 (OpenAI)' : 'DALL-E 2 (OpenAI)',
            pricing: m.pricing
          };
        });
      }
    }
    candidates = candidates.map(attachImagePricing);
  } else if (provider === 'requesty') {
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(attachImagePricing).filter(m => !!m.id);
    } else {
      candidates = [
        { id: 'openai/dall-e-2', label: 'openai/dall-e-2 (Img2Img & Inpaint)' },
        { id: 'stabilityai/stable-diffusion-xl-base-1.0', label: 'stabilityai/stable-diffusion-xl-base-1.0 (SDXL)' },
        { id: 'black-forest-labs/flux-1-schnell', label: 'black-forest-labs/flux-1-schnell (Flux)' },
        { id: 'azure/openai/gpt-image-1', label: 'azure/openai/gpt-image-1 (DALL-E 3 Proxy)' },
        { id: 'openai/dall-e-3', label: 'openai/dall-e-3' }
      ].map(attachImagePricing);
    }
  } else if (provider === 'cloudflare') {
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(attachImagePricing);
    } else {
      candidates = [
        { id: '@cf/runwayml/stable-diffusion-v1-5-inpainting', label: 'Cloudflare SD 1.5 Inpainting' },
        { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', label: 'Cloudflare SDXL 1.0' },
        { id: '@cf/black-forest-labs/flux-1-schnell', label: 'Cloudflare Flux 1 Schnell' },
        { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: 'Cloudflare SDXL Lightning' }
      ].map(attachImagePricing);
    }
  } else if (provider === 'stability') {
    candidates = [
      { id: 'sdxl-1.0', label: 'Stability SDXL 1.0' },
      { id: 'stable-diffusion-v1-6', label: 'Stability SD 1.6' }
    ].map(attachImagePricing);
  } else if (provider === 'civitai') {
    candidates = [
      { id: 'urn:air:sdxl:checkpoint:civitai:101055@128078', label: 'Civitai SDXL Checkpoint' }
    ].map(attachImagePricing);
  } else {
    // Custom endpoint
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(attachImagePricing);
    } else {
      candidates = [
        { id: 'dall-e-3', label: 'DALL-E 3' },
        { id: 'dall-e-2', label: 'DALL-E 2' },
        { id: 'sdxl-1.0', label: 'SDXL 1.0' }
      ].map(attachImagePricing);
    }
  }

  // Filter candidates by capability for current mode
  let filtered = candidates.filter(m => checkModelSupportsMode(m.id, mode, endpoint));

  // If active LoRAs are provided, filter models to only those compatible with LoRA baseModel
  if (Array.isArray(activeLoras) && activeLoras.length > 0) {
    const primaryBaseModel = activeLoras[0]?.baseModel || '';
    const loraCompatible = filtered.filter(m => isModelLoraCompatible(m.id, primaryBaseModel));
    // If compatible models are found, return only those; otherwise keep general filtered to avoid empty drop
    if (loraCompatible.length > 0) {
      return loraCompatible;
    }
  }

  return filtered;
}

/**
 * Intelligent endpoint and payload router for Kie.ai chat models.
 * Automatically handles model-specific endpoints (GPT-5.2, DeepSeek, Claude, Gemini, Grok, etc.)
 * and strips multi-vendor prefixes (e.g. from prior Requesty or Cloudflare use).
 */
/**
 * Dynamically resolves the maximum allowed output token limit per model architecture.
 * Prevents premature code truncation on long source files (e.g. Chrome extensions or multi-file scripts).
 */
export function resolveMaxTokens(model = '') {
  const m = String(model || '').toLowerCase();
  // Models supporting 16k output tokens
  if (m.includes('gpt-4o') || m.includes('gpt-5') || m.includes('codex') || m.includes('terra')) {
    return 16384;
  }
  // Claude 3.5 / 3.7 Sonnet & Opus (Haiku included – it is a Claude model)
  if (m.includes('claude') || m.includes('sonnet') || m.includes('opus') || m.includes('haiku')) {
    return 8192;
  }
  // DeepSeek V3 / R1 (R1 uses several thousand tokens for reasoning before emitting code)
  if (m.includes('deepseek') || m.includes('r1') || m.includes('reasoner')) {
    return 8192;
  }
  // Gemini 1.5 / 2.0 / 3.x
  if (m.includes('gemini')) {
    return 8192;
  }
  // Default for modern high-capacity coding models
  return 8192;
}

export function resolveKieChatConfig({ endpoint, model, apiKey, sysPrompt, cleanMessages, tools, tool_choice }) {
  let cleanModel = (model || 'gpt-5-2').trim();
  // Strip provider prefixes (e.g. "openai/gpt-4o" -> "gpt-4o", "anthropic/claude-3-5-sonnet" -> "claude-3-5-sonnet")
  if (cleanModel.includes('/')) {
    cleanModel = cleanModel.split('/').pop().trim();
  }

  const mLower = cleanModel.toLowerCase();
  let targetModel = cleanModel;
  let requestUrl = endpoint || 'https://api.kie.ai/openai/v1/chat/completions';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  const messageList = [
    ...(sysPrompt ? [{ role: 'system', content: sysPrompt }] : []),
    ...cleanMessages
  ];

  const maxTokens = resolveMaxTokens(cleanModel);

  let payload = {
    model: targetModel,
    stream: true,
    temperature: 0.7,
    max_tokens: maxTokens,
    messages: messageList
  };

  // Route 1: GPT-5.2 Universal (must be gpt-5-2 with dashes on Kie.ai)
  if (mLower === 'gpt-5.2' || mLower === 'gpt-5-2' || mLower === 'gpt-5' || mLower.startsWith('gpt-5')) {
    targetModel = 'gpt-5-2';
    requestUrl = 'https://api.kie.ai/gpt-5-2/v1/chat/completions';
    payload.model = targetModel;
  }
  // Route 1b: GPT-6.1 Terra & Codex on Kie.ai (uses /codex/v1/responses)
  else if (mLower.includes('terra') || mLower.startsWith('gpt-6')) {
    requestUrl = 'https://api.kie.ai/codex/v1/responses';
    targetModel = cleanModel;
    payload = {
      model: targetModel,
      stream: true,
      temperature: 0.7,
      max_tokens: maxTokens,
      input: messageList,
      messages: messageList
    };
  }
  // Route 2: DeepSeek V4+ (uses /openai/v1/responses) & legacy DeepSeek (OpenAI chat completions)
  else if (mLower.includes('deepseek')) {
    targetModel = cleanModel;
    if (mLower.includes('v4')) {
      requestUrl = 'https://api.kie.ai/openai/v1/responses';
      payload = {
        model: targetModel,
        stream: true,
        input: messageList
      };
    } else {
      requestUrl = 'https://api.kie.ai/openai/v1/chat/completions';
      payload = {
        model: targetModel,
        stream: true,
        temperature: 0.7,
        max_tokens: maxTokens,
        messages: messageList
      };
    }
  }
  // Route 3: Claude Anthropic Models (uses Anthropic Messages API on Kie.ai)
  else if (mLower.includes('claude')) {
    requestUrl = 'https://api.kie.ai/claude/v1/messages';
    targetModel = cleanModel;
    headers['anthropic-version'] = '2023-06-01';
    headers['x-api-key'] = apiKey;
    payload = {
      model: targetModel,
      stream: true,
      temperature: 0.7,
      max_tokens: maxTokens,
      messages: cleanMessages.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content
      })),
      ...(sysPrompt ? { system: sysPrompt } : {})
    };
  }
  // Route 4: Gemini Models (uses dedicated Gemini completions endpoint)
  else if (mLower.includes('gemini')) {
    if (mLower.includes('flash')) {
      requestUrl = 'https://api.kie.ai/gemini-3-6-flash-openai/v1/chat/completions';
      targetModel = 'gemini-3-6-flash-openai';
    } else {
      requestUrl = 'https://api.kie.ai/gemini-3.1-pro/v1/chat/completions';
      targetModel = 'gemini-3.1-pro';
    }
    payload.model = targetModel;
    payload.max_tokens = maxTokens;
  }
  // Route 5: Grok (xAI responses)
  else if (mLower.includes('grok')) {
    requestUrl = 'https://api.kie.ai/xai/v1/responses';
    targetModel = cleanModel;
    payload = {
      model: targetModel,
      stream: true,
      temperature: 0.7,
      max_tokens: maxTokens,
      input: messageList,
      messages: messageList
    };
  }
  // Route 6: OpenAI Native Models (gpt-4o, gpt-4o-mini, o1, etc.)
  else if (mLower.includes('gpt-4') || mLower.startsWith('o1') || mLower.startsWith('o3')) {
    requestUrl = 'https://api.kie.ai/openai/v1/chat/completions';
    targetModel = cleanModel;
    payload.model = targetModel;
  }
  // Route 7: Any other model sends to standard openai chat completions preserving the exact model ID
  else {
    requestUrl = endpoint || 'https://api.kie.ai/openai/v1/chat/completions';
    targetModel = cleanModel;
    payload.model = targetModel;
  }

  // Attach tools configuration if provided
  if (Array.isArray(tools) && tools.length > 0) {
    if (mLower.includes('claude')) {
      payload.tools = openaiToolsToAnthropicTools(tools);
    } else {
      payload.tools = tools;
      if (tool_choice) payload.tool_choice = tool_choice;
    }
  }

  return { requestUrl, targetModel, headers, payload };
}

function extractReasoningDelta(json) {
  if (!json || typeof json !== 'object') return '';
  const delta = json.choices?.[0]?.delta;
  const candidates = [
    typeof delta?.reasoning_content === 'string' ? delta.reasoning_content : '',
    typeof delta?.reasoning === 'string' ? delta.reasoning : '',
    json.type === 'content_block_delta' && json.delta?.type === 'thinking_delta' && typeof json.delta.thinking === 'string'
      ? json.delta.thinking
      : '',
    json.type === 'content_block_start' && json.content_block?.type === 'thinking' && typeof json.content_block.thinking === 'string'
      ? json.content_block.thinking
      : ''
  ];
  return candidates.find(Boolean) || '';
}

export function hasIncompleteCodeOutput(text) {
  if (!text || typeof text !== 'string') return false;
  const openFileBlocks = (text.match(/<<<FILE:/g) || []).length;
  const closeFileBlocks = (text.match(/<<<END_FILE>>>/g) || []).length;
  const openXmlFiles = (text.match(/<file\s+path=/gi) || []).length;
  const closeXmlFiles = (text.match(/<\/file>/gi) || []).length;
  if (openFileBlocks > closeFileBlocks || openXmlFiles > closeXmlFiles) return true;
  const fenceLines = (text.match(/^\s*```/gm) || []).length;
  return fenceLines % 2 === 1;
}

async function executeStreamFetch({
  requestUrl,
  headers,
  payload,
  cleanKey,
  isKie,
  corsMode,
  signal,
  onDelta,
  onToolDelta,
  onReasoning,
  autoContinueOnLength = true,
  continuationCount = 0
}) {
  let response;
  try {
    response = await fetch(requestUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal
    });
  } catch (netErr) {
    if (signal?.aborted) throw netErr;
    const isLocal = requestUrl.includes('localhost') || requestUrl.includes('127.0.0.1') || requestUrl.includes('0.0.0.0') || requestUrl.includes('::1');
    // Fallback to /api/chat proxy if direct fetch fails (e.g. browser CORS restrictions or extensions), but never for local endpoints
    if (!isLocal && requestUrl !== '/api/chat' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
      console.warn('Direct fetch failed, falling back to /api/chat proxy:', netErr.message);
      const proxyHeaders = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cleanKey}`,
        'x-api-endpoint': requestUrl
      };
      if (headers['anthropic-version']) proxyHeaders['anthropic-version'] = headers['anthropic-version'];
      if (headers['x-api-key']) proxyHeaders['x-api-key'] = headers['x-api-key'];

      response = await fetch('/api/chat', {
        method: 'POST',
        headers: proxyHeaders,
        body: JSON.stringify(payload),
        signal
      });
    } else {
      throw netErr;
    }
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    let errMsg = `HTTP ${response.status}: ${response.statusText}`;
    let errCode = response.status;
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.msg || errJson.error?.message || errJson.error || errJson.message || errMsg;
      if (errJson.code) errCode = errJson.code;
    } catch {
      if (errText) errMsg = errText;
    }

    // Graceful fallback: If tools parameter is rejected by upstream (e.g. 400 with 'tools' or 'unrecognized field')
    if (payload?.tools && (response.status === 400 || response.status === 422)) {
      const lowerErr = errMsg.toLowerCase();
      if (lowerErr.includes('tool') || lowerErr.includes('function') || lowerErr.includes('unrecognized') || lowerErr.includes('extra_forbidden') || lowerErr.includes('schema')) {
        console.warn('[executeStreamFetch] Upstream model does not support tools parameter, falling back to text mode:', errMsg);
        const fallbackPayload = { ...payload };
        delete fallbackPayload.tools;
        delete fallbackPayload.tool_choice;
        return await executeStreamFetch({
          requestUrl,
          headers,
          payload: fallbackPayload,
          cleanKey,
          isKie,
          corsMode,
          signal,
          onDelta,
          onToolDelta,
          onReasoning,
          autoContinueOnLength
        });
      }
    }

    if (payload?.temperature !== undefined && (response.status === 400 || response.status === 422)) {
      const lowerErr = errMsg.toLowerCase();
      if (lowerErr.includes('omit temperature') || (lowerErr.includes('temperature') && (lowerErr.includes('unsupported') || lowerErr.includes('not supported') || lowerErr.includes('not allowed')))) {
        console.warn('[executeStreamFetch] Upstream model rejected temperature parameter, retrying without temperature:', errMsg);
        const fallbackPayload = { ...payload };
        delete fallbackPayload.temperature;
        return await executeStreamFetch({
          requestUrl,
          headers,
          payload: fallbackPayload,
          cleanKey,
          isKie,
          corsMode,
          signal,
          onDelta,
          onToolDelta,
          onReasoning,
          autoContinueOnLength
        });
      }
    }

    const err = new Error(errMsg);
    err.code = errCode;
    throw err;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let accumulatedReasoning = '';
  let sawReasoningDelta = false;
  let buffer = '';
  let rawBodyText = '';
  let loopTerminated = false;
  const activeToolCalls = {};
  let lastFinishReason = null;
  // Diagnostics: remember what the upstream actually sent so an empty turn can be explained.
  let sawSseData = false;
  let sawAnyEvent = false;
  let sawTextDelta = false;
  let sawToolDelta = false;
  let lastEventType = '';
  let lastEventKeys = '';

  // Repetition Loop Protection helper:
  // Detects if the model gets stuck in a genuine runaway repetition loop (generating identical blocks 3+ times consecutively).
  // Requiring 3 consecutive identical occurrences prevents false positives on valid repetitive source code (e.g. switch-cases, comments, tables).
  const checkForRepetitionLoop = (text) => {
    if (!text || text.length < 300) return 0;
    // Check for identical repeated blocks of length 30 to 300 characters repeating at least 3 times back-to-back
    const maxLen = Math.min(300, Math.floor(text.length / 3));
    for (let len = 30; len <= maxLen; len++) {
      const part1 = text.slice(-len);
      const part2 = text.slice(-2 * len, -len);
      const part3 = text.slice(-3 * len, -2 * len);
      if (part1 === part2 && part2 === part3) {
        return len;
      }
    }
    return 0;
  };

  while (!loopTerminated) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    buffer += chunk;
    rawBodyText += chunk;

    // Check if the upstream returned an error JSON payload with HTTP 200 (e.g. Kie.ai code 401/422/429)
    if (buffer.trim().startsWith('{') && !buffer.includes('data:')) {
      try {
        const errJson = JSON.parse(buffer.trim());
        if (errJson.code && errJson.code !== 200 && errJson.code !== '200') {
          const errMsg = errJson.msg || errJson.message || `Code ${errJson.code}`;
          const err = new Error(`Kie.ai Fehler (Code ${errJson.code}): ${errMsg}`);
          err.code = errJson.code;
          err.rawJson = errJson;
          throw err;
        }
        if (errJson.error) {
          const errMsg = errJson.error?.message || errJson.error;
          if (payload?.temperature !== undefined && (response.status === 400 || response.status === 422)) {
      const lowerErr = errMsg.toLowerCase();
      if (lowerErr.includes('omit temperature') || (lowerErr.includes('temperature') && (lowerErr.includes('unsupported') || lowerErr.includes('not supported') || lowerErr.includes('not allowed')))) {
        console.warn('[executeStreamFetch] Upstream model rejected temperature parameter, retrying without temperature:', errMsg);
        const fallbackPayload = { ...payload };
        delete fallbackPayload.temperature;
        return await executeStreamFetch({
          requestUrl,
          headers,
          payload: fallbackPayload,
          cleanKey,
          isKie,
          corsMode,
          signal,
          onDelta,
          onToolDelta,
          onReasoning,
          autoContinueOnLength
        });
      }
    }

    const err = new Error(errMsg);
          err.rawJson = errJson;
          throw err;
        }
      } catch (e) {
        if (e.code || e.rawJson || e.message.includes('Kie.ai') || e.message.includes('Fehler')) throw e;
      }
    }

    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]' || trimmed.startsWith('event: ')) continue;
      if (trimmed.startsWith('data:')) {
        sawSseData = true;
        try {
          const json = JSON.parse(trimmed.slice(5).trim());
          sawAnyEvent = true;
          if (json.type) lastEventType = String(json.type);
          lastEventKeys = Object.keys(json).slice(0, 8).join(',');

          // 1. Extract streaming Tool Calls (OpenAI / DeepSeek / Ollama format)
          const deltaToolCalls = json.choices?.[0]?.delta?.tool_calls;
          if (Array.isArray(deltaToolCalls)) {
            sawToolDelta = true;
            for (const tc of deltaToolCalls) {
              const idx = tc.index ?? 0;
              if (!activeToolCalls[idx]) {
                activeToolCalls[idx] = {
                  id: tc.id || `call_${idx}_${Date.now()}`,
                  type: 'function',
                  function: {
                    name: tc.function?.name || '',
                    arguments: ''
                  }
                };
              }
              if (tc.id) activeToolCalls[idx].id = tc.id;
              if (tc.function?.name) activeToolCalls[idx].function.name += tc.function.name;
              if (tc.function?.arguments) activeToolCalls[idx].function.arguments += tc.function.arguments;
            }
            if (typeof onToolDelta === 'function') {
              onToolDelta(Object.values(activeToolCalls));
            }
          }

          // 2. Anthropic Tool Use SSE events
          if (json.type === 'content_block_start' && json.content_block?.type === 'tool_use') {
            const idx = json.index ?? Object.keys(activeToolCalls).length;
            activeToolCalls[idx] = {
              id: json.content_block.id || `call_${idx}`,
              type: 'function',
              function: {
                name: json.content_block.name || '',
                arguments: ''
              }
            };
            if (typeof onToolDelta === 'function') {
              onToolDelta(Object.values(activeToolCalls));
            }
          } else if (json.type === 'content_block_delta' && json.delta?.type === 'input_json_delta') {
            const idx = json.index ?? (Object.keys(activeToolCalls).length - 1);
            if (activeToolCalls[idx]) {
              activeToolCalls[idx].function.arguments += (json.delta.partial_json || '');
              if (typeof onToolDelta === 'function') {
                onToolDelta(Object.values(activeToolCalls));
              }
            }
          } else if (json.type === 'content_block_start' && json.content_block?.type === 'text' && json.content_block?.text) {
            // Anthropic may deliver the first text chunk inline in content_block_start.
            const startText = json.content_block.text;
            if (startText) {
              sawTextDelta = true;
              accumulated += startText;
              onDelta(accumulated, startText);
            }
          }

          // 3. Track finish reason
          const finish = json.choices?.[0]?.finish_reason || json.finish_reason || json.delta?.stop_reason || json.stop_reason;
          if (finish) {
            lastFinishReason = finish === 'max_tokens' ? 'length' : finish;
          }

          // 4. Extract reasoning/thinking separately so it never mixes with the visible answer
          const reasoningDelta = extractReasoningDelta(json);
          if (reasoningDelta) {
            sawReasoningDelta = true;
            accumulatedReasoning += reasoningDelta;
            if (typeof onReasoning === 'function') {
              onReasoning(accumulatedReasoning, reasoningDelta);
            }
          }

          // 5. Extract streaming text content (final answer only)
          const delta = json.choices?.[0]?.delta?.content
            || json.choices?.[0]?.text
            || (typeof json.delta === 'string' ? json.delta : '')
            || json.delta?.text
            || json.text
            || json.part?.text
            || json.item?.content?.[0]?.text
            || json.response?.output?.[0]?.content?.[0]?.text
            || (json.type === 'content_block_delta' && json.delta?.type === 'text_delta' ? json.delta.text : '')
            || '';
          if (delta) {
            sawTextDelta = true;
            // Skip duplicate full-message chunks emitted by some gateways (e.g. Kie.ai Grok)
            if (delta.length >= 20 && accumulated.endsWith(delta)) {
              continue;
            }
            accumulated += delta;

            // Repetition Loop Protection: intercept runaway token degeneration
            const loopLen = checkForRepetitionLoop(accumulated);
            if (loopLen > 0) {
              console.warn(`[executeStreamFetch] Repetition loop detected (${loopLen} chars). Truncating duplicate and stopping stream.`);
              accumulated = accumulated.slice(0, -loopLen).trim();
              onDelta(accumulated, '');
              loopTerminated = true;
              try { reader.cancel(); } catch {}
              break;
            }

            onDelta(accumulated, delta);
          }
        } catch {
          // Ignore incomplete chunks
        }
      }
    }
  }

  // Fallback: If buffer or rawBodyText had a non-streaming JSON response or non-SSE text
  if (!accumulated && Object.keys(activeToolCalls).length === 0) {
    const candidateText = (buffer.trim() || rawBodyText.trim());
    if (candidateText) {
      // 1. Check if candidateText is an SSE stream (e.g. buffered or delayed events)
      if (candidateText.includes('data:')) {
        const collectReasoning = !sawReasoningDelta;
        const sseLines = candidateText.split('\n');
        for (const l of sseLines) {
          const tr = l.trim();
          if (tr.startsWith('data:') && tr !== 'data: [DONE]') {
            try {
              const j = JSON.parse(tr.slice(5).trim());
              const rd = collectReasoning ? extractReasoningDelta(j) : '';
              if (rd) {
                sawReasoningDelta = true;
                accumulatedReasoning += rd;
              }
              const d = j.choices?.[0]?.delta?.content
                || j.choices?.[0]?.text
                || (typeof j.delta === 'string' ? j.delta : '')
                || j.delta?.text
                || j.text
                || j.response?.output?.[0]?.content?.[0]?.text
                || (j.type === 'content_block_delta' && j.delta?.type === 'text_delta' ? j.delta.text : '')
                || '';
              if (d) accumulated += d;

              const deltaTc = j.choices?.[0]?.delta?.tool_calls;
              if (Array.isArray(deltaTc)) {
                for (const tc of deltaTc) {
                  const idx = tc.index ?? 0;
                  if (!activeToolCalls[idx]) {
                    activeToolCalls[idx] = {
                      id: tc.id || `call_${idx}`,
                      type: 'function',
                      function: { name: tc.function?.name || '', arguments: '' }
                    };
                  }
                  if (tc.function?.arguments) activeToolCalls[idx].function.arguments += tc.function.arguments;
                }
              }
            } catch {}
          }
        }
        if (collectReasoning && accumulatedReasoning && typeof onReasoning === 'function') {
          onReasoning(accumulatedReasoning, accumulatedReasoning);
        }
        if (accumulated || Object.keys(activeToolCalls).length > 0) {
          if (accumulated) onDelta(accumulated, accumulated);
          if (typeof onToolDelta === 'function' && Object.keys(activeToolCalls).length > 0) {
            onToolDelta(Object.values(activeToolCalls));
          }
        }
      }

      // 2. Direct JSON object
      try {
        const fullJson = JSON.parse(candidateText);
        if (fullJson.code && fullJson.code !== 200 && fullJson.code !== '200') {
          const errMsg = fullJson.msg || fullJson.message || `Code ${fullJson.code}`;
          const err = new Error(`Kie.ai Fehler (Code ${fullJson.code}): ${errMsg}`);
          err.code = fullJson.code;
          err.rawJson = fullJson;
          throw err;
        }
        if (fullJson.error) {
          const errMsg = fullJson.error?.message || fullJson.error;
          if (payload?.temperature !== undefined && (response.status === 400 || response.status === 422)) {
      const lowerErr = errMsg.toLowerCase();
      if (lowerErr.includes('omit temperature') || (lowerErr.includes('temperature') && (lowerErr.includes('unsupported') || lowerErr.includes('not supported') || lowerErr.includes('not allowed')))) {
        console.warn('[executeStreamFetch] Upstream model rejected temperature parameter, retrying without temperature:', errMsg);
        const fallbackPayload = { ...payload };
        delete fallbackPayload.temperature;
        return await executeStreamFetch({
          requestUrl,
          headers,
          payload: fallbackPayload,
          cleanKey,
          isKie,
          corsMode,
          signal,
          onDelta,
          onToolDelta,
          onReasoning,
          autoContinueOnLength
        });
      }
    }

    const err = new Error(errMsg);
          err.rawJson = fullJson;
          throw err;
        }

        const msg = fullJson.choices?.[0]?.message;
        if (msg?.tool_calls && Array.isArray(msg.tool_calls)) {
          for (let i = 0; i < msg.tool_calls.length; i++) {
            activeToolCalls[i] = msg.tool_calls[i];
          }
          if (typeof onToolDelta === 'function') {
            onToolDelta(Object.values(activeToolCalls));
          }
        }

        const msgReasoning = typeof msg?.reasoning_content === 'string'
          ? msg.reasoning_content
          : (typeof msg?.reasoning === 'string' ? msg.reasoning : '');
        if (!sawReasoningDelta && msgReasoning) {
          sawReasoningDelta = true;
          accumulatedReasoning = msgReasoning;
          if (typeof onReasoning === 'function') {
            onReasoning(accumulatedReasoning, accumulatedReasoning);
          }
        }

        const reply = fullJson.choices?.[0]?.message?.content
          || fullJson.choices?.[0]?.text
          || fullJson.response?.output?.[0]?.content?.[0]?.text
          || fullJson.response
          || fullJson.data?.content
          || '';
        if (reply) {
          accumulated = reply;
          onDelta(accumulated, reply);
        } else if (Object.keys(activeToolCalls).length === 0) {
          console.warn('[streamChatCompletion] Received JSON without standard text choices or tool calls:', fullJson);
          const providerLabel = isKie ? 'Kie.ai' : 'Der API-Endpunkt';
          throw new Error(`${providerLabel} meldete: ${JSON.stringify(fullJson)}`);
        }
      } catch (e) {
        if (e.code || e.rawJson || e.message.includes('Kie.ai') || e.message.includes('Fehler') || e.message.includes('meldete')) throw e;
        // The body is an SSE stream (event:/data: lines) that simply could not be parsed
        // as a single JSON object – that is not a "raw non-JSON response" error.
        if (candidateText.includes('data:') || candidateText.startsWith('event:')) {
          console.warn('[streamChatCompletion] SSE body could not be reduced to a single JSON object; keeping streamed content.', {
            chars: accumulated.length,
            toolCalls: Object.keys(activeToolCalls).length,
            preview: candidateText.slice(0, 200)
          });
        } else {
          console.warn('[streamChatCompletion] Raw non-JSON response received:', candidateText);
          const providerLabel = isKie ? 'Kie.ai' : 'dem API-Endpunkt';
          throw new Error(i18nT('services.api.unexpectedResponse', { provider: providerLabel, preview: candidateText.slice(0, 150) }));
        }
      }
    }
  }

  let toolCallsList = Object.values(activeToolCalls);

  // Auto-Continue Loop: Output hit the token limit or a file/code block was left unclosed.
  const incompleteCodeOutput = hasIncompleteCodeOutput(accumulated);
  if ((lastFinishReason === 'length' || incompleteCodeOutput) && autoContinueOnLength && continuationCount < 2 && !signal?.aborted) {
    const continueReason = lastFinishReason === 'length'
      ? 'Output token limit hit (finish_reason: length)'
      : 'Incomplete file/code block detected';
    console.warn(`[executeStreamFetch] ${continueReason}. Auto-continuing generation (Pass ${continuationCount + 1})...`);
    try {
      const continuationMessages = [
        ...(payload.messages || []),
        { role: 'assistant', content: accumulated },
        {
          role: 'user',
          content: i18nT('services.api.continuationPrompt')
        }
      ];

      const continuationPayload = {
        ...payload,
        messages: continuationMessages
      };

      const continuationResult = await executeStreamFetch({
        requestUrl,
        headers,
        payload: continuationPayload,
        cleanKey,
        isKie,
        corsMode,
        signal,
        onDelta: (subAccumulated, delta) => {
          const combined = accumulated + subAccumulated;
          if (typeof onDelta === 'function') {
            onDelta(combined, delta);
          }
        },
        onToolDelta: (subTools) => {
          if (typeof onToolDelta === 'function') {
            const combinedTools = [...toolCallsList, ...(Array.isArray(subTools) ? subTools : Object.values(subTools))];
            onToolDelta(combinedTools);
          }
        },
        onReasoning: (subReasoning, reasoningDelta) => {
          if (typeof onReasoning === 'function') {
            onReasoning(accumulatedReasoning + subReasoning, reasoningDelta);
          }
        },
        autoContinueOnLength: true,
        continuationCount: continuationCount + 1
      });

      if (continuationResult) {
        accumulated += (continuationResult.content || String(continuationResult));
        accumulatedReasoning += (continuationResult.reasoning || '');
        if (continuationResult.toolCalls && Array.isArray(continuationResult.toolCalls)) {
          toolCallsList = [...toolCallsList, ...continuationResult.toolCalls];
        }
        lastFinishReason = continuationResult.finishReason || 'stop';
      }
    } catch (contErr) {
      console.warn('[executeStreamFetch] Auto-continue attempt encountered an error:', contErr);
    }
  }

  if (!accumulated && !accumulatedReasoning && toolCallsList.length === 0) {
    const providerLabel = isKie ? i18nT('services.api.providerKie') : i18nT('services.api.providerSelectedEndpoint');
    // Explain WHY the turn was empty instead of a generic "no response" message.
    const diag = {
      status: response.status,
      contentType: response.headers.get('content-type') || '',
      sawSseData,
      sawAnyEvent,
      sawTextDelta,
      sawToolDelta,
      lastEventType,
      lastEventKeys,
      finishReason: lastFinishReason,
      rawPreview: (rawBodyText || buffer || '').trim().slice(0, 300)
    };
    console.warn('[executeStreamFetch] Empty turn diagnostics:', diag);
    const err = new Error(i18nT('services.api.noTextOrToolResponse', { provider: providerLabel }));
    err.diagnostics = diag;
    throw err;
  }

  const resultObj = {
    content: accumulated,
    reasoning: accumulatedReasoning,
    toolCalls: toolCallsList,
    tool_calls: toolCallsList,
    finishReason: lastFinishReason,
    finish_reason: lastFinishReason,
    toString() {
      return this.content;
    },
    valueOf() {
      return this.content;
    },
    trim() {
      return this.content.trim();
    },
    slice(...args) {
      return this.content.slice(...args);
    },
    startsWith(...args) {
      return this.content.startsWith(...args);
    },
    includes(...args) {
      return this.content.includes(...args);
    }
  };

  return resultObj;
}

function shouldOmitTemperature(model = '') {
  const m = String(model || '').toLowerCase();
  return (
    /(^|\/)o[134](-|$)/.test(m) ||
    m.includes('gpt-5') ||
    m.includes('gpt-6') ||
    m.includes('deepseek') ||
    m.includes('glm')
  );
}

const ONE_MIN_MAX_CHUNK_CHARS = 85000;
const ONE_MIN_TRIGGER_CHARS = 90000;
const GENERAL_MAX_CHUNK_CHARS = 350000;
const GENERAL_TRIGGER_CHARS = 400000;

function splitTextIntoChunks(text, maxChars = ONE_MIN_MAX_CHUNK_CHARS) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    if (text.length - start <= maxChars) {
      chunks.push(text.slice(start));
      break;
    }
    let end = start + maxChars;
    const minBreak = start + Math.floor(maxChars * 0.8);
    const lastNewline = text.lastIndexOf('\n', end);
    if (lastNewline >= minBreak) {
      end = lastNewline + 1;
    }
    chunks.push(text.slice(start, end));
    start = end;
  }
  return chunks;
}

function buildChunkedMessages(messageArray, isAnthropicMessages) {
  if (!isAnthropicMessages) {
    return { messages: messageArray };
  }
  const systemText = messageArray
    .filter(m => m.role === 'system' && m.content)
    .map(m => (typeof m.content === 'string' ? m.content : ''))
    .filter(Boolean)
    .join('\n\n');
  const messages = messageArray
    .filter(m => m.role !== 'system')
    .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
  return systemText ? { messages, system: systemText } : { messages };
}

async function runChunkedMapReduce({
  requestUrl,
  headers,
  model,
  messageList,
  tools,
  tool_choice,
  cleanKey,
  corsMode,
  signal,
  onDelta,
  onToolDelta,
  onReasoning,
  autoContinueOnLength,
  isAnthropicMessages = false,
  maxRequestChars = Infinity,
  triggerChars = ONE_MIN_TRIGGER_CHARS,
  maxChunkChars = ONE_MIN_MAX_CHUNK_CHARS
}) {
  const fallbackModel = isAnthropicMessages ? 'claude-3-7-sonnet' : 'gpt-4o';
  const lastUserMsg = [...messageList].reverse().find(m => m.role === 'user' && typeof m.content === 'string');
  const taskHint = lastUserMsg
    ? lastUserMsg.content.slice(0, 500)
    : 'Analysiere und bearbeite den folgenden Inhalt.';

  const reducedMessages = [];
  const chunkedEntries = [];
  for (const msg of messageList) {
    if (typeof msg.content !== 'string' || msg.content.length <= triggerChars) {
      reducedMessages.push(msg);
      continue;
    }

    const chunks = splitTextIntoChunks(msg.content, maxChunkChars);
    const partialResults = [];

    for (let i = 0; i < chunks.length; i++) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      // executeStreamFetch invokes onDelta(accumulated, delta) — assign the
      // accumulated buffer rather than concatenating it (prevents quadratic
      // growth and garbled/repeated sub-chat output).
      let chunkResult = '';
      const subMessages = [
        {
          role: 'system',
          content: `Du bist ein versteckter Analyse-Unterchat (Teil ${i + 1} von ${chunks.length}). Extrahiere und bearbeite alle relevanten Informationen, Code-Stellen und Details aus diesem Abschnitt für die Hauptaufgabe. Antworte präzise und kompakt.`
        },
        {
          role: 'user',
          content: `Hauptaufgabe (Kontext):\n${taskHint}\n\n---\nAbschnitt ${i + 1}/${chunks.length}:\n${chunks[i]}`
        }
      ];
      const subPayload = {
        model: model || fallbackModel,
        stream: true,
        ...(shouldOmitTemperature(model) ? {} : { temperature: 0.4 }),
        max_tokens: resolveMaxTokens(model),
        ...buildChunkedMessages(subMessages, isAnthropicMessages)
      };

      // Anthropic requires max_tokens to be a positive integer and rejects
      // requests without it; keep the sub-chat budget explicit and bounded.
      if (isAnthropicMessages) {
        subPayload.max_tokens = Math.max(256, Math.min(subPayload.max_tokens || 4096, 4096));
      }

      try {
        await executeStreamFetch({
          requestUrl,
          headers,
          payload: subPayload,
          cleanKey,
          isKie: false,
          corsMode,
          signal,
          onDelta: (accumulated) => {
            chunkResult = typeof accumulated === 'string'
              ? accumulated
              : (accumulated?.content || String(accumulated || ''));
          },
          autoContinueOnLength: false
        });
      } catch (chunkErr) {
        if (chunkErr?.name === 'AbortError' || signal?.aborted) throw chunkErr;
        // A single failing sub-chat must not abort the whole request: fall back
        // to a compact raw excerpt so the reduce step still receives context.
        console.warn(`[runChunkedMapReduce] Sub-chat ${i + 1}/${chunks.length} failed:`, chunkErr?.message, chunkErr?.diagnostics || '');
        chunkResult = chunkResult.trim() || chunks[i].slice(0, 4000);
      }

      partialResults.push(`### Teil ${i + 1}/${chunks.length}\n${chunkResult.trim()}`);
    }

    let combined = `Die ursprüngliche Nachricht (${msg.content.length.toLocaleString()} Zeichen) wurde über ${chunks.length} versteckte Unterchats analysiert. Hier sind die Teilergebnisse:\n\n${partialResults.join('\n\n')}`;
    if (combined.length > maxChunkChars) {
      combined = combined.slice(0, maxChunkChars);
    }
    const reducedMsg = { role: msg.role, content: combined };
    reducedMessages.push(reducedMsg);
    chunkedEntries.push(reducedMsg);
  }

  // 1min.ai caps the whole request (messages + serialized tools) at 100k chars.
  // Shrink the synthesized results so the reduce request stays under that limit.
  if (Number.isFinite(maxRequestChars)) {
    const toolsChars = Array.isArray(tools) ? JSON.stringify(tools).length : 0;
    const chunkedChars = chunkedEntries.reduce((sum, m) => sum + m.content.length, 0);
    const otherChars = reducedMessages.reduce((sum, m) => {
      if (chunkedEntries.includes(m)) return sum;
      return sum + (typeof m.content === 'string' ? m.content.length : 0);
    }, 0);
    const budget = Math.max(20000, maxRequestChars - toolsChars - otherChars - 2000);
    if (chunkedChars > budget) {
      const per = Math.floor(budget / Math.max(1, chunkedEntries.length));
      for (const m of chunkedEntries) {
        if (m.content.length > per) m.content = m.content.slice(0, per);
      }
    }
  }

  const finalPayload = {
    model: model || fallbackModel,
    stream: true,
    ...(shouldOmitTemperature(model) ? {} : { temperature: 0.7 }),
    max_tokens: resolveMaxTokens(model),
    ...buildChunkedMessages(reducedMessages, isAnthropicMessages)
  };
  if (Array.isArray(tools) && tools.length > 0) {
    if (isAnthropicMessages) {
      finalPayload.tools = openaiToolsToAnthropicTools(tools);
    } else {
      finalPayload.tools = tools;
      if (tool_choice) finalPayload.tool_choice = tool_choice;
    }
  }

  return await executeStreamFetch({
    requestUrl,
    headers,
    payload: finalPayload,
    cleanKey,
    isKie: false,
    corsMode,
    signal,
    onDelta,
    onToolDelta,
    onReasoning,
    autoContinueOnLength
  });
}

export async function streamChatCompletion({
  messages,
  endpoint,
  apiKey,
  model,
  sysPrompt,
  tools,
  tool_choice,
  corsMode = 'auto',
  onDelta,
  onToolDelta,
  onReasoning,
  autoContinueOnLength = true,
  signal,
  censorshipEnabled = false
}) {
  const cleanKey = (apiKey || '').trim();
  const rawEndpoint = endpoint || 'https://api.kie.ai/openai/v1/chat/completions';
  const isKie = rawEndpoint.includes('kie.ai');

  const effectiveSysPrompt = (!censorshipEnabled && sysPrompt)
    ? `${sysPrompt}\n\n${i18nT('services.api.uncensoredSuffix')}`
    : sysPrompt;

  const cleanMessages = (messages || [])
    .filter(m => m && ((m.content && String(m.content).trim()) || (Array.isArray(m.images) && m.images.length > 0) || Array.isArray(m.content)))
    // Exclude prior internal error messages so they don't break message schemas or confuse the model
    .filter(m => {
      if (Array.isArray(m.content)) return true;
      const txt = String(m.content || '').trim();
      return !txt.startsWith('[Fehler: Kie.ai') && !txt.startsWith('[Fehler: Verbindung');
    })
    .map(m => {
      const role = m.role || 'user';
      if (Array.isArray(m.content)) {
        return { role, content: m.content };
      }
      if (Array.isArray(m.images) && m.images.length > 0) {
        const parts = [];
        const text = String(m.content || '').trim();
        if (text) {
          parts.push({ type: 'text', text });
        }
        for (const imgUrl of m.images) {
          if (imgUrl) {
            parts.push({ type: 'image_url', image_url: { url: imgUrl } });
          }
        }
        return { role, content: parts };
      }
      return { role, content: String(m.content) };
    })
    // Keep last 10 messages max to prevent token buffer overflow on Kie.ai
    .slice(-10);

  if (isKie) {
    const config = resolveKieChatConfig({
      endpoint: rawEndpoint,
      model,
      apiKey: cleanKey,
      sysPrompt: effectiveSysPrompt,
      cleanMessages,
      tools,
      tool_choice
    });

    try {
      return await executeStreamFetch({
        requestUrl: config.requestUrl,
        headers: config.headers,
        payload: config.payload,
        cleanKey,
        isKie: true,
        corsMode,
        signal,
        onDelta,
        onToolDelta,
        onReasoning,
        autoContinueOnLength
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      // Transparent error reporting: do not silently switch models
      const prefix = config.targetModel ? `[Modell "${config.targetModel}"] ` : '';
      const enhancedErr = new Error(`${prefix}${err.message}`);
      enhancedErr.code = err.code;
      enhancedErr.rawJson = err.rawJson;
      throw enhancedErr;
    }
  }

  // Non-Kie (OpenAI, Anthropic / MWAPI, Cloudflare, Requesty, Ollama, LM Studio, etc.)
  const isLocal = rawEndpoint.includes('localhost') || rawEndpoint.includes('127.0.0.1');
  const isAnthropicMessages = rawEndpoint.includes('anthropic.com') || rawEndpoint.includes('mwapi.dev') || rawEndpoint.endsWith('/v1/messages');
  let requestUrl = rawEndpoint;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': cleanKey ? `Bearer ${cleanKey}` : undefined
  };
  if (!cleanKey) {
    delete headers['Authorization'];
  }
  if (isAnthropicMessages) {
    if (cleanKey) headers['x-api-key'] = cleanKey;
    headers['anthropic-version'] = '2023-06-01';
  }

  if (!isLocal && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
    requestUrl = '/api/chat';
    headers['x-api-endpoint'] = rawEndpoint;
  }

  const messageList = [
    ...(sysPrompt ? [{ role: 'system', content: sysPrompt }] : []),
    ...cleanMessages
  ];

  const omitTemp = shouldOmitTemperature(model);
  const payload = isAnthropicMessages ? {
    model: model || 'claude-3-7-sonnet',
    stream: true,
    ...(omitTemp ? {} : { temperature: 0.7 }),
    max_tokens: resolveMaxTokens(model),
    messages: cleanMessages.map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content
    })),
    ...(effectiveSysPrompt ? { system: effectiveSysPrompt } : {})
  } : {
    model: model || 'gpt-4o',
    stream: true,
    ...(omitTemp ? {} : { temperature: 0.7 }),
    max_tokens: resolveMaxTokens(model),
    messages: messageList
  };

  if (Array.isArray(tools) && tools.length > 0) {
    if (isAnthropicMessages) {
      payload.tools = openaiToolsToAnthropicTools(tools);
    } else {
      payload.tools = tools;
      if (tool_choice) payload.tool_choice = tool_choice;
    }
  }

  const is1MinAi = rawEndpoint.includes('1min.ai');
  const triggerChars = is1MinAi ? ONE_MIN_TRIGGER_CHARS : GENERAL_TRIGGER_CHARS;
  const maxChunkChars = is1MinAi ? ONE_MIN_MAX_CHUNK_CHARS : GENERAL_MAX_CHUNK_CHARS;

  if (messageList.some(m => typeof m.content === 'string' && m.content.length > triggerChars)) {
    return await runChunkedMapReduce({
      requestUrl,
      headers,
      model,
      messageList,
      tools,
      tool_choice,
      cleanKey,
      corsMode,
      signal,
      onDelta,
      onToolDelta,
      onReasoning,
      autoContinueOnLength,
      isAnthropicMessages,
      maxRequestChars: is1MinAi ? 98000 : Infinity,
      triggerChars,
      maxChunkChars
    });
  }

  return await executeStreamFetch({
    requestUrl,
    headers,
    payload,
    cleanKey,
    isKie: false,
    corsMode,
    signal,
    onDelta,
    onToolDelta,
    onReasoning,
    autoContinueOnLength
  });
}

// Helper to upload base64 images to Kie.ai's hosting endpoint so models expecting input_urls receive valid HTTP URLs
export async function uploadKieBase64Image(dataUrlOrUrl, apiKey, corsMode = 'auto') {
  if (!dataUrlOrUrl || typeof dataUrlOrUrl !== 'string') return '';
  const trimmed = dataUrlOrUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (!trimmed.startsWith('data:')) {
    return trimmed;
  }

  // Kie.ai file upload endpoints:
  // Note: The upload service is hosted at https://kieai.redpandaai.co/api/file-base64-upload
  // (https://api.kie.ai/api/file-base64-upload returns 404 on some regions)
  const candidateEndpoints = [
    'https://kieai.redpandaai.co/api/file-base64-upload',
    'https://api.kie.ai/api/file-base64-upload'
  ];

  const extMatch = trimmed.match(/^data:image\/([a-zA-Z0-9]+);base64,/);
  const ext = extMatch ? extMatch[1].replace('jpeg', 'jpg') : 'png';
  const fileName = `kie_ref_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

  const bodyPayload = {
    base64Data: trimmed,
    uploadPath: 'images/base64',
    fileName
  };

  const isBrowser = typeof window !== 'undefined' && window.location.protocol.startsWith('http');

  for (const endpoint of candidateEndpoints) {
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    let proxyUrl = endpoint;
    if (corsMode === 'proxy' || (corsMode === 'auto' && isBrowser)) {
      proxyUrl = '/api/chat';
      headers['x-api-endpoint'] = endpoint;
    }

    try {
      let res = await fetch(proxyUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyPayload)
      });

      if (!res.ok && proxyUrl !== '/api/chat' && isBrowser) {
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: { ...headers, 'x-api-endpoint': endpoint },
          body: JSON.stringify(bodyPayload)
        }).catch(() => null);
      }

      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        const uploadedUrl = json?.data?.downloadUrl || json?.downloadUrl || json?.url || json?.data?.url;
        if (uploadedUrl) {
          return uploadedUrl;
        }
      } else if (res) {
        const errText = await res.text().catch(() => '');
        console.warn(`[uploadKieBase64Image] ${endpoint} returned HTTP ${res.status}:`, errText);
      }
    } catch (err) {
      console.warn(`[uploadKieBase64Image] Error hitting ${endpoint}:`, err);
    }
  }

  console.warn('[uploadKieBase64Image] All upload endpoints failed, falling back to original data URI');
  return trimmed;
}

export async function generateImageRequest({
  prompt,
  model,
  size = '1024x1024',
  negPrompt = '',
  seed = -1,
  cfgScale = 7.0,
  referenceImageDataUrl = null,
  referenceImageBlob = null,
  clothesImageDataUrl = null,
  isMasked = false,
  maskBlob = null,
  maskDataUrl = null,
  strength = 0.65,
  activeLoras = [],
  endpoint,
  apiKey,
  corsMode = 'auto',
  censorshipEnabled = false
}) {
  let targetEndpoint = (endpoint && endpoint.trim()) ? endpoint.trim() : 'https://api.openai.com/v1/images/generations';
  if (!targetEndpoint.startsWith('http://') && !targetEndpoint.startsWith('https://')) {
    targetEndpoint = `https://${targetEndpoint}`;
  }

  // Check for unreplaced template placeholders
  if (targetEndpoint.includes('{ACCOUNT_ID}') || targetEndpoint.includes('{GATEWAY_NAME}')) {
    throw new Error('Your Cloudflare URL still contains the placeholder {ACCOUNT_ID}. Please open "Settings" at the top right and enter your real Cloudflare Account ID.');
  }

  const isImg2Img = !!referenceImageDataUrl;
  const isMaskedMode = isMasked && (!!maskBlob || !!maskDataUrl);
  const isKie = targetEndpoint.includes('kie.ai') || (model && (model.includes('4o-image') || model.includes('flux-kontext') || model.includes('sunburst') || model.includes('flare') || model.includes('gpt-image-2')));
  const isOpenAI = targetEndpoint.includes('api.openai.com');
  const isRequesty = targetEndpoint.includes('requesty.ai');
  const isCloudflare = targetEndpoint.includes('cloudflare.com') || (model && model.startsWith('@cf/'));

  let targetModel = model || (isKie ? '4o-image-api' : (isOpenAI ? 'dall-e-3' : 'azure/openai/gpt-image-1'));

  // 0. Kie.ai Task-based Generation & Inpainting
  if (isKie) {
    let taskUrl = targetEndpoint.includes('/jobs/createTask')
      ? targetEndpoint
      : 'https://api.kie.ai/api/v1/jobs/createTask';

    // Format sizing parameters according to model expectations
    // - 4o-image-api / gpt-image models on Kie expect aspect ratio ("1:1", "3:2", "2:3") in input.size or input.aspect_ratio
    // - Flux / Nano / Seedream on Kie expect aspect_ratio ("1:1", "16:9", "9:16", "4:3", "3:2", "21:9")
    // - Some expect size ("1K", "2K") or dimension string
    const ratioStr = (() => {
      const s = String(size || '').trim();
      if (s === '1:1' || s === '16:9' || s === '9:16' || s === '4:3' || s === '3:4' || s === '3:2' || s === '2:3' || s === '21:9') {
        return s;
      }
      const [w, h] = s.split('x').map(Number);
      if (w && h) {
        const r = w / h;
        if (Math.abs(r - 1.0) < 0.1) return '1:1';
        if (Math.abs(r - (16 / 9)) < 0.1) return '16:9';
        if (Math.abs(r - (9 / 16)) < 0.1) return '9:16';
        if (Math.abs(r - (4 / 3)) < 0.1) return '4:3';
        if (Math.abs(r - (3 / 4)) < 0.1) return '3:4';
        if (Math.abs(r - (3 / 2)) < 0.1) return '3:2';
        if (Math.abs(r - (2 / 3)) < 0.1) return '2:3';
        if (Math.abs(r - (21 / 9)) < 0.15) return '21:9';
        return w > h ? '16:9' : (h > w ? '9:16' : '1:1');
      }
      return '1:1';
    })();

    const inputPayload = {
      prompt: prompt
    };

    // Kie 4o-image-api strictly requires `size` to be an allowed aspect ratio: '1:1', '3:2', or '2:3'
    if (targetModel.includes('4o-image')) {
      const allowed4o = ['1:1', '3:2', '2:3'];
      let chosen4oSize = '1:1';
      if (allowed4o.includes(ratioStr)) {
        chosen4oSize = ratioStr;
      } else if (ratioStr === '16:9' || ratioStr === '4:3' || ratioStr === '21:9') {
        chosen4oSize = '3:2';
      } else if (ratioStr === '9:16' || ratioStr === '3:4') {
        chosen4oSize = '2:3';
      }
      inputPayload.size = chosen4oSize;
      inputPayload.aspect_ratio = chosen4oSize;
    } else if (targetModel.includes('gpt-image-2') || targetModel.includes('sunburst') || targetModel.includes('flare')) {
      // Kie GPT Image 2.6 Sunburst & Flare requirements:
      // aspect_ratio: 'auto', '1:1', '3:2', '2:3', '4:3', '3:4', '16:9', '9:16', '21:9', etc.
      // resolution: '1K', '2K', or '4K'
      // output_format: 'png'
      inputPayload.aspect_ratio = ratioStr || 'auto';
      inputPayload.resolution = '2K';
      inputPayload.output_format = 'png';
    } else {
      // General Kie models (Flux Kontext, Seedream, Nano Banana, GPT Image 1.5, etc.)
      inputPayload.aspect_ratio = ratioStr;
      // Some models also accept or expect size/resolution
      if (targetModel.includes('seedream') || targetModel.includes('nano-banana')) {
        inputPayload.size = '1K';
        inputPayload.resolution = '1K';
      } else {
        inputPayload.size = ratioStr;
      }
    }

    if (negPrompt && !targetModel.includes('gpt-image-2') && !targetModel.includes('sunburst') && !targetModel.includes('flare')) {
      inputPayload.negative_prompt = negPrompt;
    }

    // Safety / Censorship / NSFW configuration
    if (!censorshipEnabled) {
      inputPayload.safety_checker = false;
      inputPayload.enable_safety_checker = false;
      inputPayload.nsfw = true;
      inputPayload.filter_nsfw = false;
      inputPayload.safety_filter_level = 'block_none';
    } else {
      inputPayload.safety_checker = true;
      inputPayload.enable_safety_checker = true;
      inputPayload.filter_nsfw = true;
    }

    if (referenceImageDataUrl) {
      let refUrl = referenceImageDataUrl;
      if (typeof referenceImageDataUrl === 'string' && referenceImageDataUrl.startsWith('data:')) {
        try {
          refUrl = await uploadKieBase64Image(referenceImageDataUrl, apiKey, corsMode);
        } catch (uploadErr) {
          console.warn('[Kie] Reference image upload failed, using original data:', uploadErr);
        }
      }

      let clothesUrl = null;
      if (clothesImageDataUrl) {
        clothesUrl = clothesImageDataUrl;
        if (typeof clothesImageDataUrl === 'string' && clothesImageDataUrl.startsWith('data:')) {
          try {
            clothesUrl = await uploadKieBase64Image(clothesImageDataUrl, apiKey, corsMode);
          } catch (uploadErr) {
            console.warn('[Kie] Clothes image upload failed, using original data:', uploadErr);
          }
        }
      }

      let mUrl = null;
      if (isMaskedMode && (maskDataUrl || maskBlob)) {
        mUrl = maskDataUrl;
        if (typeof maskDataUrl === 'string' && maskDataUrl.startsWith('data:')) {
          try {
            mUrl = await uploadKieBase64Image(maskDataUrl, apiKey, corsMode);
          } catch (uploadErr) {
            console.warn('[Kie] Mask image upload failed, using original data:', uploadErr);
          }
        }
      }

      const isGptImage2 = targetModel.includes('gpt-image-2') || targetModel.includes('sunburst') || targetModel.includes('flare');
      const is4oImage = targetModel.includes('4o-image');

      const allRefUrls = [refUrl];
      if (clothesUrl && clothesUrl !== refUrl) {
        allRefUrls.push(clothesUrl);
      }

      if (isGptImage2) {
        // GPT Image 2.6 expects input_urls (array) and optional mask_url (string)
        inputPayload.input_urls = allRefUrls;
        // In multi-image clothes swap, mask is omitted to let model synthesize reference garments
        if (mUrl && allRefUrls.length === 1) {
          inputPayload.mask_url = mUrl;
        }
      } else if (is4oImage) {
        // 4o Image API expects filesUrl (array) and maskUrl (string)
        // If multiple images are provided (model + clothes) or if mask is not single-image edit,
        // Kie.ai requires maskUrl to be omitted when multiple filesUrl are used.
        inputPayload.filesUrl = allRefUrls;
        if (mUrl && allRefUrls.length === 1) {
          inputPayload.maskUrl = mUrl;
        }
      } else {
        // Generic / Flux / Kontext / Seedream inpainting models
        inputPayload.input_urls = allRefUrls;
        inputPayload.input_image = refUrl;
        inputPayload.image = refUrl;
        inputPayload.image_urls = allRefUrls;
        inputPayload.init_image = refUrl;
        inputPayload.strength = strength;
        if (mUrl && allRefUrls.length === 1) {
          inputPayload.mask = mUrl;
          inputPayload.mask_image = mUrl;
          inputPayload.mask_url = mUrl;
        }
      }
    } else if (isMaskedMode && (maskDataUrl || maskBlob)) {
      // Mask provided without reference image
      console.warn('[Kie] maskUrl provided without reference image; omitting maskUrl to avoid API rejection');
    }

    const taskPayload = {
      model: targetModel,
      input: inputPayload
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    let proxyUrl = taskUrl;
    if (!taskUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      proxyUrl = '/api/chat';
      headers['x-api-endpoint'] = taskUrl;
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
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: { ...headers, 'x-api-endpoint': taskUrl },
          body: JSON.stringify(taskPayload)
        });
      } else {
        throw netErr;
      }
    }

    if (!res.ok) {
      let errMsg = `Kie.ai HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json();
        errMsg = err.msg || err.error?.message || err.message || errMsg;
      } catch {
        const text = await res.text().catch(() => '');
        if (text) errMsg = text;
      }
      throw new Error(errMsg);
    }

    const json = await res.json();
    if (json.code && json.code !== 200 && json.code !== '200') {
      throw new Error(json.msg || `Kie.ai Fehler (Code ${json.code})`);
    }

    const taskId = json.data?.taskId || json.taskId || json.id;
    if (!taskId) {
      if (json.data?.url || json.url) {
        return { data: [{ url: json.data?.url || json.url }] };
      }
      throw new Error(i18nT('services.api.kieNoTaskId'));
    }

    // Polling recordInfo
    const recordInfoUrl = `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`;
    const pollHeaders = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };

    let pollProxyUrl = recordInfoUrl;
    if (!recordInfoUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      pollProxyUrl = '/api/chat';
      pollHeaders['x-api-endpoint'] = recordInfoUrl;
    }

    // Poll up to 60 times (~90-120 seconds)
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 1500));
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
        throw new Error(taskData.errorMessage || taskData.failReason || taskData.errorCode || 'Kie.ai Bildgenerierung fehlgeschlagen.');
      }

      if (successFlag === 1 || state === 'success' || state === 'completed') {
        let resultUrl = '';

        // 1. Check resultJson (Standard format returned by Kie.ai /jobs/recordInfo)
        if (taskData.resultJson) {
          try {
            const parsed = typeof taskData.resultJson === 'string'
              ? JSON.parse(taskData.resultJson)
              : taskData.resultJson;
            resultUrl = parsed.resultUrls?.[0] || parsed.url || parsed.image || (Array.isArray(parsed.images) ? parsed.images[0] : '') || '';
          } catch {
            if (typeof taskData.resultJson === 'string' && taskData.resultJson.startsWith('http')) {
              resultUrl = taskData.resultJson;
            }
          }
        }

        // 2. Direct array resultUrls
        if (!resultUrl && Array.isArray(taskData.resultUrls) && taskData.resultUrls[0]) {
          resultUrl = taskData.resultUrls[0];
        }

        // 3. Direct images array or image/url field
        if (!resultUrl && Array.isArray(taskData.images) && taskData.images[0]) {
          resultUrl = taskData.images[0];
        }
        if (!resultUrl && typeof taskData.image === 'string' && taskData.image) {
          resultUrl = taskData.image;
        }
        if (!resultUrl && typeof taskData.url === 'string' && taskData.url) {
          resultUrl = taskData.url;
        }

        // 4. Fallback: taskData.response
        if (!resultUrl && taskData.response) {
          const resp = taskData.response;
          if (typeof resp === 'string') {
            try {
              const parsed = JSON.parse(resp);
              resultUrl = parsed.resultUrls?.[0] || parsed.url || parsed.image || (Array.isArray(parsed.images) ? parsed.images[0] : resp);
            } catch {
              if (resp.startsWith('http')) resultUrl = resp;
            }
          } else if (resp && typeof resp === 'object') {
            resultUrl = resp.resultUrls?.[0] || resp.url || resp.image || resp.image_url || (Array.isArray(resp.images) ? resp.images[0] : '');
            if (!resultUrl && Array.isArray(resp.data) && resp.data[0]?.url) {
              resultUrl = resp.data[0].url;
            }
          }
        }

        if (resultUrl) {
          return { data: [{ url: resultUrl }] };
        }
      }
    }

    throw new Error(i18nT('services.api.kieImageTimeout'));
  }

  // Align DALL-E model IDs on Requesty router
  if (isRequesty) {
    if (!targetModel || targetModel === 'dall-e-3') {
      targetModel = 'azure/openai/gpt-image-1';
    } else if (targetModel === 'dall-e-2') {
      targetModel = 'openai/dall-e-2';
    }
  }

  // 1. Cloudflare Workers AI execution (handles text, img2img, and inpainting with byte arrays)
  if (isCloudflare) {
    let requestUrl = targetEndpoint;
    let cfAccount = '';
    const accMatch = targetEndpoint.match(/accounts\/([a-f0-9]{32})/i) || targetEndpoint.match(/v1\/([a-f0-9]{32})/i);
    if (accMatch) cfAccount = accMatch[1];

    if (requestUrl.includes('/ai/run/')) {
      requestUrl = requestUrl.replace(/\/ai\/run\/[^\/\?]+$/, `/ai/run/${targetModel}`);
    } else if (cfAccount && targetModel.startsWith('@cf/')) {
      requestUrl = `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/${targetModel}`;
    }

    const payload = {
      prompt
    };

    if (seed !== -1 && seed !== undefined) {
      payload.seed = seed;
    }
    if (negPrompt) {
      payload.negative_prompt = negPrompt;
    }
    if (cfgScale) {
      payload.guidance = cfgScale;
    }

    const refSource = referenceImageBlob || referenceImageDataUrl;

    if (isMaskedMode) {
      // Cloudflare inpainting (e.g., @cf/runwayml/stable-diffusion-v1-5-inpainting)
      // Cloudflare requires raw byte arrays (integer array 0-255) for image & mask
      payload.image = await toByteArray(refSource);
      payload.mask = await toByteArray(maskDataUrl || maskBlob);
      payload.strength = strength || 0.8;
      payload.num_steps = 20;
    } else if (isImg2Img) {
      // Cloudflare img2img (e.g., @cf/stabilityai/stable-diffusion-xl-base-1.0)
      payload.image = await toByteArray(refSource);
      payload.strength = strength || 0.75;
      payload.num_steps = 20;
    } else {
      if (targetModel.includes('flux')) {
        payload.steps = 4;
      }
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    let proxyUrl = requestUrl;
    if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
      proxyUrl = '/api/chat';
      headers['x-api-endpoint'] = requestUrl;
    }

    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      let errMsg = `Cloudflare HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json();
        if (err.error?.message) errMsg = err.error.message;
        else if (typeof err.error === 'string') errMsg = err.error;
        else if (Array.isArray(err.errors) && err.errors.length > 0) errMsg = err.errors.map(e => e.message || e.code).join(' | ');
        else if (err.message) errMsg = err.message;
      } catch {
        const text = await res.text().catch(() => '');
        if (text) errMsg = text;
      }
      throw new Error(errMsg);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.startsWith('image/') || contentType.includes('octet-stream')) {
      const blob = await res.blob();
      const b64Data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      return {
        data: [{ url: b64Data }]
      };
    }

    const json = await res.json();
    if (json.result && json.result.image) {
      return {
        data: [{ b64_json: json.result.image }]
      };
    }
    if (Array.isArray(json.images)) {
      return {
        data: json.images.map(img => ({ b64_json: img }))
      };
    }
    return json;
  }

  // 2. OpenAI & OpenAI-compatible Gateways: Universal /images/edits endpoint for inpaint & img2img
  const useEditsEndpoint = (isImg2Img || isMaskedMode) && (isOpenAI || isRequesty || targetEndpoint.includes('/images/generations'));

  if (useEditsEndpoint) {
    const editsEndpoint = targetEndpoint.replace('/images/generations', '/images/edits');
    let requestUrl = editsEndpoint;
    const formData = new FormData();
    const refBlob = referenceImageBlob || dataURLtoBlob(referenceImageDataUrl);
    formData.append('image', refBlob, 'reference.png');

    let finalMask = (isMasked && maskBlob) ? maskBlob : null;
    if (!finalMask && typeof document !== 'undefined') {
      try {
        finalMask = await createImg2ImgDitherMask(strength);
      } catch (err) {
        console.warn('Could not generate dithered anchor mask:', err);
      }
    }

    if (finalMask) {
      formData.append('mask', finalMask, 'mask.png');
    }

    formData.append('model', targetModel);
    formData.append('prompt', prompt);
    formData.append('n', '1');
    formData.append('size', '1024x1024');
    formData.append('response_format', 'b64_json');

    const headers = {
      'Authorization': `Bearer ${apiKey}`
    };

    if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
      requestUrl = '/api/chat';
      headers['x-api-endpoint'] = editsEndpoint;
    }

    const res = await fetch(requestUrl, {
      method: 'POST',
      headers,
      body: formData
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json();
        if (err.error?.message) errMsg = err.error.message;
        else if (typeof err.error === 'string') errMsg = err.error;
        else if (Array.isArray(err.errors) && err.errors.length > 0) errMsg = err.errors.map(e => e.message || e.code).join(' | ');
        else if (err.message) errMsg = err.message;
        else errMsg = JSON.stringify(err);
      } catch {
        const text = await res.text().catch(() => '');
        if (text) errMsg = text;
      }
      throw new Error(errMsg);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.startsWith('image/')) {
      const blob = await res.blob();
      const b64Data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      return {
        data: [{ url: b64Data }]
      };
    }

    const json = await res.json();
    if (json.result && json.result.image) {
      return {
        data: [{ b64_json: json.result.image }]
      };
    }
    if (Array.isArray(json.images)) {
      return {
        data: json.images.map(img => ({ b64_json: img }))
      };
    }

    // Civitai job results
    if (json.jobs && Array.isArray(json.jobs)) {
      const urls = [];
      for (const j of json.jobs) {
        if (j.result?.blobUrl) urls.push({ url: j.result.blobUrl });
        else if (Array.isArray(j.result?.images)) {
          for (const img of j.result.images) urls.push({ url: img.url || img });
        }
      }
      if (urls.length > 0) return { data: urls };
    }

    return json;
  } else {
    let requestUrl = targetEndpoint;
    let payload;

    // Standard OpenAI / Gateway schema (Requesty, SDXL, Stability, Civitai, Custom)
    const isDallE3Strict = targetModel.includes('dall-e-3') || targetModel.includes('gpt-image-1');

    let validSize = size || '1024x1024';
    if (isDallE3Strict) {
      if (validSize !== '1024x1024' && validSize !== '1792x1024' && validSize !== '1024x1792') {
        const [w, h] = String(validSize).split('x').map(Number);
        if (w && h) {
          if (w > h) validSize = '1792x1024';
          else if (h > w) validSize = '1024x1792';
          else validSize = '1024x1024';
        } else {
          validSize = '1024x1024';
        }
      }
    }

    payload = {
      model: targetModel,
      prompt,
      n: 1,
      size: validSize,
      response_format: 'b64_json'
    };

      // Extended parameters (guidance/seed/negPrompt/image/strength) for all models that support them
      if (!isDallE3Strict) {
        if (cfgScale) {
          payload.guidance_scale = cfgScale;
          payload.cfg_scale = cfgScale;
        }

        if (seed !== -1 && seed !== undefined) {
          payload.seed = seed;
        }

        if (isImg2Img || isMasked) {
          payload.image = referenceImageDataUrl;
          payload.init_images = [referenceImageDataUrl];
          payload.init_image = referenceImageDataUrl;
          payload.strength = strength;
          payload.denoising_strength = strength;
        }

        if (isMasked && maskDataUrl) {
          payload.mask = maskDataUrl;
          payload.mask_image = maskDataUrl;
          payload.init_mask = maskDataUrl;
        }

        if (negPrompt) {
          payload.negative_prompt = negPrompt;
        }

        // Attach LoRAs / additionalNetworks (Civitai & SDXL)
        if (Array.isArray(activeLoras) && activeLoras.length > 0) {
          const networks = {};
          for (const lora of activeLoras) {
            const key = lora.air || lora.name;
            networks[key] = { strength: lora.strength ?? 0.8 };
          }
          payload.additionalNetworks = networks;
          payload.loras = activeLoras.map(l => ({
            name: l.name,
            air: l.air,
            strength: l.strength ?? 0.8
          }));
        }
      }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
      requestUrl = '/api/chat';
      headers['x-api-endpoint'] = targetEndpoint;
    }

    const res = await fetch(requestUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json();
        if (err.error?.message) errMsg = err.error.message;
        else if (typeof err.error === 'string') errMsg = err.error;
        else if (Array.isArray(err.errors) && err.errors.length > 0) errMsg = err.errors.map(e => e.message || e.code).join(' | ');
        else if (err.message) errMsg = err.message;
        else errMsg = JSON.stringify(err);
      } catch {
        const text = await res.text().catch(() => '');
        if (text) errMsg = text;
      }
      throw new Error(errMsg);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.startsWith('image/')) {
      const blob = await res.blob();
      const b64Data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      return {
        data: [{ url: b64Data }]
      };
    }

    const json = await res.json();

    // Standardize Cloudflare Workers AI and other providers
    if (json.result && json.result.image) {
      return {
        data: [{ b64_json: json.result.image }]
      };
    }
    if (Array.isArray(json.images)) {
      return {
        data: json.images.map(img => ({ b64_json: img }))
      };
    }

    // Civitai job results
    if (json.jobs && Array.isArray(json.jobs)) {
      const urls = [];
      for (const j of json.jobs) {
        if (j.result?.blobUrl) urls.push({ url: j.result.blobUrl });
        else if (Array.isArray(j.result?.images)) {
          for (const img of j.result.images) urls.push({ url: img.url || img });
        }
      }
      if (urls.length > 0) return { data: urls };
    }

    return json;
  }
}

export async function enhancePromptWithAI({ prompt, endpoint, apiKey, model, corsMode }) {
  if (!prompt.trim()) return prompt;

  const messages = [
    {
      role: 'system',
      content: 'You are an expert AI prompt engineer. Take the user\'s concept and expand it into a visually stunning, vivid, detailed text-to-image prompt. Include camera angles, dramatic lighting, atmospheric textures, and render engine fidelity. Output ONLY the expanded prompt string with no conversational filler, quotes, or markdown.'
    },
    {
      role: 'user',
      content: prompt
    }
  ];

  let requestUrl = endpoint || 'https://api.kie.ai/openai/v1/chat/completions';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey.trim()}`
  };

  if (!requestUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
    requestUrl = '/api/chat';
    headers['x-api-endpoint'] = endpoint;
  }

  const res = await fetch(requestUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || 'openai/gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 350
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || err.error || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const enhanced = data.choices?.[0]?.message?.content?.trim();
  return enhanced || prompt;
}

export async function testProviderConnection({ endpoint, apiKey, model, defaultModel, type = 'chat', corsMode = 'auto' }) {
  if (!endpoint || !endpoint.trim()) {
    return { success: false, message: i18nT('services.api.test.noEndpoint') };
  }
  const effectiveModel = (model || defaultModel || '').trim();
  const cleanEp = endpoint.trim();
  const isLocal = cleanEp.includes('localhost') || cleanEp.includes('127.0.0.1');
  const cleanKey = (apiKey || '').trim() || (isLocal ? 'dummy-local-key' : '');

  if (!isLocal && !cleanKey) {
    return { success: false, message: 'Bitte gib zuerst einen API-Key oder Token ein.' };
  }
  if (endpoint.includes('{ACCOUNT_ID}')) {
    return { success: false, message: 'In der URL steht noch der Platzhalter {ACCOUNT_ID}. Bitte trage deine echte Cloudflare Account-ID ein.' };
  }

  const startTime = Date.now();
  let requestUrl = cleanEp;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${cleanKey}`
  };

  if (!cleanEp.includes('kie.ai') && !isLocal && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
    requestUrl = '/api/chat';
    headers['x-api-endpoint'] = cleanEp;
  }

  try {
    let payload;

    if (endpoint.includes('kie.ai')) {
      // Test Kie.ai via credits check without consuming tokens or needing a model
      const creditEp = 'https://api.kie.ai/api/v1/chat/credit';
      let testReqUrl = creditEp;
      if (corsMode === 'proxy') {
        testReqUrl = '/api/chat';
        headers['x-api-endpoint'] = creditEp;
      }
      try {
        const res = await fetch(testReqUrl, { method: 'GET', headers });
        const latencyMs = Date.now() - startTime;
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          if (json.code && json.code !== 200 && json.code !== '200') {
            return {
              success: false,
              status: json.code,
              latencyMs,
              isKie: true,
              message: i18nT('services.api.test.kieError', { msg: json.msg || i18nT('services.api.test.kieKeyInvalid') })
            };
          }
          const creditVal = json.data?.credit ?? json.credit;
          const creditMsg = creditVal !== undefined ? ` (Guthaben: ${creditVal})` : '';
          return {
            success: true,
            status: 200,
            latencyMs,
            isKie: true,
            message: `Mit Kie.ai verbunden${creditMsg} (${latencyMs}ms)`
          };
        } else if (res.status === 401 || res.status === 403) {
          return {
            success: false,
            status: res.status,
            latencyMs,
            isKie: true,
            message: i18nT('services.api.test.kieKeyExpired')
          };
        }
      } catch (e) {
        // Fallback to chat ping below
      }
    }

    // Google Gemini Direct (AI Studio) Connection Check
    if (endpoint.includes('generativelanguage.googleapis.com') || endpoint.includes('google')) {
      const geminiTestUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}`;
      let mReqUrl = geminiTestUrl;
      const mHeaders = { 'Content-Type': 'application/json' };
      if (!isLocal && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
        mReqUrl = '/api/chat';
        mHeaders['x-api-endpoint'] = geminiTestUrl;
      }
      try {
        const mRes = await fetch(mReqUrl, { method: 'GET', headers: mHeaders });
        const latencyMs = Date.now() - startTime;
        if (mRes.ok) {
          const mJson = await mRes.json().catch(() => ({}));
          const modelCount = Array.isArray(mJson.models) ? mJson.models.length : null;
          const countMsg = modelCount !== null ? i18nT('services.api.test.geminiCountSuffix', { count: modelCount }) : '';
          return {
            success: true,
            status: 200,
            latencyMs,
            message: `Mit Google Gemini verbunden${countMsg} (${latencyMs}ms)`
          };
        } else {
          return {
            success: false,
            status: mRes.status,
            latencyMs,
            message: i18nT('services.api.test.geminiKeyInvalid')
          };
        }
      } catch (gemErr) {
        // Fallback to general checks below
      }
    }

    // Model-Agnostic Check: Attempt GET /models for OpenAI/Groq/Ollama/OpenRouter/DeepSeek/LM Studio
    if (!endpoint.includes('kie.ai') && !endpoint.includes('anthropic.com')) {
      let modelsUrl = null;
      if (cleanEp.endsWith('/chat/completions')) {
        modelsUrl = cleanEp.replace(/\/chat\/completions\/?$/, '/models');
      } else if (cleanEp.endsWith('/completions')) {
        modelsUrl = cleanEp.replace(/\/completions\/?$/, '/models');
      } else if (cleanEp.endsWith('/api/chat')) {
        modelsUrl = cleanEp.replace(/\/api\/chat\/?$/, '/api/tags');
      } else if (cleanEp.endsWith('/v1')) {
        modelsUrl = `${cleanEp}/models`;
      } else if (cleanEp.includes('/v1/')) {
        modelsUrl = cleanEp.split('/v1/')[0] + '/v1/models';
      }

      if (modelsUrl) {
        let mReqUrl = modelsUrl;
        const mHeaders = { ...headers };
        if (!isLocal && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
          mReqUrl = '/api/chat';
          mHeaders['x-api-endpoint'] = modelsUrl;
        }
        try {
          const mRes = await fetch(mReqUrl, { method: 'GET', headers: mHeaders });
          const latencyMs = Date.now() - startTime;
          if (mRes.ok) {
            const mJson = await mRes.json().catch(() => ({}));
            const modelCount = Array.isArray(mJson.data)
              ? mJson.data.length
              : (Array.isArray(mJson.models) ? mJson.models.length : null);
            const countMsg = modelCount !== null ? i18nT('services.api.test.modelsCountSuffix', { count: modelCount }) : '';
            return {
              success: true,
              status: 200,
              latencyMs,
              message: i18nT('services.api.test.connectionSuccess', { countMsg, ms: latencyMs })
            };
          } else if (mRes.status === 401 || mRes.status === 403) {
            return {
              success: false,
              status: mRes.status,
              latencyMs,
              message: i18nT('services.api.test.authError')
            };
          }
        } catch {
          // If models endpoint is not available, fallback to completion request below
        }
      }
    }

    const isCloudflareDirect = endpoint.includes('api.cloudflare.com');
    const isCloudflareV1 = endpoint.includes('/ai/v1');

    if (isCloudflareDirect && !isCloudflareV1) {
      if (type === 'image') {
        payload = { prompt: 'minimal test ping' };
      } else {
        payload = { prompt: 'ping', max_tokens: 2 };
      }
    } else if (endpoint.includes('api.anthropic.com') || endpoint.includes('mwapi.dev') || cleanEp.endsWith('/v1/messages')) {
      headers['x-api-key'] = cleanKey;
      headers['anthropic-version'] = '2023-06-01';
      payload = {
        model: effectiveModel || 'claude-3-5-sonnet-20241022',
        messages: [{ role: 'user', content: 'Ping' }],
        max_tokens: 3
      };
    } else if (endpoint.includes('requesty.ai')) {
      if (type === 'image') {
        // Instant non-credit consuming check via Requesty image catalog
        const testEp = 'https://router.requesty.ai/v1/models/image';
        if (corsMode === 'auto' || (typeof window !== 'undefined' && window.location.protocol.startsWith('http'))) {
          requestUrl = '/api/chat';
          headers['x-api-endpoint'] = testEp;
        } else {
          requestUrl = testEp;
        }
        const res = await fetch(requestUrl, { method: 'GET', headers });
        const latencyMs = Date.now() - startTime;
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          let errMsg = `HTTP ${res.status}`;
          try {
            const json = JSON.parse(text);
            errMsg = json.error?.message || json.message || text || errMsg;
          } catch {
            errMsg = text || errMsg;
          }
          return { success: false, status: res.status, latencyMs, message: `Requesty Bild-API Fehler: ${errMsg}` };
        }
        return {
          success: true,
          status: 200,
          latencyMs,
          message: `Requesty Bild-API bereit (${latencyMs}ms)`
        };
      } else {
        payload = {
          model: effectiveModel || 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 3,
          stream: false
        };
      }
    } else if (type === 'image') {
      payload = {
        model: effectiveModel || 'dall-e-3',
        prompt: 'test ping',
        n: 1,
        size: '1024x1024'
      };
    } else {
      // Cloudflare v1 / OpenAI / Kie format
      let testModel = effectiveModel;
      if (cleanEp.includes('cloudflare.com') && (!testModel || testModel.includes('gpt-4o'))) {
        testModel = '@cf/meta/llama-3.3-70b-instruct';
      } else if (cleanEp.includes('kie.ai')) {
        testModel = (effectiveModel === 'gpt-4o' || effectiveModel === 'gpt-4o-mini') ? effectiveModel : 'gpt-5-2';
        if (testModel === 'gpt-5-2') {
          requestUrl = 'https://api.kie.ai/gpt-5-2/v1/chat/completions';
        }
      } else {
        testModel = effectiveModel || (cleanEp.includes('groq.com') ? 'llama-3.3-70b-versatile' : (cleanEp.includes('deepseek.com') ? 'deepseek-chat' : 'gpt-4o-mini'));
      }
      payload = {
        model: testModel,
        messages: [{ role: 'user', content: 'Ping' }],
        max_tokens: 3,
        stream: false
      };
    }

    const res = await fetch(requestUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    const latencyMs = Date.now() - startTime;

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json();
        if (err.error?.message) {
          errMsg = err.error.message;
          if (err.error?.origin === 'router') {
            errMsg += ' (Requesty: Please verify model name or account credits)';
          }
        }
        else if (typeof err.error === 'string') errMsg = err.error;
        else if (Array.isArray(err.errors) && err.errors.length > 0) errMsg = err.errors.map(e => e.message || e.code).join(' | ');
        else if (err.message) errMsg = err.message;
        else errMsg = JSON.stringify(err);
      } catch {
        const text = await res.text().catch(() => '');
        if (text) errMsg = text;
      }
      return { success: false, status: res.status, latencyMs, message: errMsg };
    }

    if (res.ok) {
      const data = await res.clone().json().catch(() => null);
      if (data && data.code && data.code !== 200 && data.code !== '200') {
        return {
          success: false,
          status: data.code,
          latencyMs,
          message: `Kie.ai Fehler (Code ${data.code}): ${data.msg || 'Modell nicht unterstützt'}`
        };
      }
    }

    return {
      success: true,
      status: res.status,
      latencyMs,
      message: `Successfully connected (${latencyMs}ms)`
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      latencyMs: Date.now() - startTime,
      message: `Connection error: ${err.message}`
    };
  }
}

/**
 * Fetches only the models approved for the user's API Key / Organization from Requesty,
 * or the public catalog if no key is provided.
 * Direct fetch is tried first since router.requesty.ai natively provides CORS headers.
 */
export async function fetchRequestyApprovedModels({ apiKey = '', corsMode = 'auto' } = {}) {
  const cleanKey = (apiKey || '').trim();
  const headers = cleanKey ? { 'Authorization': `Bearer ${cleanKey}` } : {};

  const fetchEndpoint = async (url) => {
    // 1. Direct fetch first (Requesty router natively sends Access-Control-Allow-Origin: *)
    if (corsMode !== 'proxy') {
      try {
        const directRes = await fetch(url, { method: 'GET', headers });
        if (directRes.ok) {
          const json = await directRes.json();
          return Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
        }
      } catch (err) {
        // Direct fetch failed (e.g. strict CSP), proceed to proxy
      }
    }

    // 2. Proxy fallback
    if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
      try {
        const proxyRes = await fetch('/api/chat', {
          method: 'GET',
          headers: { ...headers, 'x-api-endpoint': url }
        });
        if (proxyRes.ok) {
          const json = await proxyRes.json();
          return Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
        }
      } catch {}
    }

    return [];
  };

  const [chatResult, imageResult] = await Promise.allSettled([
    fetchEndpoint('https://router.requesty.ai/v1/models/chat'),
    fetchEndpoint('https://router.requesty.ai/v1/models/image')
  ]);

  let chatData = chatResult.status === 'fulfilled' ? chatResult.value : [];
  let imageData = imageResult.status === 'fulfilled' ? imageResult.value : [];

  // Fallback to general models catalog if /chat was empty
  if (chatData.length === 0) {
    try {
      const allModels = await fetchEndpoint('https://router.requesty.ai/v1/models');
      if (allModels.length > 0) {
        chatData = allModels.filter(m => (m.api === 'chat' || !m.api) && !m.id?.includes('image'));
        if (imageData.length === 0) {
          imageData = allModels.filter(m => m.api === 'image' || m.id?.includes('image'));
        }
      }
    } catch {}
  }

  const chatModels = chatData.map(m => {
    const rawId = m.id;
    const pricingInfo = getDetailedPricing(m, rawId, 'chat');
    const isZdr = m.data_retention === false || m.data_retention_days === 0;
    return {
      id: m.id,
      label: m.id,
      lab: m.model_lab || (m.id.includes('/') ? m.id.split('/')[0] : 'other'),
      description: m.description || '',
      price: pricingInfo?.summary || undefined,
      pricing: pricingInfo || undefined,
      zeroRetention: isZdr,
      dataRetentionDays: typeof m.data_retention_days === 'number' ? m.data_retention_days : (isZdr ? 0 : null),
      dataUsedForTraining: typeof m.data_used_for_training === 'boolean' ? m.data_used_for_training : null
    };
  }).sort((a, b) => a.id.localeCompare(b.id));

  const imageModels = imageData.map(m => {
    const rawId = m.id;
    const pricingInfo = getDetailedPricing(m, rawId, 'image');
    const isZdr = m.data_retention === false || m.data_retention_days === 0;
    return {
      id: m.id,
      label: m.id,
      lab: m.model_lab || (m.id.includes('/') ? m.id.split('/')[0] : 'other'),
      description: m.description || '',
      price: pricingInfo?.summary || undefined,
      pricing: pricingInfo || undefined,
      zeroRetention: isZdr,
      dataRetentionDays: typeof m.data_retention_days === 'number' ? m.data_retention_days : (isZdr ? 0 : null),
      dataUsedForTraining: typeof m.data_used_for_training === 'boolean' ? m.data_used_for_training : null
    };
  }).sort((a, b) => a.id.localeCompare(b.id));

  return { chatModels, imageModels };
}

/**
 * Prüft, ob ein Modell oder Provider Zero Data Retention (ZDR) garantiert.
 * Unterstützte Erkennung:
 * - Explizite Flags: zeroRetention === true
 * - API-Flags (Requesty, LiteLLM, AI Gateway): data_retention === false || data_retention_days === 0
 * - Lokale Inferenz: Ollama, LM Studio, vLLM auf localhost / 127.0.0.1
 */
export function isZeroRetentionModel(model, endpointConfig = null) {
  if (!model) return false;

  // 1. Explizites Flag auf dem Modell-Objekt
  if (model.zeroRetention === true) return true;
  if (model.zeroRetention === false) return false;

  // 2. Direkte API-Metadaten
  if (model.data_retention === false || model.dataRetention === false) return true;
  if (model.data_retention_days === 0 || model.dataRetentionDays === 0) return true;

  // 3. Lokale Endpoints (Daten verlassen den Host nicht)
  const ep = typeof endpointConfig === 'string' ? endpointConfig : (endpointConfig?.endpoint || endpointConfig?.id || '');
  const epStr = String(ep).toLowerCase();
  if (
    epStr.includes('11434') ||
    epStr.includes('1234') ||
    epStr.includes('localhost') ||
    epStr.includes('127.0.0.1') ||
    epStr.includes('ollama') ||
    epStr.includes('lmstudio')
  ) {
    return true;
  }

  // 4. Modell-ID oder Label Hinweise (z. B. "(Ollama)" oder "(LM Studio)")
  const idStr = String(model.id || '').toLowerCase();
  const labelStr = String(model.label || '').toLowerCase();
  if (
    idStr.includes('(ollama)') ||
    labelStr.includes('(ollama)') ||
    idStr.includes('(lm studio)') ||
    labelStr.includes('(lm studio)') ||
    idStr.includes('ollama') ||
    labelStr.includes('ollama')
  ) {
    return true;
  }

  return false;
}

/**
 * Universeller Multi-Modal Modell-Klassifikator.
 * Klassifiziert Modell-IDs heuristisch in:
 * - 'video': Text-to-Video, Image-to-Video (Kling, Runway, Luma, Sora, Hailuo, Wan, etc.)
 * - 'music': Text-to-Music, Songs, Stems, Sound-FX (Suno, Udio, MusicGen, etc.)
 * - 'voice': Text-to-Speech (TTS), Speech-to-Text (STT / Whisper, CosyVoice, F5-TTS, etc.)
 * - 'image': Text-to-Image, Inpainting, Editing (Flux, DALL-E, SDXL, Midjourney, etc.)
 * - 'chat': Text & Code LLMs (GPT, Claude, DeepSeek, Llama, Qwen, etc.)
 */
export function classifyModelId(modelId = '', metadata = null) {
  const id = String(modelId || '').toLowerCase().trim();
  const metaCategory = typeof metadata === 'object' && metadata !== null
    ? String(metadata.category || metadata.type || metadata.kind || metadata.modality || metadata.group || metadata.task || metadata.task_type || '').toLowerCase()
    : '';

  // 1. Direkte Prüfung aus Metadaten
  if (metaCategory.includes('video')) return 'video';
  if (metaCategory.includes('music') || metaCategory.includes('song')) return 'music';
  if (
    metaCategory.includes('voice') ||
    metaCategory.includes('speech') ||
    metaCategory.includes('tts') ||
    metaCategory.includes('asr') ||
    metaCategory.includes('stt') ||
    metaCategory.includes('dialogue') ||
    metaCategory.includes('transcrib')
  ) {
    return 'voice';
  }
  if (metaCategory.includes('audio')) {
    if (/suno|music|song|sfx|sound|instrumental|beatoven/i.test(id)) return 'music';
    return 'voice';
  }
  if (metaCategory.includes('image') || metaCategory.includes('img') || metaCategory.includes('photo') || metaCategory.includes('diffusion')) return 'image';
  if (metaCategory.includes('chat') || metaCategory.includes('llm') || metaCategory.includes('text') || metaCategory.includes('code')) return 'chat';

  // 2. Video-Modelle (Text-to-Video, Image-to-Video, Motion)
  if (
    /\bkling|\brunway|\bluma|\bsora|\bpika|\bhailuo|minimax.*video|\bsvd\b|\bsvd[-_]|stable-video|\bwan-?2|cogvideo|animatediff|videocrafter|ltx-video|hunyuan.*video|text2video|img2video|\bvideo\b/i.test(id)
  ) {
    return 'video';
  }

  // 3. Voice / Audio (TTS & STT / Whisper, ElevenLabs, CosyVoice, Fish Audio, Dialogue, Nemotron Transcribe)
  if (
    /tts|speech|whisper|eleven|cosyvoice|f5-tts|sensevoice|chatter|bark|voice|parler|styletts|fish-audio|transcrib|dialogue/i.test(id)
  ) {
    return 'voice';
  }

  // 4. Musik & Sound-FX (Text-to-Music, Songs, Instrumentals)
  if (
    /suno|\budio\b|udio[-_\/]|musicgen|audiocraft|riffusion|stable-audio|beatoven|songgen|bark.*music|\bmusic\b|\bsfx\b|sound-effects/i.test(id)
  ) {
    return 'music';
  }

  // 5. Bilder (Text-to-Image, Inpainting, Editing)
  if (
    /flux|dall-e|sdxl|stable-diffusion|midjourney|ideogram|kolors|aurora|recraft|imagen|banana|seedream|inpaint|text2image|\bimage\b/i.test(id)
  ) {
    return 'image';
  }

  // 6. Standard-Fallback: Chat & Code LLM
  return 'chat';
}

/**
 * Erzeugt eine priorisierte, deduplizierte Liste plausibler Modell-Abfragepfade
 * für jeden beliebigen Endpunkt (OpenAI, OpenRouter, Ollama, LiteLLM, vLLM, Kie, etc.)
 */
export function generateProbeUrls(baseEndpoint) {
  if (!baseEndpoint || typeof baseEndpoint !== 'string') return [];
  const trimmed = baseEndpoint.trim();
  const clean = trimmed
    .replace(/\/(api\/chat|api\/generate|chat\/completions|completions|chat|generate|messages|audio\/.*|images\/.*)$/i, '')
    .replace(/\/+$/, '');

  if (!clean) return [];

  // Auch Root-Origin ohne /v1, /api/v1, /api einbeziehen
  const root = clean.replace(/\/api\/v1$|\/api$|\/v1$|\/v2$/i, '');

  const candidates = [
    `${clean}/models`,
    `${clean}/v1/models`,
    `${clean}/api/v1/models`,
    `${clean}/openai/v1/models`,
    `${clean}/api/tags`,                    // Ollama lokale & remote Instanzen
    `${clean}/tags`,                        // Ollama /api Basis
    `${clean}/model/info`,                  // LiteLLM Proxys
    `${clean}/api/v1/models?category=audio`,// Audio-spezifische Pfade
    `${clean}/api/v1/models?category=video`,// Video-spezifische Pfade
    `${clean}/api/v1/models?type=voice`,
    `${clean}/api/v1/models?type=audio`
  ];

  if (root && root !== clean) {
    candidates.push(
      `${root}/models`,
      `${root}/v1/models`,
      `${root}/api/v1/models`,
      `${root}/openai/v1/models`,
      `${root}/api/tags`
    );
  }

  // Falls der Endpunkt selbst direkt auf /models oder /tags verweist
  if (/\/models|\/tags/i.test(trimmed)) {
    candidates.unshift(trimmed);
  }

  return Array.from(new Set(candidates));
}

/**
 * Relevanz-Filter / Utility-Gatekeeper:
 * Prüft, ob ein Modell in Byokspace operativ genutzt werden kann (Code/Chat, Image, Voice, Video, Music).
 * Verwirft nicht-generative Hilfsmodelle wie Embeddings, Reranker, Moderationsfilter, Mask-Classifier und Reward-Modelle.
 */
export function isGenerativeUtilityModel(modelId, metadata = null) {
  const id = String(modelId || '').toLowerCase().trim();
  if (!id) return false;

  const metaStr = typeof metadata === 'object' && metadata !== null
    ? String(metadata.category || metadata.pipeline_tag || metadata.task || metadata.task_type || metadata.type || '').toLowerCase()
    : '';

  // 1. Ausschluss von Non-Generative / Hilfsmodellen
  const nonGenerativeRegex = /embed|embedding|bge-|sentence-transform|text-similarity|gte-|e5-|rerank|reranker|bge-rerank|cohere-rerank|moderation|guardrail|llama-guard|safety-filter|omni-moderation|fill-mask|masked-lm|ner-|token-classification|sentiment-|reward-model|critic-model|judge-reward|\bbert-|\broberta-|\bdeberta-|\balbert-/i;

  if (nonGenerativeRegex.test(id) || nonGenerativeRegex.test(metaStr)) {
    return false;
  }

  // HuggingFace / Pipeline Tasks Ausschluss
  if (
    metaStr.includes('feature-extraction') ||
    metaStr.includes('sentence-similarity') ||
    metaStr.includes('text-classification') ||
    metaStr.includes('token-classification') ||
    metaStr.includes('zero-shot-classification') ||
    metaStr.includes('question-answering')
  ) {
    return false;
  }

  // 2. Muss in eine unserer 5 generativen Modalitäten fallen
  const modality = classifyModelId(id, metadata);
  return ['chat', 'image', 'voice', 'video', 'music'].includes(modality);
}

/**
 * Universeller Normalisierer für heterogene API-JSON-Strukturen
 * Verarbeitet Root-Arrays, Wrapped Objects ({ data, models, result, items, list }),
 * Dictionaries nach Kategorien und Key-Value Modell-Maps.
 */
export function normalizeRawApiResponse(json, sourceUrl = '') {
  if (!json) return [];
  const rawList = [];

  const data = json.data || json.models || json.result || json.results || json.items || json.list || json;

  if (Array.isArray(data)) {
    rawList.push(...data);
  } else if (typeof data === 'object' && data !== null) {
    const keys = Object.keys(data);
    const hasCategoryArrays = keys.some(k => Array.isArray(data[k]));
    if (hasCategoryArrays) {
      keys.forEach(k => {
        if (Array.isArray(data[k])) {
          data[k].forEach(item => {
            if (typeof item === 'object' && item !== null) {
              rawList.push({ ...item, category: item.category || k });
            } else if (typeof item === 'string') {
              rawList.push({ id: item, category: k });
            }
          });
        }
      });
    } else {
      // Key-Value Dictionary wo Keys Modell-IDs sein können
      keys.forEach(k => {
        const val = data[k];
        if (val && typeof val === 'object' && (val.id || val.name || val.model || val.model_name)) {
          rawList.push(val.id ? val : { id: val.model_name || val.model || val.name || k, ...val });
        } else if (val && typeof val === 'object') {
          rawList.push({ id: k, ...val });
        }
      });
    }
  }

  return rawList;
}

/**
 * Universally fetches available/approved models for ANY supported AI provider.
 * Supports OpenAI, Cloudflare, Requesty, Anthropic, DeepSeek, and Custom OpenAI-compatible endpoints.
 */
export async function fetchProviderModels({
  providerId,
  endpoint,
  apiKey,
  accountId = '',
  corsMode = 'auto',
  customModels = []
}) {
  const cleanKey = (apiKey || '').trim();
  const id = providerId ? providerId.toLowerCase() : '';
  const ep = endpoint ? endpoint.toLowerCase() : '';
  const isLocal = ep.includes('localhost') || ep.includes('127.0.0.1');

  if (!cleanKey && !isLocal) {
    if (id === 'requesty' || ep.includes('requesty.ai')) {
      return fetchRequestyApprovedModels({ apiKey: '', corsMode });
    }
    return { chatModels: [], imageModels: [] };
  }

  const getProxyFetch = async (url, customHeaders = {}) => {
    const isBrowser = typeof window !== 'undefined';
    const isUrlLocal = url.includes('localhost') || url.includes('127.0.0.1');
    const headers = {
      ...(cleanKey ? { 'Authorization': `Bearer ${cleanKey}` } : {}),
      ...customHeaders
    };

    const tryProxy = async () => {
      if (isBrowser && window.location.protocol.startsWith('http') && corsMode !== 'direct') {
        try {
          const proxyRes = await fetch('/api/chat', {
            method: 'GET',
            headers: {
              ...headers,
              'x-api-endpoint': url
            }
          });
          if (proxyRes.ok) {
            return await proxyRes.json();
          }
        } catch {}
      }
      return null;
    };

    // Bei externen URLs im Browser mit proxy-Modus direkt Proxy nutzen
    if (!isUrlLocal && isBrowser && corsMode === 'proxy') {
      const pData = await tryProxy();
      if (pData) return pData;
    }

    // 1. Immer zuerst direkten Aufruf versuchen
    try {
      const directRes = await fetch(url, { method: 'GET', headers });
      if (directRes.ok) {
        return await directRes.json();
      }
      // Falls 403 / 401 im Browser auftritt: Proxy-Fallback prüfen
      if (!isUrlLocal && isBrowser && (directRes.status === 403 || directRes.status === 401 || directRes.status === 405)) {
        const pData = await tryProxy();
        if (pData) return pData;
      }
    } catch (directErr) {
      // 2. Nur bei Netzwerk-/CORS-Fehler Fallback auf den lokalen Proxy
      const pData = await tryProxy();
      if (pData) return pData;
    }
    return null;
  };

  // 0. Kie.ai Universal Platform
  if (id === 'kie' || ep.includes('kie.ai')) {
    const defaultKieChat = [
      { id: 'gpt-5-2', label: 'GPT-5.2 (Kie.ai Universal)', lab: 'openai' },
      { id: 'gpt-4o', label: 'GPT-4o (Kie.ai Direct)', lab: 'openai' },
      { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Kie.ai)', lab: 'anthropic' },
      { id: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Kie.ai)', lab: 'anthropic' },
      { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro (Kie.ai)', lab: 'google' },
      { id: 'deepseek-r1', label: 'DeepSeek R1 (Kie.ai Reasoner)', lab: 'deepseek' },
      { id: 'deepseek-v3', label: 'DeepSeek V3 (Kie.ai Chat)', lab: 'deepseek' },
      { id: 'grok-3', label: 'Grok 3 (Kie.ai xAI)', lab: 'xai' }
    ];

    const defaultKieImage = [
      { id: '4o-image-api', label: '4o Image API (Kie.ai)', lab: 'kie' },
      { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)', lab: 'kie' },
      { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)', lab: 'kie' },
      { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)', lab: 'kie' },
      { id: 'seedream', label: 'Seedream (Kie.ai)', lab: 'kie' },
      { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)', lab: 'kie' }
    ];

    const defaultKieVoice = [
      { id: 'elevenlabs/text-to-speech-multilingual-v2', label: 'ElevenLabs Multilingual v2 (Kie.ai)', lab: 'elevenlabs', category: 'voice' },
      { id: 'elevenlabs/text-to-speech-turbo-2-5', label: 'ElevenLabs Turbo 2.5 (Kie.ai)', lab: 'elevenlabs', category: 'voice' },
      { id: 'elevenlabs/text-to-dialogue-v3', label: 'ElevenLabs Eleven V3 Dialogue (Kie.ai)', lab: 'elevenlabs', category: 'voice' },
      { id: 'google/gemini-3-1-flash-tts', label: 'Google Gemini 3.1 Flash TTS (Kie.ai)', lab: 'google', category: 'voice' },
      { id: 'tts-1', label: 'tts-1 (Kie.ai OpenAI-kompatibel)', lab: 'openai', category: 'voice' },
      { id: 'tts-1-hd', label: 'tts-1-hd (Kie.ai High Definition)', lab: 'openai', category: 'voice' },
      { id: 'whisper-1', label: 'Whisper-1 STT (Kie.ai)', lab: 'openai', category: 'voice' },
      { id: 'nvidia/nemotron-3-5-transcribe', label: 'NVIDIA Nemotron 3.5 Transcribe (Kie.ai)', lab: 'nvidia', category: 'voice' }
    ];

    const defaultKieVideo = [
      { id: 'kling-3.0/video', label: 'Kling 3.0 Video (Kie.ai)', lab: 'kie' },
      { id: 'wan/3-0-video-prime', label: 'Wan 3.0 Video Prime (Kie.ai)', lab: 'kie' },
      { id: 'hailuo/02-text-to-video-standard', label: 'Hailuo 02 MiniMax Video (Kie.ai)', lab: 'kie' },
      { id: 'bytedance/seedance-2-5-flash', label: 'ByteDance Seedance 2.5 Flash (Kie.ai)', lab: 'kie' },
      { id: 'kling-2.6/image-to-video', label: 'Kling 2.6 Image-to-Video (Kie.ai)', lab: 'kie' },
      { id: 'kling/v2-1-pro', label: 'Kling 2.1 Pro Image-to-Video (kling/v2-1-pro)', lab: 'kie' },
      { id: 'hailuo/02-image-to-video-standard', label: 'Hailuo 02 Image-to-Video (Kie.ai)', lab: 'kie' },
      { id: 'wan/2-6-flash-image-to-video', label: 'Wan 2.6 Flash Image-to-Video (Kie.ai)', lab: 'kie' }
    ];

    const defaultKieMusic = [
      { id: 'suno-v3.5', label: 'Suno v3.5 (Kie.ai Music & Songs)', lab: 'kie' },
      { id: 'suno-v4', label: 'Suno v4 (Kie.ai Music Pro)', lab: 'kie' },
      { id: 'musicgen-large', label: 'MusicGen Large (Kie.ai)', lab: 'kie' }
    ];

    try {
      const results = await Promise.allSettled([
        getProxyFetch('https://api.kie.ai/api/v1/models'),
        getProxyFetch('https://api.kie.ai/openai/v1/models'),
        getProxyFetch('https://api.kie.ai/api/v1/models?category=audio'),
        getProxyFetch('https://api.kie.ai/api/v1/models?type=voice'),
        getProxyFetch('https://api.kie.ai/api/v1/models?type=audio'),
        getProxyFetch('https://api.kie.ai/api/v1/models?category=video'),
        getProxyFetch('https://api.kie.ai/api/v1/models?type=video')
      ]);

      const allRaw = [];

      for (const res of results) {
        if (res.status === 'fulfilled' && res.value) {
          const json = res.value;
          const data = json.data || json.result || json.items || json.list || json;

          // Process grouped by category or list
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            const keys = Object.keys(data);
            const hasCategoryArrays = keys.some(k => Array.isArray(data[k]));
            if (hasCategoryArrays) {
              keys.forEach(k => {
                if (Array.isArray(data[k])) {
                  allRaw.push(...data[k].map(m => ({ ...m, category: m.category || k })));
                }
              });
            } else if (Array.isArray(data.models)) {
              allRaw.push(...data.models);
            } else if (Array.isArray(data.items)) {
              allRaw.push(...data.items);
            } else if (Array.isArray(data.list)) {
              allRaw.push(...data.list);
            } else {
              Object.values(data).forEach(v => {
                if (v && typeof v === 'object' && (v.id || v.name || v.model)) {
                  allRaw.push(v);
                }
              });
            }
          } else if (Array.isArray(data)) {
            allRaw.push(...data);
          }
        }
      }

      if (allRaw.length > 0) {
        const seenIds = new Set();
        const chatModels = [];
        const imageModels = [];
        const voiceModels = [];
        const videoModels = [];
        const musicModels = [];

        for (const m of allRaw) {
          const rawId = (typeof m === 'string' ? m : (m.id || m.model || m.model_id || m.model_name || m.name || m.slug || '')).trim();
          if (!rawId || seenIds.has(rawId.toLowerCase())) continue;
          seenIds.add(rawId.toLowerCase());

          // Relevanz-Filter: Discard non-generative models (embeddings, rerankers, moderation)
          if (!isGenerativeUtilityModel(rawId, m)) continue;

          const label = typeof m === 'object' ? (m.name || m.label || m.title || rawId) : rawId;
          const cat = typeof m === 'object' ? (m.category || m.type || m.kind || m.group || m.modality || '').toLowerCase() : '';
          const modality = classifyModelId(rawId, m);

          const pricingInfo = getDetailedPricing(m, rawId, cat);
          const modelEntry = {
            id: rawId,
            label: label !== rawId ? `${label} (${rawId})` : label,
            lab: 'kie',
            category: modality,
            capabilities: typeof m === 'object' ? (m.capabilities || m.tasks || m.modes || m.task_types) : null,
            description: typeof m === 'object' ? m.description : null,
            price: pricingInfo?.summary || undefined,
            pricing: pricingInfo || undefined
          };

          if (modality === 'video') {
            videoModels.push(modelEntry);
          } else if (modality === 'music') {
            musicModels.push(modelEntry);
          } else if (modality === 'voice') {
            voiceModels.push(modelEntry);
          } else if (modality === 'image') {
            imageModels.push(modelEntry);
          } else {
            chatModels.push(modelEntry);
          }
        }

        // Ensure all verified Kie.ai TTS models + STT models are guaranteed present
        const mergedVoiceModels = [...voiceModels];
        for (const defVoice of defaultKieVoice) {
          const exists = mergedVoiceModels.some(v => v.id.toLowerCase() === defVoice.id.toLowerCase());
          if (!exists) {
            mergedVoiceModels.push(defVoice);
          }
        }

        // Merge user custom models if any
        if (Array.isArray(customModels) && customModels.length > 0) {
          for (const cm of customModels) {
            const cmId = (cm.id || '').trim();
            if (!cmId) continue;
            const cats = Array.isArray(cm.categories) ? cm.categories : [cm.category || 'chat'];
            const entry = { id: cmId, label: cm.label || cmId, lab: 'kie', isCustom: true, description: cm.description || 'Benutzerdefiniertes Modell' };
            if (cats.includes('chat') && !chatModels.some(x => x.id === cmId)) chatModels.unshift(entry);
            if (cats.includes('image') && !imageModels.some(x => x.id === cmId)) imageModels.unshift(entry);
            if (cats.includes('voice') && !mergedVoiceModels.some(x => x.id === cmId)) mergedVoiceModels.unshift(entry);
            if (cats.includes('video') && !videoModels.some(x => x.id === cmId)) videoModels.unshift(entry);
            if (cats.includes('music') && !musicModels.some(x => x.id === cmId)) musicModels.unshift(entry);
          }
        }

        return {
          chatModels: chatModels.length > 0 ? chatModels : defaultKieChat,
          imageModels: imageModels.length > 0 ? imageModels : defaultKieImage,
          voiceModels: mergedVoiceModels,
          videoModels: videoModels.length > 0 ? videoModels : defaultKieVideo,
          musicModels: musicModels.length > 0 ? musicModels : defaultKieMusic
        };
      }
    } catch (err) {
      console.warn('Kie.ai dynamic models fetch warning:', err);
    }

    return {
      chatModels: defaultKieChat,
      imageModels: defaultKieImage,
      voiceModels: defaultKieVoice,
      videoModels: defaultKieVideo,
      musicModels: defaultKieMusic
    };
  }

  // 1. Requesty Router
  if (id === 'requesty' || ep.includes('requesty.ai')) {
    return fetchRequestyApprovedModels({ apiKey: cleanKey, corsMode });
  }

  // 2. OpenAI Direct
  if (id === 'openai' || ep.includes('api.openai.com')) {
    try {
      const json = await getProxyFetch('https://api.openai.com/v1/models');
      const list = Array.isArray(json.data) ? json.data : [];

      const chatExclude = ['embedding', 'whisper', 'tts', 'moderation', 'realtime', 'babbage', 'davinci', 'audio', 'instruct'];
      const chatModels = list
        .filter(m => {
          const mid = m.id.toLowerCase();
          const isChat = mid.startsWith('gpt-') || mid.startsWith('o1') || mid.startsWith('o3') || mid.startsWith('chatgpt');
          const isNotExcluded = !chatExclude.some(ex => mid.includes(ex));
          return isChat && isNotExcluded;
        })
        .map(m => ({ id: m.id, label: m.id, lab: 'openai' }))
        .sort((a, b) => a.id.localeCompare(b.id));

      const imageModels = list
        .filter(m => m.id.toLowerCase().includes('dall-e'))
        .map(m => ({ id: m.id, label: m.id, lab: 'openai' }))
        .sort((a, b) => b.id.localeCompare(a.id));

      const voiceModels = list
        .filter(m => {
          const mid = m.id.toLowerCase();
          return mid.includes('tts') || mid.includes('whisper');
        })
        .map(m => ({ id: m.id, label: m.id, lab: 'openai' }));

      const videoModels = list
        .filter(m => m.id.toLowerCase().includes('sora'))
        .map(m => ({ id: m.id, label: m.id, lab: 'openai' }));

      return {
        chatModels: chatModels.length > 0 ? chatModels : [
          { id: 'gpt-4o-mini', label: 'gpt-4o-mini (Fast)' },
          { id: 'gpt-4o', label: 'gpt-4o (Full)' },
          { id: 'o3-mini', label: 'o3-mini (Reasoning)' }
        ],
        imageModels: imageModels.length > 0 ? imageModels : [
          { id: 'dall-e-3', label: 'dall-e-3' },
          { id: 'dall-e-2', label: 'dall-e-2' }
        ],
        voiceModels: voiceModels.length > 0 ? voiceModels : [
          { id: 'tts-1', label: 'tts-1 (OpenAI)' },
          { id: 'tts-1-hd', label: 'tts-1-hd (OpenAI)' },
          { id: 'whisper-1', label: 'whisper-1 (OpenAI)' }
        ],
        videoModels,
        musicModels: []
      };
    } catch (err) {
      console.warn('OpenAI models fetch warning:', err);
      return {
        chatModels: [
          { id: 'gpt-4o-mini', label: 'gpt-4o-mini' },
          { id: 'gpt-4o', label: 'gpt-4o' },
          { id: 'o3-mini', label: 'o3-mini' }
        ],
        imageModels: [
          { id: 'dall-e-3', label: 'dall-e-3' },
          { id: 'dall-e-2', label: 'dall-e-2' }
        ],
        voiceModels: [
          { id: 'tts-1', label: 'tts-1 (OpenAI)' },
          { id: 'tts-1-hd', label: 'tts-1-hd (OpenAI)' },
          { id: 'whisper-1', label: 'whisper-1 (OpenAI)' }
        ],
        videoModels: [],
        musicModels: []
      };
    }
  }

  // 3. Cloudflare Workers AI
  if (id === 'cloudflare' || ep.includes('cloudflare.com')) {
    let acc = accountId ? accountId.trim() : '';
    if (!acc && endpoint) {
      const match = endpoint.match(/accounts\/([a-f0-9]{32})/i) || endpoint.match(/v1\/([a-f0-9]{32})/i);
      if (match) acc = match[1];
    }

    if (!acc || acc.includes('{ACCOUNT_ID}')) {
      return {
        chatModels: [
          { id: '@cf/meta/llama-3.3-70b-instruct', label: '@cf/meta/llama-3.3-70b-instruct' },
          { id: '@cf/meta/llama-3.1-8b-instruct', label: '@cf/meta/llama-3.1-8b-instruct' },
          { id: '@cf/qwen/qwen2.5-coder-32b-instruct', label: '@cf/qwen/qwen2.5-coder-32b-instruct' },
          { id: '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b', label: '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b' }
        ],
        imageModels: [
          { id: '@cf/runwayml/stable-diffusion-v1-5-inpainting', label: '@cf/runwayml/stable-diffusion-v1-5-inpainting' },
          { id: '@cf/black-forest-labs/flux-1-schnell', label: '@cf/black-forest-labs/flux-1-schnell' },
          { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: '@cf/bytedance/stable-diffusion-xl-lightning' },
          { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', label: '@cf/stabilityai/stable-diffusion-xl-base-1.0' }
        ]
      };
    }

    try {
      const [chatRes, imgRes, inpaintRes] = await Promise.allSettled([
        getProxyFetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/models/search?task=Text%20Generation`),
        getProxyFetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/models/search?task=Text-to-Image`),
        getProxyFetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/models/search?task=Inpainting`)
      ]);

      const chatList = chatRes.status === 'fulfilled' && Array.isArray(chatRes.value.result)
        ? chatRes.value.result.map(m => {
            const modelName = m.name || m.id;
            return { id: modelName, label: modelName, description: m.description || '' };
          })
        : [];

      const rawImgList = [
        ...(imgRes.status === 'fulfilled' && Array.isArray(imgRes.value.result) ? imgRes.value.result : []),
        ...(inpaintRes.status === 'fulfilled' && Array.isArray(inpaintRes.value.result) ? inpaintRes.value.result : [])
      ];

      const seenImg = new Set();
      const imgList = [];
      for (const m of rawImgList) {
        const modelName = m.name || m.id;
        if (!seenImg.has(modelName)) {
          seenImg.add(modelName);
          imgList.push({ id: modelName, label: modelName, description: m.description || '' });
        }
      }

      // Ensure stable-diffusion-v1-5-inpainting is available
      if (!seenImg.has('@cf/runwayml/stable-diffusion-v1-5-inpainting')) {
        imgList.push({
          id: '@cf/runwayml/stable-diffusion-v1-5-inpainting',
          label: '@cf/runwayml/stable-diffusion-v1-5-inpainting',
          description: 'Stable Diffusion 1.5 Inpainting'
        });
      }

      return {
        chatModels: chatList.length > 0 ? chatList : [
          { id: '@cf/meta/llama-3.3-70b-instruct', label: '@cf/meta/llama-3.3-70b-instruct' },
          { id: '@cf/meta/llama-3.1-8b-instruct', label: '@cf/meta/llama-3.1-8b-instruct' },
          { id: '@cf/qwen/qwen2.5-coder-32b-instruct', label: '@cf/qwen/qwen2.5-coder-32b-instruct' }
        ],
        imageModels: imgList.length > 0 ? imgList : [
          { id: '@cf/runwayml/stable-diffusion-v1-5-inpainting', label: '@cf/runwayml/stable-diffusion-v1-5-inpainting' },
          { id: '@cf/black-forest-labs/flux-1-schnell', label: '@cf/black-forest-labs/flux-1-schnell' },
          { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: '@cf/bytedance/stable-diffusion-xl-lightning' },
          { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', label: '@cf/stabilityai/stable-diffusion-xl-base-1.0' }
        ]
      };
    } catch (err) {
      console.warn('Cloudflare models fetch warning:', err);
      return {
        chatModels: [{ id: '@cf/meta/llama-3.3-70b-instruct', label: '@cf/meta/llama-3.3-70b-instruct' }],
        imageModels: [{ id: '@cf/black-forest-labs/flux-1-schnell', label: '@cf/black-forest-labs/flux-1-schnell' }]
      };
    }
  }

  // 4. Anthropic Claude
  if (id === 'anthropic' || ep.includes('anthropic.com')) {
    try {
      const json = await getProxyFetch('https://api.anthropic.com/v1/models');
      const list = Array.isArray(json.data) ? json.data : [];
      const models = list.map(m => ({ id: m.id, label: m.display_name || m.id, lab: 'anthropic' }));
      return {
        chatModels: models.length > 0 ? models : [
          { id: 'claude-3-7-sonnet-20250219', label: 'claude-3-7-sonnet-20250219' },
          { id: 'claude-3-5-sonnet-20241022', label: 'claude-3-5-sonnet-20241022' },
          { id: 'claude-3-5-haiku-20241022', label: 'claude-3-5-haiku-20241022' }
        ],
        imageModels: []
      };
    } catch (err) {
      console.warn('Anthropic models fetch warning:', err);
      return {
        chatModels: [
          { id: 'claude-3-7-sonnet-20250219', label: 'claude-3-7-sonnet-20250219' },
          { id: 'claude-3-5-sonnet-20241022', label: 'claude-3-5-sonnet-20241022' },
          { id: 'claude-3-5-haiku-20241022', label: 'claude-3-5-haiku-20241022' }
        ],
        imageModels: []
      };
    }
  }

  // 5. DeepSeek
  if (id === 'deepseek' || ep.includes('deepseek.com')) {
    try {
      const json = await getProxyFetch('https://api.deepseek.com/models');
      const list = Array.isArray(json.data) ? json.data : [];
      const models = list.map(m => ({ id: m.id, label: m.id, lab: 'deepseek' }));
      return {
        chatModels: models.length > 0 ? models : [
          { id: 'deepseek-chat', label: 'deepseek-chat' },
          { id: 'deepseek-reasoner', label: 'deepseek-reasoner' }
        ],
        imageModels: []
      };
    } catch (err) {
      console.warn('DeepSeek models fetch warning:', err);
      return {
        chatModels: [
          { id: 'deepseek-chat', label: 'deepseek-chat' },
          { id: 'deepseek-reasoner', label: 'deepseek-reasoner' }
        ],
        imageModels: []
      };
    }
  }

  // 6. Universal Multi-Probe Waterfall Crawler für JEDEN Custom Provider & Gateway
  // (Ollama, LM Studio, vLLM, OpenRouter, Together, Fireworks, SiliconFlow, Azure, etc.)
  if (endpoint || (Array.isArray(customModels) && customModels.length > 0)) {
    try {
      const probeUrls = generateProbeUrls(endpoint);
      const probeResults = await Promise.allSettled(
        probeUrls.map(url => getProxyFetch(url))
      );

      const allRaw = [];
      for (const pr of probeResults) {
        if (pr.status === 'fulfilled' && pr.value) {
          const items = normalizeRawApiResponse(pr.value);
          allRaw.push(...items);
        }
      }

      const seenIds = new Set();
      const chatModels = [];
      const imageModels = [];
      const voiceModels = [];
      const videoModels = [];
      const musicModels = [];
      let totalScanned = 0;
      let filteredOutCount = 0;

      for (const m of allRaw) {
        const rawId = (typeof m === 'string' ? m : (m.id || m.model || m.model_id || m.model_name || m.name || m.slug || '')).trim();
        if (!rawId || seenIds.has(rawId.toLowerCase())) continue;
        seenIds.add(rawId.toLowerCase());
        totalScanned++;

        // Relevanz-Filter: Discard non-generative models (embeddings, rerankers, moderation)
        if (!isGenerativeUtilityModel(rawId, m)) {
          filteredOutCount++;
          continue;
        }

        const label = typeof m === 'object' ? (m.name || m.label || m.title || rawId) : rawId;
        const modality = classifyModelId(rawId, m);
        const pricingInfo = typeof m === 'object' ? getDetailedPricing(m, rawId, modality) : null;
        const isZdr = typeof m === 'object' && (m.data_retention === false || m.data_retention_days === 0);
        const modelEntry = {
          id: rawId,
          label: label !== rawId ? `${label} (${rawId})` : label,
          lab: id || 'custom',
          category: modality,
          capabilities: typeof m === 'object' ? (m.capabilities || m.tasks || m.modes) : null,
          description: typeof m === 'object' ? m.description : null,
          price: pricingInfo?.summary || undefined,
          pricing: pricingInfo || undefined,
          zeroRetention: isZdr || isLocal,
          dataRetentionDays: typeof m === 'object' && typeof m.data_retention_days === 'number' ? m.data_retention_days : (isZdr || isLocal ? 0 : null),
          dataUsedForTraining: typeof m === 'object' && typeof m.data_used_for_training === 'boolean' ? m.data_used_for_training : null
        };

        if (modality === 'video') videoModels.push(modelEntry);
        else if (modality === 'music') musicModels.push(modelEntry);
        else if (modality === 'voice') voiceModels.push(modelEntry);
        else if (modality === 'image') imageModels.push(modelEntry);
        else chatModels.push(modelEntry);
      }

      // Merge user custom models if any
      if (Array.isArray(customModels) && customModels.length > 0) {
        for (const cm of customModels) {
          const cmId = (cm.id || '').trim();
          if (!cmId) continue;
          const cats = Array.isArray(cm.categories) ? cm.categories : [cm.category || 'chat'];
          const entry = {
            id: cmId,
            label: cm.label || cmId,
            lab: id || 'custom',
            isCustom: true,
            description: cm.description || 'Benutzerdefiniertes Modell'
          };
          if (cats.includes('chat') && !chatModels.some(x => x.id === cmId)) chatModels.unshift(entry);
          if (cats.includes('image') && !imageModels.some(x => x.id === cmId)) imageModels.unshift(entry);
          if (cats.includes('voice') && !voiceModels.some(x => x.id === cmId)) voiceModels.unshift(entry);
          if (cats.includes('video') && !videoModels.some(x => x.id === cmId)) videoModels.unshift(entry);
          if (cats.includes('music') && !musicModels.some(x => x.id === cmId)) musicModels.unshift(entry);
        }
      }

      if (chatModels.length > 0 || imageModels.length > 0 || voiceModels.length > 0 || videoModels.length > 0 || musicModels.length > 0) {
        return {
          chatModels,
          imageModels,
          voiceModels,
          videoModels,
          musicModels,
          totalScanned,
          filteredOutCount
        };
      }
    } catch (err) {
      console.warn('Universal Multi-Probe crawler warning:', err);
    }
  }

  // Fallback if only custom models exist
  if (Array.isArray(customModels) && customModels.length > 0) {
    const chatModels = [];
    const imageModels = [];
    const voiceModels = [];
    const videoModels = [];
    const musicModels = [];
    for (const cm of customModels) {
      const cmId = (cm.id || '').trim();
      if (!cmId) continue;
      const cats = Array.isArray(cm.categories) ? cm.categories : [cm.category || 'chat'];
      const entry = { id: cmId, label: cm.label || cmId, lab: id || 'custom', isCustom: true, description: cm.description || 'Benutzerdefiniertes Modell' };
      if (cats.includes('chat')) chatModels.push(entry);
      if (cats.includes('image')) imageModels.push(entry);
      if (cats.includes('voice')) voiceModels.push(entry);
      if (cats.includes('video')) videoModels.push(entry);
      if (cats.includes('music')) musicModels.push(entry);
    }
    return { chatModels, imageModels, voiceModels, videoModels, musicModels, totalScanned: customModels.length, filteredOutCount: 0 };
  }

  return { chatModels: [], imageModels: [], voiceModels: [], videoModels: [], musicModels: [] };
}
