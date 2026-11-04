/**
 * API Client for Chat Completions and Image Generation
 */

import { dataURLtoBlob, createImg2ImgDitherMask, toByteArray } from './maskUtils';

/**
 * Detects the active image provider from endpoint and/or model ID
 */
export function getImageProviderFromEndpoint(endpoint = '', defaultImgModel = '') {
  const ep = (endpoint || '').toLowerCase().trim();
  const m = (defaultImgModel || '').toLowerCase().trim();

  if (ep.includes('api.openai.com')) return 'openai';
  if (ep.includes('requesty.ai')) return 'requesty';
  if (ep.includes('cloudflare.com')) return 'cloudflare';
  if (ep.includes('stability.ai')) return 'stability';
  if (ep.includes('civitai.com')) return 'civitai';
  if (ep.includes('anthropic.com')) return 'anthropic';
  if (ep.includes('deepseek.com')) return 'deepseek';

  if (m.includes('dall-e')) return 'openai';
  if (m.includes('flux') || m.includes('@cf/')) return 'cloudflare';
  if (m.includes('sdxl') || m.includes('civitai')) return 'civitai';

  return 'custom';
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

  if (ep.includes('anthropic.com') || ep.includes('deepseek.com')) {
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
 * Returns ONLY the models available for the active API endpoint and the given Studio mode
 */
export function getAvailableImageModelsForMode({
  providerId = '',
  endpoint = '',
  dynamicModels = [],
  mode = 'txt2img'
}) {
  const provider = providerId || getImageProviderFromEndpoint(endpoint);
  let candidates = [];

  if (provider === 'openai') {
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
            label: isD3 ? 'DALL-E 3 (OpenAI)' : 'DALL-E 2 (OpenAI)'
          };
        });
      }
    }
  } else if (provider === 'requesty') {
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(m => ({
        id: typeof m === 'string' ? m : (m?.id || m?.name || ''),
        label: typeof m === 'string' ? m : (m?.label || m?.name || m?.id || '')
      })).filter(m => !!m.id);
    } else {
      candidates = [
        { id: 'openai/dall-e-2', label: 'openai/dall-e-2 (Img2Img & Inpaint)' },
        { id: 'stabilityai/stable-diffusion-xl-base-1.0', label: 'stabilityai/stable-diffusion-xl-base-1.0 (SDXL)' },
        { id: 'black-forest-labs/flux-1-schnell', label: 'black-forest-labs/flux-1-schnell (Flux)' },
        { id: 'azure/openai/gpt-image-1', label: 'azure/openai/gpt-image-1 (DALL-E 3 Proxy)' },
        { id: 'openai/dall-e-3', label: 'openai/dall-e-3' }
      ];
    }
  } else if (provider === 'cloudflare') {
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(m => ({
        id: m.id,
        label: m.label || m.id
      }));
    } else {
      candidates = [
        { id: '@cf/black-forest-labs/flux-1-schnell', label: 'Cloudflare Flux 1 Schnell' },
        { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', label: 'Cloudflare SDXL 1.0' },
        { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: 'Cloudflare SDXL Lightning' }
      ];
    }
  } else if (provider === 'stability') {
    candidates = [
      { id: 'sdxl-1.0', label: 'Stability SDXL 1.0' },
      { id: 'stable-diffusion-v1-6', label: 'Stability SD 1.6' }
    ];
  } else if (provider === 'civitai') {
    candidates = [
      { id: 'urn:air:sdxl:checkpoint:civitai:101055@128078', label: 'Civitai SDXL Checkpoint' }
    ];
  } else {
    // Custom endpoint
    if (Array.isArray(dynamicModels) && dynamicModels.length > 0) {
      candidates = dynamicModels.map(m => ({ id: m.id, label: m.label || m.id }));
    } else {
      candidates = [
        { id: 'dall-e-3', label: 'DALL-E 3' },
        { id: 'dall-e-2', label: 'DALL-E 2' },
        { id: 'sdxl-1.0', label: 'SDXL 1.0' }
      ];
    }
  }

  // Filter candidates by capability for current mode
  return candidates.filter(m => checkModelSupportsMode(m.id, mode, endpoint));
}

