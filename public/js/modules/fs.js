import { state } from './state.js';
import { sanitizeHTML, sanitizeFileName } from './utils.js';

export function getFileIcon(ext) {
  switch (ext) {
    case 'html': return 'fa-brands fa-html5';
    case 'css': return 'fa-brands fa-css3-alt';
    case 'js': case 'mjs': return 'fa-brands fa-js';
    case 'json': return 'fa-solid fa-code';
    case 'py': return 'fa-brands fa-python';
    case 'md': return 'fa-brands fa-markdown';
    case 'png': case 'jpg': case 'jpeg': case 'svg': case 'webp': return 'fa-regular fa-image';
    default: return 'fa-regular fa-file-code';
  }
}

export function setEditorMode(ext) {
  let mode = 'text/plain';
  if (ext === 'js' || ext === 'ts' || ext === 'mjs') mode = 'javascript';
  else if (ext === 'html') mode = 'htmlmixed';
  else if (ext === 'css') mode = 'css';
  else if (ext === 'py') mode = 'python';
  else if (ext === 'json') mode = { name: 'javascript', json: true };
  else if (ext === 'md') mode = 'markdown';
  else if (['c', 'cpp', 'java', 'cs'].includes(ext)) mode = 'text/x-csrc';

  state.editor.setOption('mode', mode);
  document.getElementById('status-mode').textContent = ext.toUpperCase();
}

export async function openDirectory() {
  if (!window.showDirectoryPicker) {
    alert('File System Access API is not supported by your browser.\nPlease use Google Chrome, Microsoft Edge, Brave, or Opera.');
    return;
  }

  try {
    state.rootHandle = await window.showDirectoryPicker();
    const safeTitle = sanitizeHTML(state.rootHandle.name);
    document.getElementById('project-title').innerHTML = `<i class="fa-solid fa-folder-tree"></i> ${safeTitle}`;
    await renderFileTree(state.rootHandle);
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error(err);
      alert('Could not open directory: ' + err.message);
    }
  }
}

export async function renderFileTree(dirHandle) {
  const container = document.getElementById('file-tree');
  container.innerHTML = '';

  async function buildTree(handle, parentElem) {
    for await (const entry of handle.values()) {
      const item = document.createElement('div');
      item.className = `tree-node ${entry.kind}`;

      if (entry.kind === 'directory') {
        const safeDirName = sanitizeHTML(entry.name);
        item.innerHTML = `<span class="node-icon"><i class="fa-regular fa-folder"></i></span> <span>${safeDirName}</span>`;
        const childrenContainer = document.createElement('div');
        childrenContainer.className = 'tree-children';
        childrenContainer.style.display = 'none';

        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const isHidden = childrenContainer.style.display === 'none';
          childrenContainer.style.display = isHidden ? 'block' : 'none';
          item.querySelector('.node-icon i').className = isHidden ? 'fa-regular fa-folder-open' : 'fa-regular fa-folder';
        });

        parentElem.appendChild(item);
        parentElem.appendChild(childrenContainer);
        await buildTree(entry, childrenContainer);
      } else {
        const ext = entry.name.split('.').pop().toLowerCase();
        const iconClass = getFileIcon(ext);
        const safeFileName = sanitizeHTML(entry.name);
        item.innerHTML = `<span class="node-icon"><i class="${iconClass}"></i></span> <span>${safeFileName}</span>`;

        item.addEventListener('click', (e) => {
          e.stopPropagation();
          document.querySelectorAll('.tree-node').forEach(n => n.classList.remove('active'));
          item.classList.add('active');
          openFile(entry);
        });

        parentElem.appendChild(item);
      }
    }
  }

  await buildTree(dirHandle, container);
}

export async function openFile(fileHandle) {
  try {
    const file = await fileHandle.getFile();
    const text = await file.text();
    const path = fileHandle.name;

    state.openFiles.set(path, {
      handle: fileHandle,
      content: text,
      savedContent: text,
      dirty: false
    });

    activateTab(path);
  } catch (err) {
    alert('Could not read file: ' + err.message);
  }
}

export function activateTab(path) {
  state.activeFile = path;
  const fileData = state.openFiles.get(path);

  document.getElementById('editor-empty').style.display = 'none';
  state.editor.getWrapperElement().style.display = 'block';

  const ext = path.split('.').pop().toLowerCase();
  setEditorMode(ext);

  state.editor.setValue(fileData.content);
  state.editor.clearHistory();
  state.editor.refresh();

  document.getElementById('status-path').textContent = path;
  renderTabs();
}

