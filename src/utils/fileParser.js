import { getFileLanguage, flattenFileTree } from './fileSystem';
import { extractFilesFromToolCalls } from './aiTools';
import { t as i18nT } from '../i18n/index.js';

/**
 * Parses an AI response text to extract structured file blocks and conversational text segments.
 *
 * Supported file block syntax:
 * 1. Primary:
 *    <<<FILE: relative/path/to/file.ext>>>
 *    ...content...
 *    <<<END_FILE>>>
 *
 * 2. XML tag:
 *    <file path="relative/path/to/file.ext">
 *    ...content...
 *    </file>
 *
 * 3. Fenced code block with filename:
 *    ```lang:relative/path/to/file.ext or ```lang filename="path"
 *    ...content...
 *    ```
 */
export function parseMessageFiles(text = '', context = {}) {
  const toolFiles = extractFilesFromToolCalls(context?.toolCalls);

  if (!text || typeof text !== 'string') {
    return { segments: [...toolFiles], files: [...toolFiles] };
  }

  const segments = [];
  const files = [];

  // Match <<<FILE: path>>> ... <<<END_FILE>>> or <file path="..."> ... </file>
  const PRIMARY_REGEX = /(?:<<<FILE:\s*([^\n\r>]+)>>>([\s\S]*?)(?:<<<END_FILE>>>|$))|(?:<file\s+path=["']([^"']+)["']>([\s\S]*?)(?:<\/file>|$))/g;

  let lastIndex = 0;
  let match;

  while ((match = PRIMARY_REGEX.exec(text)) !== null) {
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      const textBefore = text.slice(lastIndex, matchIndex);
      if (textBefore.trim()) {
        segments.push({ type: 'text', content: textBefore });
      }
    }

    const rawPath = match[1] || match[3] || '';
    const rawContent = match[2] || match[4] || '';
    const fullMatch = match[0];
    const isClosed = fullMatch.includes('<<<END_FILE>>>') || fullMatch.includes('</file>');

    const cleanPath = rawPath.trim().replace(/^[\\/]+/, '').replace(/^['"]|['"]$/g, '');
    const cleanContent = rawContent.replace(/^\r?\n/, '').replace(/\r?\n$/, '');
    const filename = cleanPath.split('/').pop().split('\\').pop() || 'untitled';
    const language = getFileLanguage(filename);

    const fileObj = {
      type: 'file',
      path: cleanPath,
      filename,
      content: cleanContent,
      language,
      isClosed
    };

    segments.push(fileObj);
    files.push(fileObj);

    lastIndex = PRIMARY_REGEX.lastIndex;
    if (fullMatch.length === 0) break;
  }

  if (lastIndex < text.length) {
    const textAfter = text.slice(lastIndex);
    if (textAfter.trim()) {
      segments.push({ type: 'text', content: textAfter });
    }
  }

  // Fallback: If no primary blocks found, check for ANY markdown code blocks that specify or indicate a file path
  if (files.length === 0) {
    // Matches ```lang:path or ```lang filename="path" or unclosed streaming block ```...
    const FENCED_REGEX = /```([a-zA-Z0-9_.-]+)?(?:\s+(?:filename|path|file)=["']([^"']+)["']|:([^\n\r`]+))?\r?\n([\s\S]*?)(?:```|$)/g;
    let fLastIndex = 0;
    let fMatch;
    let foundFencedFiles = false;

    const tempSegments = [];
    const tempFiles = [];

    while ((fMatch = FENCED_REGEX.exec(text)) !== null) {
      const rawLang = (fMatch[1] || '').trim();
      let filePath = (fMatch[2] || fMatch[3] || '').trim();
      let codeContent = fMatch[4] || '';
      const isBlockClosed = fMatch[0].endsWith('```');

      // Check if line 1 of code block has // path: ... or // filepath: ... or # filepath: ... or /* path: ... */
      if (!filePath && codeContent) {
        const firstLineMatch = codeContent.match(/^(?:\/\/|#|\/\*)\s*(?:path|filepath|file|datei|filename):\s*([^\r\n*]+?)(?:\*\/)?\r?\n/i);
        if (firstLineMatch) {
          filePath = firstLineMatch[1].trim();
          codeContent = codeContent.slice(firstLineMatch[0].length);
        }
      }

      // Check if rawLang itself looks like a file name (e.g. ```src/App.jsx or ```App.vue or ```index.html)
      if (!filePath && rawLang && (rawLang.includes('.') || rawLang.includes('/'))) {
        filePath = rawLang;
      }

      // Check if text immediately before the code block explicitly labels the file path (e.g. "Datei: src/App.jsx", "**src/App.jsx**:", "`index.html`:")
      if (!filePath && fMatch.index > 0) {
        const precedingSlice = text.slice(Math.max(0, fMatch.index - 80), fMatch.index).trimEnd();
        const leadingPathMatch = precedingSlice.match(/(?:(?:Datei|File|Filename|Pfad):\s*[`*]?|(?:^|\n)\s*(?:###?\s+|[`*]{1,2}))([a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]{1,6})[`*]{0,2}\s*:?\s*$/i);
        if (leadingPathMatch) {
          filePath = leadingPathMatch[1].trim();
        }
      }

      // Check if context (activeFilePath / fileTree) can unambiguously identify the target file
      if (!filePath && context) {
        const activePath = context.activeFilePath || '';
        const langLow = (rawLang || '').toLowerCase();

        // 1. If active file matches the code block language or doctype
        if (activePath) {
          const actExt = activePath.split('.').pop()?.toLowerCase();
          const isHtmlMatch = (langLow === 'html' || langLow === 'htm') && (actExt === 'html' || actExt === 'htm');
          const isJsMatch = (langLow === 'js' || langLow === 'jsx' || langLow === 'ts' || langLow === 'tsx') && (actExt === 'js' || actExt === 'jsx' || actExt === 'ts' || actExt === 'tsx');
          const isCssMatch = (langLow === 'css' || langLow === 'scss') && (actExt === 'css' || actExt === 'scss');
          const isDocType = codeContent.includes('<!DOCTYPE html>') || codeContent.includes('<html');

          if (isHtmlMatch || isJsMatch || isCssMatch || (isDocType && (actExt === 'html' || actExt === 'htm'))) {
            filePath = activePath;
          }
        }

        // 2. If still no path, search fileTree for a unique matching file
        if (!filePath && Array.isArray(context.fileTree)) {
          const flat = flattenFileTree(context.fileTree, 40);
          if (langLow === 'html' || codeContent.includes('<!DOCTYPE html>') || codeContent.includes('<html')) {
            const htmlFiles = flat.filter(f => f.endsWith('.html') || f.endsWith('.htm'));
            if (htmlFiles.length === 1) {
              filePath = htmlFiles[0];
            }
          } else if (langLow === 'css') {
            const cssFiles = flat.filter(f => f.endsWith('.css'));
            if (cssFiles.length === 1) {
              filePath = cssFiles[0];
            }
          }
        }
      }

      if (filePath) {
        foundFencedFiles = true;
        if (fMatch.index > fLastIndex) {
          const tBefore = text.slice(fLastIndex, fMatch.index);
          if (tBefore.trim()) tempSegments.push({ type: 'text', content: tBefore });
        }
        const cleanPath = filePath.replace(/^[\\/]+/, '').replace(/^['"`]|['"`]$/g, '').trim();
        const filename = cleanPath.split('/').pop().split('\\').pop() || 'untitled';
        const language = getFileLanguage(filename) || rawLang || 'javascript';
        const fileObj = {
          type: 'file',
          path: cleanPath,
          filename,
          content: codeContent.replace(/^\r?\n/, '').replace(/\r?\n$/, ''),
          language,
          isClosed: isBlockClosed
        };
        tempSegments.push(fileObj);
        tempFiles.push(fileObj);
        fLastIndex = FENCED_REGEX.lastIndex;
      }
    }

    if (foundFencedFiles && tempFiles.length > 0) {
      if (fLastIndex < text.length) {
        const tAfter = text.slice(fLastIndex);
        if (tAfter.trim()) tempSegments.push({ type: 'text', content: tAfter });
      }
      if (toolFiles.length > 0) {
        for (const tf of toolFiles) {
          if (!tempFiles.some(f => f.path === tf.path)) {
            tempFiles.push(tf);
            tempSegments.push(tf);
          }
        }
      }
      return { segments: tempSegments, files: tempFiles };
    }
  }

  if (toolFiles.length > 0) {
    for (const tf of toolFiles) {
      if (!files.some(f => f.path === tf.path)) {
        files.push(tf);
        segments.push(tf);
      }
    }
  }

  return { segments, files };
}

/**
 * Builds the complete agentic system prompt injecting workspace status,
 * existing project files, and explicit instructions to output files for automatic disk writing.
 */
export function buildAgenticSystemPrompt({
  roleId = '',
  rolePrefix = '',
  taskType = 'implementation',
  userSysPrompt = '',
  projectName = '',
  rootHandle = null,
  permissions = 'rw',
  fileTree = [],
  activeFilePath = null,
  activeFile = null,
  openFiles = [],
  injectedContext = '',
  projectFilesContext = ''
}) {
  const existingFiles = flattenFileTree(fileTree, 60);
  const filesListStr = existingFiles.length > 0
    ? existingFiles.map(f => `- ${f}`).join('\n')
    : i18nT('services.fileParser.noFilesYet');

  const permLabel = permissions === 'rw'
    ? i18nT('services.fileParser.permRw')
    : i18nT('services.fileParser.permRo');

  const folderStatus = rootHandle
    ? i18nT('services.fileParser.folderOpenStatus', { projectName, permission: permLabel })
    : i18nT('services.fileParser.noLocalFolder');

  // Full project file contents read from disk (injected by Chat.jsx via readAllProjectFiles)
  let openFilesContextStr = '';
  if (projectFilesContext) {
    openFilesContextStr = i18nT('services.fileParser.fullProjectContextHeader', { content: projectFilesContext });
  } else {
    // Fallback: inject currently open editor tabs only
    const filesToInclude = [];
    if (activeFile && activeFile.path) {
      filesToInclude.push(activeFile);
    }
    if (Array.isArray(openFiles)) {
      for (const f of openFiles) {
        if (f && f.path && !filesToInclude.some(x => x.path === f.path)) {
          filesToInclude.push(f);
        }
      }
    }

    if (filesToInclude.length > 0) {
      const formattedBlocks = filesToInclude.map(f => {
        const contentSnippet = typeof f.content === 'string' ? f.content : '';
        return `${i18nT('services.fileParser.fileBlockHeader', { path: f.path })}\n${contentSnippet}\n${i18nT('services.fileParser.fileBlockFooter', { path: f.path })}`;
      });
      openFilesContextStr = i18nT('services.fileParser.openFilesContextHeader', { content: formattedBlocks.join('\n\n') });
    }
  }

  const isConversation = taskType === 'conversation';
  const isPlanner = roleId === 'planner';

  const plannerProtocol = i18nT('services.fileParser.plannerProtocol');
  const fileProtocol = i18nT('services.fileParser.fileProtocol');
  const conversationProtocol = i18nT('services.fileParser.conversationProtocol');

  const statusVars = {
    projectName: projectName || i18nT('services.fileParser.unnamedProject'),
    folderStatus,
    activeFile: activeFilePath || i18nT('services.fileParser.noFileOpen'),
    filesList: filesListStr,
    openFilesContext: openFilesContextStr
  };

  const agenticInstructions = isConversation
    ? i18nT('services.fileParser.workspaceConversation', statusVars)
    : isPlanner
      ? i18nT('services.fileParser.workspaceReadOnly', statusVars)
      : i18nT('services.fileParser.workspaceReadWrite', statusVars);

  return [
    isConversation ? conversationProtocol : (isPlanner ? plannerProtocol : fileProtocol),
    isConversation ? '' : rolePrefix,
    userSysPrompt,
    agenticInstructions,
    injectedContext ? i18nT('services.fileParser.pluginContextHeader', { context: injectedContext }) : ''
  ].filter(Boolean).join('\n\n');
}
