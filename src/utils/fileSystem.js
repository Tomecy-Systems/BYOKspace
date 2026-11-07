/**
 * File System Access API Utilities
 */

export async function openDirectoryPicker() {
  if (!window.showDirectoryPicker) {
    throw new Error('File System Access API is not supported in this browser. Please use Chrome, Edge or Brave.');
  }
  const handle = await window.showDirectoryPicker();
  return handle;
}

export async function scanDirectoryTree(dirHandle, path = '') {
  const entries = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'dist') continue;
    const currentPath = path ? `${path}/${name}` : name;
    if (handle.kind === 'directory') {
      const children = await scanDirectoryTree(handle, currentPath);
      entries.push({
        name,
        path: currentPath,
        kind: 'directory',
        handle,
        children: children.sort((a, b) => {
          if (a.kind === b.kind) return a.name.localeCompare(b.name);
          return a.kind === 'directory' ? -1 : 1;
        })
      });
    } else {
      entries.push({
        name,
        path: currentPath,
        kind: 'file',
        handle
      });
    }
  }
  return entries.sort((a, b) => {
    if (a.kind === b.kind) return a.name.localeCompare(b.name);
    return a.kind === 'directory' ? -1 : 1;
  });
}

export async function readFileContent(fileHandle) {
  const file = await fileHandle.getFile();
  return await file.text();
}

export async function writeFileContent(fileHandle, content) {
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

export async function createNewFileInDirectory(dirHandle, filename) {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write('');
  await writable.close();
  return fileHandle;
}

/**
 * Saves a file to any relative path within rootHandle, creating missing subdirectories automatically.
 */
export async function saveFileToPath(rootHandle, relativePath, content) {
  if (!rootHandle) {
    throw new Error('Kein lokaler Projektordner geöffnet.');
  }
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!normalized) {
    throw new Error('Ungültiger Dateipfad.');
  }
  const segments = normalized.split('/').filter(Boolean);
  const filename = segments.pop();
  if (!filename) {
    throw new Error('Ungültiger Dateiname.');
  }

  let currentDir = rootHandle;
  for (const seg of segments) {
    currentDir = await currentDir.getDirectoryHandle(seg, { create: true });
  }

  const fileHandle = await currentDir.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();

  return { fileHandle, filename, path: normalized };
}

/**
 * Reads file text from a relative path within rootHandle.
 */
export async function readFileFromPath(rootHandle, relativePath) {
  if (!rootHandle) return null;
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  const segments = normalized.split('/').filter(Boolean);
  const filename = segments.pop();

  let currentDir = rootHandle;
  for (const seg of segments) {
    currentDir = await currentDir.getDirectoryHandle(seg, { create: false });
  }

  const fileHandle = await currentDir.getFileHandle(filename, { create: false });
  const file = await fileHandle.getFile();
  return await file.text();
}

/**
 * Flattens recursive directory entries into a compact list of relative file paths.
 */
export function flattenFileTree(entries = [], maxEntries = 60) {
  const result = [];
  function recurse(nodes) {
    for (const node of nodes) {
      if (result.length >= maxEntries) return;
      if (node.kind === 'file') {
        result.push(node.path);
      } else if (node.children) {
        recurse(node.children);
      }
    }
  }
  recurse(entries);
  return result;
}

export function getFileLanguage(filename = '') {
  const ext = filename.split('.').pop().toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
    case 'mjs':
      return 'javascript';
    case 'html':
    case 'htm':
    case 'svg':
      return 'html';
    case 'css':
    case 'scss':
    case 'less':
      return 'css';
    case 'json':
      return 'json';
    case 'py':
      return 'python';
    default:
      return 'javascript';
  }
}
