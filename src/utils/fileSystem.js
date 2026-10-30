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