export async function streamChatCompletion({
  messages,
  endpoint,
  apiKey,
  model,
  sysPrompt,
  corsMode = 'auto',
  onDelta,
  signal
}) {
  let requestUrl = endpoint || 'https://router.requesty.ai/v1/chat/completions';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
    requestUrl = '/api/chat';
    headers['x-api-endpoint'] = endpoint;
  }

  const payload = {
    model: model || 'openai/gpt-4o-mini',
    messages: [
      ...(sysPrompt ? [{ role: 'system', content: sysPrompt }] : []),
      ...messages
    ],
    stream: true
  };

  const response = await fetch(requestUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    let errMsg = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.error?.message || errJson.error || errMsg;
    } catch {
      if (errText) errMsg = errText;
    }
    throw new Error(errMsg);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]') continue;
      if (trimmed.startsWith('data: ')) {
        try {
          const json = JSON.parse(trimmed.slice(6));
          const delta = json.choices?.[0]?.delta?.content || '';
          if (delta) {
            accumulated += delta;
            onDelta(accumulated, delta);
          }
        } catch {
          // Ignore incomplete chunks
        }
      }
    }
  }

  return accumulated;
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
  isMasked = false,
  maskBlob = null,
  maskDataUrl = null,
  strength = 0.65,
  activeLoras = [],
  endpoint,
  apiKey,
  corsMode = 'auto'
}) {
  let targetEndpoint = (endpoint && endpoint.trim()) ? endpoint.trim() : 'https://api.openai.com/v1/images/generations';
  if (!targetEndpoint.startsWith('http://') && !targetEndpoint.startsWith('https://')) {
    targetEndpoint = `https://${targetEndpoint}`;
  }

  // Check for unreplaced template placeholders
  if (targetEndpoint.includes('{ACCOUNT_ID}') || targetEndpoint.includes('{GATEWAY_NAME}')) {
    throw new Error('Your Cloudflare URL still contains the placeholder {ACCOUNT_ID}. Please open "API Config" at the top right and enter your real Cloudflare Account ID.');
  }

  const isImg2Img = !!referenceImageDataUrl;
  const isOpenAI = targetEndpoint.includes('api.openai.com');
  const isRequesty = targetEndpoint.includes('requesty.ai');
  const isCloudflareDirect = targetEndpoint.includes('api.cloudflare.com');

  let targetModel = model || (isOpenAI ? 'dall-e-3' : 'azure/openai/gpt-image-1');

  // Align DALL-E model IDs on Requesty router
  if (isRequesty) {
    if (!targetModel || targetModel === 'dall-e-3') {
      targetModel = 'azure/openai/gpt-image-1';
    } else if (targetModel === 'dall-e-2') {
      targetModel = 'openai/dall-e-2';
    }
  }

  const isDallE2 = (targetModel === 'dall-e-2' || targetModel === 'openai/dall-e-2' || targetModel.includes('dall-e-2'));
  const useEditsEndpoint = (isImg2Img || isMasked) && (isOpenAI || (isRequesty && isDallE2));

  if (useEditsEndpoint) {
    const editsEndpoint = targetEndpoint.replace('/images/generations', '/images/edits');
    let requestUrl = editsEndpoint;
    const formData = new FormData();
    const refBlob = referenceImageBlob || dataURLtoBlob(referenceImageDataUrl);
    formData.append('image', refBlob, 'reference.png');

    // In DALL-E 2 edits:
    // When masked (inpaint/clothes): user-drawn mask determines edit area (alpha 0 = edit, alpha 255 = keep)
    // When unmasked (pure img2img): use a Bayer dither anchor mask so reference image pixels are anchored
    // according to (1 - strength) and DALL-E 2 transforms the reference image rather than ignoring it!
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

    formData.append('model', isRequesty ? 'openai/dall-e-2' : 'dall-e-2');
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

    if (isCloudflareDirect) {
      // Cloudflare Workers AI direct schema
      const isFlux = targetEndpoint.includes('flux') || (model && model.includes('flux'));
      payload = {
        prompt
      };
      if (seed !== -1 && seed !== undefined) {
        payload.seed = seed;
      }
      if (!isFlux) {
        if (negPrompt) {
          payload.negative_prompt = negPrompt;
        }
        if (cfgScale) {
          payload.guidance = cfgScale;
        }
        if (isImg2Img) {
          payload.image = referenceImageDataUrl;
          payload.strength = strength;
        }
        if (isMasked && maskDataUrl) {
          payload.mask = maskDataUrl;
        }
      } else {
        payload.steps = 4;
      }
    } else {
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

  let requestUrl = endpoint || 'https://router.requesty.ai/v1/chat/completions';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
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

export async function testProviderConnection({ endpoint, apiKey, model, type = 'chat', corsMode = 'auto' }) {
  if (!apiKey || !apiKey.trim()) {
    return { success: false, message: 'Bitte gib zuerst einen API-Key oder Token ein.' };
  }
  if (!endpoint || !endpoint.trim()) {
    return { success: false, message: 'Kein Endpoint angegeben.' };
  }
  if (endpoint.includes('{ACCOUNT_ID}')) {
    return { success: false, message: 'In der URL steht noch der Platzhalter {ACCOUNT_ID}. Bitte trage deine echte Cloudflare Account-ID ein.' };
  }

  const startTime = Date.now();
  let requestUrl = endpoint.trim();
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey.trim()}`
  };

  if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
    requestUrl = '/api/chat';
    headers['x-api-endpoint'] = endpoint.trim();
  }

  try {
    let payload;
    const isCloudflareDirect = endpoint.includes('api.cloudflare.com');
    const isCloudflareV1 = endpoint.includes('/ai/v1');

    if (isCloudflareDirect && !isCloudflareV1) {
      if (type === 'image') {
        payload = { prompt: 'minimal test ping' };
      } else {
        payload = { prompt: 'ping', max_tokens: 2 };
      }
    } else if (endpoint.includes('api.anthropic.com')) {
      headers['x-api-key'] = apiKey.trim();
      headers['anthropic-version'] = '2023-06-01';
      payload = {
        model: model || 'claude-3-5-sonnet-20241022',
        messages: [{ role: 'user', content: 'Ping' }],
        max_tokens: 3
      };
    } else if (endpoint.includes('requesty.ai')) {
      if (type === 'image') {
        // Instant non-credit consuming check via Requesty image catalog
        const testEp = 'https://router.requesty.ai/v1/models/image';
        if (corsMode === 'auto' || window.location.protocol.startsWith('http')) {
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
          model: model || 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 3,
          stream: false
        };
      }
    } else if (type === 'image') {
      payload = {
        model: model || 'dall-e-3',
        prompt: 'test ping',
        n: 1,
        size: '1024x1024'
      };
    } else {
      // Cloudflare v1 / OpenAI format
      let testModel = model;
      if (endpoint.includes('cloudflare.com') && (!testModel || testModel.includes('gpt-4o'))) {
        testModel = '@cf/meta/llama-3.3-70b-instruct';
      }
      payload = {
        model: testModel || 'openai/gpt-4o-mini',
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
 * Fetches only the models approved for the user's API Key / Organization from Requesty.
 * When authenticated, GET /v1/models/chat and GET /v1/models/image return ONLY approved models.
 */
export async function fetchRequestyApprovedModels({ apiKey, corsMode = 'auto' }) {
  if (!apiKey || !apiKey.trim()) {
    return { chatModels: [], imageModels: [] };
  }

  const cleanKey = apiKey.trim();
  const headers = {
    'Authorization': `Bearer ${cleanKey}`
  };

  const fetchEndpoint = async (url) => {
    let reqUrl = url;
    const reqHeaders = { ...headers };
    if (corsMode === 'auto' || (typeof window !== 'undefined' && window.location.protocol.startsWith('http'))) {
      reqUrl = '/api/chat';
      reqHeaders['x-api-endpoint'] = url;
    }
    const res = await fetch(reqUrl, { method: 'GET', headers: reqHeaders });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errTxt}`);
    }
    const json = await res.json();
    return Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
  };

  const [chatResult, imageResult] = await Promise.allSettled([
    fetchEndpoint('https://router.requesty.ai/v1/models/chat'),
    fetchEndpoint('https://router.requesty.ai/v1/models/image')
  ]);

  const chatModels = chatResult.status === 'fulfilled'
    ? chatResult.value.map(m => ({
        id: m.id,
        label: m.id,
        lab: m.model_lab || (m.id.includes('/') ? m.id.split('/')[0] : 'other'),
        description: m.description || ''
      })).sort((a, b) => a.id.localeCompare(b.id))
    : [];

  const imageModels = imageResult.status === 'fulfilled'
    ? imageResult.value.map(m => ({
        id: m.id,
        label: m.id,
        lab: m.model_lab || (m.id.includes('/') ? m.id.split('/')[0] : 'other'),
        description: m.description || ''
      })).sort((a, b) => a.id.localeCompare(b.id))
    : [];

  return { chatModels, imageModels };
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
  corsMode = 'auto'
}) {
  if (!apiKey || !apiKey.trim()) {
    return { chatModels: [], imageModels: [] };
  }

  const cleanKey = apiKey.trim();
  const id = providerId ? providerId.toLowerCase() : '';
  const ep = endpoint ? endpoint.toLowerCase() : '';

  const getProxyFetch = async (url, customHeaders = {}) => {
    let reqUrl = url;
    const reqHeaders = {
      'Authorization': `Bearer ${cleanKey}`,
      ...customHeaders
    };
    if (corsMode === 'auto' || (typeof window !== 'undefined' && window.location.protocol.startsWith('http'))) {
      reqUrl = '/api/chat';
      reqHeaders['x-api-endpoint'] = url;
    }
    const res = await fetch(reqUrl, { method: 'GET', headers: reqHeaders });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errTxt}`);
    }
    return res.json();
  };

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

      return {
        chatModels: chatModels.length > 0 ? chatModels : [
          { id: 'gpt-4o-mini', label: 'gpt-4o-mini (Fast)' },
          { id: 'gpt-4o', label: 'gpt-4o (Full)' },
          { id: 'o3-mini', label: 'o3-mini (Reasoning)' }
        ],
        imageModels: imageModels.length > 0 ? imageModels : [
          { id: 'dall-e-3', label: 'dall-e-3' },
          { id: 'dall-e-2', label: 'dall-e-2' }
        ]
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
        ]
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
          { id: '@cf/black-forest-labs/flux-1-schnell', label: '@cf/black-forest-labs/flux-1-schnell' },
          { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: '@cf/bytedance/stable-diffusion-xl-lightning' },
          { id: '@cf/stabilityai/stable-diffusion-xl-base-1.0', label: '@cf/stabilityai/stable-diffusion-xl-base-1.0' }
        ]
      };
    }

    try {
      const [chatRes, imgRes] = await Promise.allSettled([
        getProxyFetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/models/search?task=Text%20Generation`),
        getProxyFetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/models/search?task=Text-to-Image`)
      ]);

      const chatList = chatRes.status === 'fulfilled' && Array.isArray(chatRes.value.result)
        ? chatRes.value.result.map(m => {
            const modelName = m.name || m.id;
            return { id: modelName, label: modelName, description: m.description || '' };
          })
        : [];

      const imgList = imgRes.status === 'fulfilled' && Array.isArray(imgRes.value.result)
        ? imgRes.value.result.map(m => {
            const modelName = m.name || m.id;
            return { id: modelName, label: modelName, description: m.description || '' };
          })
        : [];

      return {
        chatModels: chatList.length > 0 ? chatList : [
          { id: '@cf/meta/llama-3.3-70b-instruct', label: '@cf/meta/llama-3.3-70b-instruct' },
          { id: '@cf/meta/llama-3.1-8b-instruct', label: '@cf/meta/llama-3.1-8b-instruct' },
          { id: '@cf/qwen/qwen2.5-coder-32b-instruct', label: '@cf/qwen/qwen2.5-coder-32b-instruct' }
        ],
        imageModels: imgList.length > 0 ? imgList : [
          { id: '@cf/black-forest-labs/flux-1-schnell', label: '@cf/black-forest-labs/flux-1-schnell' },
          { id: '@cf/bytedance/stable-diffusion-xl-lightning', label: '@cf/bytedance/stable-diffusion-xl-lightning' }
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

  // 6. Custom OpenAI-compatible / Local Server (Ollama, LM Studio, vLLM, OpenRouter)
  if (endpoint) {
    try {
      let modelsUrl = endpoint.trim();
      if (modelsUrl.includes('/chat/completions')) {
        modelsUrl = modelsUrl.replace('/chat/completions', '/models');
      } else if (!modelsUrl.endsWith('/models')) {
        modelsUrl = `${modelsUrl.replace(/\/+$/, '')}/models`;
      }

      const json = await getProxyFetch(modelsUrl);
      const list = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
      const models = list.map(m => ({ id: m.id || m.name, label: m.name || m.id }));
      if (models.length > 0) {
        return { chatModels: models, imageModels: [] };
      }
    } catch (err) {
      console.warn('Custom provider models fetch warning:', err);
    }
  }

  return { chatModels: [], imageModels: [] };
}