export function renderTabs() {
  const tabBar = document.getElementById('tab-bar');
  tabBar.innerHTML = '';

  state.openFiles.forEach((data, path) => {
    const tab = document.createElement('div');
    tab.className = `tab ${path === state.activeFile ? 'active' : ''} ${data.dirty ? 'is-dirty' : ''}`;

    const safeName = sanitizeHTML(path);
    tab.innerHTML = `
      <span class="tab-name">${safeName}</span>
      <span class="tab-modified"></span>
      <span class="tab-close"><i class="fa-solid fa-xmark"></i></span>
    `;

    tab.addEventListener('click', () => activateTab(path));
    tab.querySelector('.tab-close').addEventListener('click', (e) => {
      e.stopPropagation();
      closeTab(path);
    });

    tabBar.appendChild(tab);
  });
}

export function updateTabDirtyState(path, isDirty) {
  const tabs = document.querySelectorAll('.tab');
  tabs.forEach(tab => {
    const nameElem = tab.querySelector('.tab-name');
    if (nameElem && nameElem.textContent === path) {
      if (isDirty) tab.classList.add('is-dirty');
      else tab.classList.remove('is-dirty');
    }
  });
}

export function closeTab(path) {
  const fileData = state.openFiles.get(path);
  if (fileData.dirty) {
    if (!confirm(`File "${path}" has unsaved changes. Discard changes and close?`)) {
      return;
    }
  }

  state.openFiles.delete(path);
  if (state.activeFile === path) {
    const remaining = Array.from(state.openFiles.keys());
    if (remaining.length > 0) {
      activateTab(remaining[remaining.length - 1]);
    } else {
      state.activeFile = null;
      state.editor.getWrapperElement().style.display = 'none';
      document.getElementById('editor-empty').style.display = 'flex';
      document.getElementById('status-path').textContent = 'No active file';
    }
  }
  renderTabs();
}

export async function saveActiveFile() {
  if (!state.activeFile) return;

  if (state.permissions === 'ro') {
    alert('Protected mode active (Read-Only)! Switch to Read/Write access in the top bar to save modifications.');
    return;
  }

  const fileData = state.openFiles.get(state.activeFile);
  try {
    const writable = await fileData.handle.createWritable();
    await writable.write(state.editor.getValue());
    await writable.close();

    fileData.savedContent = state.editor.getValue();
    fileData.dirty = false;
    updateTabDirtyState(state.activeFile, false);

    const origPath = document.getElementById('status-path').textContent;
    document.getElementById('status-path').textContent = `✓ Saved: ${state.activeFile}`;
    setTimeout(() => {
      document.getElementById('status-path').textContent = origPath;
    }, 2000);
  } catch (err) {
    console.error(err);
    alert('Could not save file: ' + err.message);
  }
}

export async function createNewFilePrompt() {
  if (!state.rootHandle) {
    alert('Please open a project folder first.');
    return;
  }

  if (state.permissions === 'ro') {
    alert('Protected mode active (Read-Only)! Creation of new files is blocked.');
    return;
  }

  const rawInput = prompt('Enter new filename (e.g., app.js, index.html):');
  const safeName = sanitizeFileName(rawInput);
  if (!safeName) {
    if (rawInput) alert('Invalid filename. Special characters and path traversal patterns are blocked.');
    return;
  }

  try {
    const fileHandle = await state.rootHandle.getFileHandle(safeName, { create: true });
    await renderFileTree(state.rootHandle);
    await openFile(fileHandle);
  } catch (err) {
    alert('Could not create file: ' + err.message);
  }
}

export function setPermissionMode(mode) {
  state.permissions = mode;
  const toggle = document.getElementById('perm-toggle');

  if (mode === 'rw') {
    toggle.className = 'badge-perm badge-rw';
    toggle.innerHTML = `<i class="fa-solid fa-lock-open"></i> <span>Access: Read / Write</span>`;
  } else {
    toggle.className = 'badge-perm badge-ro';
    toggle.innerHTML = `<i class="fa-solid fa-lock"></i> <span>Access: Read-Only (Protected)</span>`;
  }
}
