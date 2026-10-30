import { state } from './state.js';
import { sanitizeHTML } from './utils.js';

export function attachCurrentFileContext() {
  if (!state.activeFile) {
    alert('No active file opened.');
    return;
  }
  const code = state.editor.getValue();
  const input = document.getElementById('ai-input');
  input.value += `\n\n\`\`\`${state.activeFile}\n${code}\n\`\`\`\n`;
  input.focus();
}

export async function sendAIMessage() {
  const input = document.getElementById('ai-input');
  const text = input.value.trim();
  if (!text) return;

  if (!state.settings.apiKey) {
    alert('Please enter your API Key under "API Config" first.');
    document.getElementById('modal-settings').style.display = 'flex';
    return;
  }

  appendMessage('user', text, true);
  input.value = '';

  const assistantMsgElem = appendMessage('assistant', '<i class="fa-solid fa-spinner fa-spin"></i> Processing request...', false);

  try {
    let requestUrl = state.settings.endpoint;
    const reqHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${state.settings.apiKey}`
    };

    if (state.settings.corsMode === 'auto' || window.location.protocol.startsWith('http')) {
      requestUrl = '/api/chat';
      reqHeaders['x-api-endpoint'] = state.settings.endpoint;
    }

    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify({
        model: state.settings.model,
        messages: [
          { role: 'system', content: state.settings.sysPrompt },
          { role: 'user', content: text }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || errData.error || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content || 'No response returned from model.';

    const rawHtml = marked.parse(rawContent);
    assistantMsgElem.innerHTML = sanitizeHTML(rawHtml);

    addCodeActionButtons(assistantMsgElem);
  } catch (err) {
    assistantMsgElem.innerHTML = `<span style="color: var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i> Error: ${sanitizeHTML(err.message)}</span>`;
  }
}

export function appendMessage(role, content, isPlainText = false) {
  const chat = document.getElementById('ai-chat');
  const msg = document.createElement('div');
  msg.className = `msg msg-${role}`;
  if (isPlainText) {
    msg.textContent = content;
  } else {
    msg.innerHTML = sanitizeHTML(content);
  }
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
  return msg;
}

export function addCodeActionButtons(msgElem) {
  const codeBlocks = msgElem.querySelectorAll('pre code');
  codeBlocks.forEach(codeBlock => {
    const pre = codeBlock.parentElement;
    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display: flex; gap: 8px; margin-top: 6px;';

    const applyBtn = document.createElement('button');
    applyBtn.className = 'btn';
    applyBtn.style.fontSize = '11px';
    applyBtn.style.padding = '3px 8px';
    applyBtn.innerHTML = '<i class="fa-solid fa-arrow-down-to-bracket"></i> Insert at cursor';
    applyBtn.onclick = () => {
      if (!state.activeFile) {
        alert('No file opened!');
        return;
      }
      if (state.permissions === 'ro') {
        alert('Protected mode active! Modifications are blocked.');
        return;
      }
      state.editor.replaceSelection(codeBlock.innerText);
    };

    btnContainer.appendChild(applyBtn);
    pre.appendChild(btnContainer);
  });
}
