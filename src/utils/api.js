/**
 * API Client for Chat Completions and Image Generation
 */

import { dataURLtoBlob } from './maskUtils';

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
    throw new Error('In deiner Cloudflare-URL steht noch der Platzhalter {ACCOUNT_ID}. Bitte öffne oben rechts "API Config" und trage dort deine echte Cloudflare Account-ID ein.');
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
      payload = {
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

    if (isCloudflareDirect) {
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
      payload = {
        model: model || 'openai/gpt-4o-mini',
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
            errMsg += ' (Requesty: Bitte Modellname oder Guthaben prüfen)';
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
      message: `Erfolgreich verbunden (${latencyMs}ms)`
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      latencyMs: Date.now() - startTime,
      message: `Verbindungsfehler: ${err.message}`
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
