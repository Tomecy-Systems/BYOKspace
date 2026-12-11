/**
 * File System Access API Utilities
 */
import { t as i18nT } from '../i18n/index.js';

export async function openDirectoryPicker() {
  if (!window.showDirectoryPicker) {
    throw new Error('File System Access API is not supported in this browser. Please use Chrome, Edge or Brave.');
  }
  const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
  return handle;
}

/**
 * Verifies or requests permission for a file or directory handle.
 */
export async function verifyHandlePermission(handle, readWrite = true) {
  if (!handle) return false;
  const options = { mode: readWrite ? 'readwrite' : 'read' };
  try {
    if ((await handle.queryPermission(options)) === 'granted') {
      return true;
    }
    if ((await handle.requestPermission(options)) === 'granted') {
      return true;
    }
  } catch (err) {
    console.warn('Permission request error:', err);
  }
  return false;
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

function sanitizeAndValidateSegments(normalizedPath) {
  const segments = normalizedPath.split('/').filter(Boolean);
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || seg.includes('\0')) {
      throw new Error(i18nT('services.fileSystem.invalidFilePath') || 'Invalid path: directory traversal not allowed.');
    }
  }
  return segments;
}

/**
 * Saves a file to any relative path within rootHandle, creating missing subdirectories automatically.
 */
export async function saveFileToPath(rootHandle, relativePath, content) {
  if (!rootHandle) {
    throw new Error(i18nT('services.fileSystem.noFolderOpen'));
  }
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!normalized) {
    throw new Error(i18nT('services.fileSystem.invalidFilePath'));
  }
  const segments = sanitizeAndValidateSegments(normalized);
  const filename = segments.pop();
  if (!filename) {
    throw new Error(i18nT('services.fileSystem.invalidFileName'));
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
  let segments;
  try {
    segments = sanitizeAndValidateSegments(normalized);
  } catch {
    return null;
  }
  const filename = segments.pop();
  if (!filename) return null;

  try {
    let currentDir = rootHandle;
    for (const seg of segments) {
      currentDir = await currentDir.getDirectoryHandle(seg, { create: false });
    }

    const fileHandle = await currentDir.getFileHandle(filename, { create: false });
    const file = await fileHandle.getFile();
    return await file.text();
  } catch {
    return null;
  }
}

/**
 * Removes a file at relativePath within rootHandle.
 */
export async function removeFileFromPath(rootHandle, relativePath) {
  if (!rootHandle) {
    throw new Error(i18nT('services.fileSystem.noFolderOpen'));
  }
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  const segments = sanitizeAndValidateSegments(normalized);
  const filename = segments.pop();
  if (!filename) {
    throw new Error(i18nT('services.fileSystem.invalidDeleteFileName'));
  }

  let currentDir = rootHandle;
  for (const seg of segments) {
    currentDir = await currentDir.getDirectoryHandle(seg, { create: false });
  }

  await currentDir.removeEntry(filename);
  return { path: normalized, filename };
}

const BINARY_EXTENSIONS = new Set([
  'png','jpg','jpeg','gif','webp','ico','svg','bmp','tiff','avif',
  'woff','woff2','ttf','otf','eot',
  'mp4','webm','ogg','mp3','wav','flac',
  'zip','tar','gz','bz2','rar','7z',
  'exe','dll','so','dylib','bin','dat',
  'pdf','doc','docx','xls','xlsx','ppt','pptx',
  'map','lock'
]);

/**
 * Reads all text files from the project directory and returns content + limit metadata.
 * Skips binary files, files > maxSizeBytes, and respects the maxFiles / maxTotalBytes caps.
 */
export async function readAllProjectFilesWithMeta(rootHandle, fileTree, {
  maxFiles = 25,
  maxSizeBytes = 12000,  // 12KB per file
  maxTotalBytes = 35000  // 35KB total (~8,500 tokens, perfectly safe for all LLM gateways)
} = {}) {
  if (!rootHandle || !fileTree || fileTree.length === 0) {
    return { content: '', loadedFiles: 0, skippedFiles: 0, totalBytes: 0, limitReasons: [] };
  }

  const allPaths = flattenFileTree(fileTree, Infinity);
  const paths = allPaths.slice(0, maxFiles);
  const blocks = [];
  let totalBytes = 0;
  let loadedFiles = 0;
  let skippedFiles = Math.max(0, allPaths.length - paths.length);
  const limitReasons = new Set();

  if (allPaths.length > maxFiles) {
    limitReasons.add(`maxFiles (${allPaths.length} > ${maxFiles})`);
  }

  for (const relPath of paths) {
    if (totalBytes >= maxTotalBytes) {
      limitReasons.add(`maxTotalBytes (${Math.round(maxTotalBytes / 1000)} KB)`);
      skippedFiles++;
      continue;
    }

    const ext = relPath.split('.').pop().toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;

    try {
      const content = await readFileFromPath(rootHandle, relPath);
      if (!content || typeof content !== 'string') continue;

      const byteLen = new Blob([content]).size;
      if (byteLen > maxSizeBytes) {
        limitReasons.add(`maxSizeBytes (${relPath}: ${Math.round(byteLen / 1024)} KB > ${Math.round(maxSizeBytes / 1024)} KB)`);
        skippedFiles++;
        continue;
      }
      if (totalBytes + byteLen > maxTotalBytes) {
        limitReasons.add(`maxTotalBytes (${Math.round(maxTotalBytes / 1000)} KB)`);
        skippedFiles++;
        continue;
      }

      totalBytes += byteLen;
      loadedFiles++;
      blocks.push(`--- DATEI: ${relPath} ---\n${content}\n--- ENDE DATEI: ${relPath} ---`);
    } catch {
      // File may have been deleted or is inaccessible — skip silently
    }
  }

  return {
    content: blocks.join('\n\n'),
    loadedFiles,
    skippedFiles,
    totalBytes,
    limitReasons: Array.from(limitReasons)
  };
}

/**
 * Reads all text files from the project directory and returns a formatted context string.
 * Skips binary files, files > maxSizeBytes, and respects the maxFiles cap.
 */
export async function readAllProjectFiles(rootHandle, fileTree, options = {}) {
  const { content } = await readAllProjectFilesWithMeta(rootHandle, fileTree, options);
  return content;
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
