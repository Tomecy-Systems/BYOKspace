import { state, safeStore } from './modules/state.js';
import { updateTabDirtyState, openDirectory, createNewFilePrompt, saveActiveFile, renderFileTree, setPermissionMode } from './modules/fs.js';
import { attachCurrentFileContext, sendAIMessage } from './modules/chat.js';
import { generateImage, saveGeneratedImageToProject } from './modules/image.js';

window.addEventListener('DOMContentLoaded', () => {
  initEditor();
  initEvents();
  loadSettingsUI();
});

function initEditor() {
  state.editor = CodeMirror.fromTextArea(document.getElementById('code-editor'), {
    lineNumbers: true,
    theme: 'dracula',
    mode: 'javascript',
    indentUnit: 2,
    tabSize: 2,
    lineWrapping: false,
    autoCloseBrackets: true,
    matchBrackets: true
  });

  state.editor.on('change', () => {
    if (!state.activeFile) return;
    const currentData = state.openFiles.get(state.activeFile);
    if (currentData) {
      const val = state.editor.getValue();
      currentData.dirty = (val !== currentData.savedContent);
      currentData.content = val;
      updateTabDirtyState(state.activeFile, currentData.dirty);
    }
  });

  state.editor.on('cursorActivity', () => {
    const pos = state.editor.getCursor();
    document.getElementById('status-pos').textContent = `Ln ${pos.line + 1}, Col ${pos.ch + 1}`;
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveActiveFile();
    }
  });
}

function initEvents() {
  document.getElementById('btn-open-dir').addEventListener('click', openDirectory);
  document.getElementById('btn-new-file').addEventListener('click', createNewFilePrompt);
  document.getElementById('btn-save').addEventListener('click', saveActiveFile);
  document.getElementById('btn-refresh-tree').addEventListener('click', () => {
    if (state.rootHandle) renderFileTree(state.rootHandle);
  });

  // View mode switcher (Split / Center Chat / Editor)
  document.querySelectorAll('.view-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.getAttribute('data-view');
      document.body.className = `view-${view}`;
      if (state.editor) setTimeout(() => state.editor.refresh(), 100);
    });
  });

  // Image Studio panel
  const imgPanel = document.getElementById('image-panel');
  document.getElementById('btn-toggle-image').addEventListener('click', () => {
    imgPanel.style.display = imgPanel.style.display === 'flex' ? 'none' : 'flex';
  });
  document.getElementById('btn-close-image').addEventListener('click', () => {
    imgPanel.style.display = 'none';
  });

  // Permissions modal
  const permModal = document.getElementById('modal-perm');
  document.getElementById('perm-toggle').addEventListener('click', () => permModal.style.display = 'flex');
  document.getElementById('btn-close-perm').addEventListener('click', () => permModal.style.display = 'none');
  document.getElementById('btn-save-perm').addEventListener('click', () => {
    const isRw = document.getElementById('perm-radio-rw').checked;
    setPermissionMode(isRw ? 'rw' : 'ro');
    permModal.style.display = 'none';
  });

  // Settings modal
  const settingsModal = document.getElementById('modal-settings');
  document.getElementById('btn-settings').addEventListener('click', () => settingsModal.style.display = 'flex');
  document.getElementById('btn-close-settings').addEventListener('click', () => settingsModal.style.display = 'none');
  document.getElementById('btn-cancel-settings').addEventListener('click', () => settingsModal.style.display = 'none');
  document.getElementById('btn-save-settings').addEventListener('click', saveSettings);

  // Chat controls
  document.getElementById('btn-send-ai').addEventListener('click', sendAIMessage);
  document.getElementById('ai-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      sendAIMessage();
    }
  });
  document.getElementById('btn-add-context').addEventListener('click', attachCurrentFileContext);

  // Image actions
  document.getElementById('btn-generate-image').addEventListener('click', generateImage);
  document.getElementById('btn-save-image-project').addEventListener('click', saveGeneratedImageToProject);
}

function loadSettingsUI() {
  document.getElementById('cfg-endpoint').value = state.settings.endpoint;
  document.getElementById('cfg-apikey').value = state.settings.apiKey;
  document.getElementById('cfg-model').value = state.settings.model;
  document.getElementById('cfg-cors-mode').value = state.settings.corsMode;
  document.getElementById('cfg-sysprompt').value = state.settings.sysPrompt;
}

function saveSettings() {
  let endpoint = document.getElementById('cfg-endpoint').value.trim();
  if (endpoint && !endpoint.endsWith('/chat/completions') && !endpoint.includes('generate')) {
    if (endpoint.endsWith('/')) {
      endpoint += 'chat/completions';
    } else if (endpoint.endsWith('/v1')) {
      endpoint += '/chat/completions';
    }
  }

  state.settings.endpoint = endpoint || 'https://router.requesty.ai/v1/chat/completions';
  state.settings.apiKey = document.getElementById('cfg-apikey').value.trim();
  state.settings.model = document.getElementById('cfg-model').value.trim();
  state.settings.corsMode = document.getElementById('cfg-cors-mode').value;
  state.settings.sysPrompt = document.getElementById('cfg-sysprompt').value.trim();

  safeStore.setItem('vibe_endpoint', state.settings.endpoint);
  safeStore.setItem('vibe_apikey', state.settings.apiKey);
  safeStore.setItem('vibe_model', state.settings.model);
  safeStore.setItem('vibe_cors_mode', state.settings.corsMode);
  safeStore.setItem('vibe_sysprompt', state.settings.sysPrompt);

  document.getElementById('modal-settings').style.display = 'none';
}
