import { state } from './state.js';
import { sanitizeHTML, sanitizeFileName } from './utils.js';
import { renderFileTree } from './fs.js';

export async function generateImage() {
  const promptInput = document.getElementById('img-prompt').value.trim();
  const modelInput = document.getElementById('img-model').value.trim() || 'dall-e-3';

  if (!promptInput) {
    alert('Please describe the image you want to generate.');
    return;
  }

  if (!state.settings.apiKey) {
    alert('Please enter your API Key under "API Config" first.');
    document.getElementById('modal-settings').style.display = 'flex';
    return;
  }

  const placeholder = document.getElementById('img-placeholder-text');
  const previewImg = document.getElementById('img-preview');
  const saveBtn = document.getElementById('btn-save-image-project');

  placeholder.style.display = 'block';
  placeholder.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Rendering image...';
  previewImg.style.display = 'none';
  saveBtn.style.display = 'none';

  try {
    const payload = {
      model: modelInput,
      prompt: promptInput,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json'
    };

    let endpoint = state.settings.endpoint.replace('/chat/completions', '/images/generations');
    let requestUrl = endpoint;
    const reqHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${state.settings.apiKey}`
    };

    if (state.settings.corsMode === 'auto' || window.location.protocol.startsWith('http')) {
      requestUrl = '/api/chat';
      reqHeaders['x-api-endpoint'] = endpoint;
    }

    const res = await fetch(requestUrl, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error?.message || errData.error || `HTTP ${res.status}: ${res.statusText}`);
    }

    const data = await res.json();
    const imgItem = data.data?.[0];

    if (!imgItem) throw new Error('No image data returned from provider.');

    let imageUrl = '';
    if (imgItem.b64_json) {
      imageUrl = `data:image/png;base64,${imgItem.b64_json}`;
      const byteChars = atob(imgItem.b64_json);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      state.lastGeneratedImageBlob = new Blob([new Uint8Array(byteNums)], { type: 'image/png' });
    } else if (imgItem.url) {
      imageUrl = imgItem.url;
      const blobRes = await fetch(imageUrl);
      state.lastGeneratedImageBlob = await blobRes.blob();
    }

    previewImg.src = imageUrl;
    previewImg.style.display = 'block';
    placeholder.style.display = 'none';
    saveBtn.style.display = 'inline-flex';

  } catch (err) {
    placeholder.innerHTML = `<span style="color: var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i> ${sanitizeHTML(err.message)}</span>`;
  }
}

export async function saveGeneratedImageToProject() {
  if (!state.lastGeneratedImageBlob) {
    alert('No image ready to save.');
    return;
  }
  if (!state.rootHandle) {
    alert('Please open a project folder first.');
    return;
  }
  if (state.permissions === 'ro') {
    alert('Protected mode active! Cannot save images to local project in Read-Only mode.');
    return;
  }

  const rawName = prompt('Enter filename to save image as (e.g. hero-banner.png, logo.png):', 'generated-image.png');
  const safeName = sanitizeFileName(rawName);
  if (!safeName) return;

  try {
    const fileHandle = await state.rootHandle.getFileHandle(safeName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(state.lastGeneratedImageBlob);
    await writable.close();

    await renderFileTree(state.rootHandle);
    alert(`Successfully saved ${safeName} to project folder!`);
  } catch (err) {
    alert('Could not save image: ' + err.message);
  }
}
