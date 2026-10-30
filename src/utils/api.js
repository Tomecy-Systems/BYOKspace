/**
 * API Client for Chat Completions and Image Generation
 */

import { dataURLtoBlob } from './maskUtils';

/**
 * Checks if a given image model & endpoint support Image-to-Image / Inpainting
 */
export function checkImageModelImg2ImgSupport(model, endpoint) {
  const m = (model || '').toLowerCase().trim();
  const ep = (endpoint || '').toLowerCase().trim();

  // If no model configured at all
  if (!m) {
    return {
      supported: false,
      reason: 'Kein Bild-Modell ausgewählt. Bitte wähle in der API-Konfiguration ein Modell aus.'
    };
  }

  // DALL-E 3 does not support img2img or edits API in OpenAI standard API
  if (m === 'dall-e-3' || m.includes('dall-e-3')) {
    return {
      supported: false,
      reason: 'DALL-E 3 unterstützt über die API kein Image-to-Image oder Inpainting. Bitte wechsle zu einem kompatiblen Modell (z. B. dall-e-2, SDXL oder Flux).'
    };
  }

  // Known models that DO support img2img / inpaint
  const isSdxlOrFlux = m.includes('sdxl') || m.includes('stable-diffusion') || m.includes('flux') || m.includes('civitai');
  const isOpenAiEdits = m.includes('dall-e-2') || ep.includes('openai.com') || ep.includes('stability.ai');
  const isGeminiVision = m.includes('imagen') || m.includes('gemini');

  // If endpoint is Anthropic or DeepSeek without custom image proxy
  if (ep.includes('anthropic.com') || ep.includes('deepseek.com')) {
    return {
      supported: false,
      reason: 'Der aktuelle Provider bietet keine native Image-to-Image Generierung.'
    };
  }

  return {
    supported: true,
    reason: ''
  };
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
  const isCloudflareDirect = targetEndpoint.includes('api.cloudflare.com');

  if ((isImg2Img || isMasked) && isOpenAI) {
    const editsEndpoint = targetEndpoint.replace('/images/generations', '/images/edits');
    let requestUrl = editsEndpoint;
    const formData = new FormData();
    const refBlob = referenceImageBlob || dataURLtoBlob(referenceImageDataUrl);
    formData.append('image', refBlob, 'reference.png');

    if (isMasked && maskBlob) {
      formData.append('mask', maskBlob, 'mask.png');
    }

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
      // Flux does NOT support guidance or negative_prompt on Cloudflare Workers AI
      if (!isFlux) {
        if (negPrompt) {
          payload.negative_prompt = negPrompt;
        }
        if (cfgScale) {
          payload.guidance = cfgScale;
        }
      } else {
        // Flux allows num_steps (1-8 for schnell, default 4)
        payload.num_steps = 4;
      }
    } else {
      // Standard OpenAI / Gateway schema
      let targetModel = model || 'azure/openai/gpt-image-1';

      // Auto-map unsupported generic names on Requesty router:
      if (targetEndpoint.includes('requesty.ai')) {
        if (!targetModel || targetModel === 'dall-e-3' || targetModel === 'dall-e-2') {
          targetModel = 'azure/openai/gpt-image-1';
        }
      }

      const isStrictOpenAiSchema = targetEndpoint.includes('api.openai.com') || targetEndpoint.includes('requesty.ai');

      let validSize = size || '1024x1024';
      if (isStrictOpenAiSchema && (targetModel.includes('dall-e') || targetModel.includes('gpt-image'))) {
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

      // Only attach extended parameters (guidance/seed/negPrompt) for providers that support them (SD, Civitai, etc.)
      if (!isStrictOpenAiSchema) {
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
