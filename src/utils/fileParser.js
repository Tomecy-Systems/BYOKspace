import { getFileLanguage, flattenFileTree } from './fileSystem';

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
export function parseMessageFiles(text = '') {
  if (!text || typeof text !== 'string') {
    return { segments: [], files: [] };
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

      // Check if text immediately before the code block mentions the file path (e.g. "**src/App.jsx**:" or "`index.html`:")
      if (!filePath && fMatch.index > 0) {
        const precedingSlice = text.slice(Math.max(0, fMatch.index - 120), fMatch.index);
        const leadingPathMatch = precedingSlice.match(/(?:`|\*\*|Datei:\s*|File:\s*|in\s+)([a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]{1,6})(?:`|\*\*|:|\s*\n)/i);
        if (leadingPathMatch) {
          filePath = leadingPathMatch[1].trim();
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
      return { segments: tempSegments, files: tempFiles };
    }
  }

  return { segments, files };
}

/**
 * Builds the complete agentic system prompt injecting workspace status,
 * existing project files, and explicit instructions to output files for automatic disk writing.
 */
export function buildAgenticSystemPrompt({
  rolePrefix = '',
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
    : '(Noch keine Dateien im Workspace vorhanden oder Projektordner ist leer)';

  const folderStatus = rootHandle
    ? `Geöffnet (${projectName}), Berechtigung: ${permissions === 'rw' ? 'Lesen & Schreiben (Vollzugriff)' : 'Schreibgeschützt (Read-Only)'}`
    : 'Kein lokaler Ordner verbunden';

  // Full project file contents read from disk (injected by Chat.jsx via readAllProjectFiles)
  let openFilesContextStr = '';
  if (projectFilesContext) {
    openFilesContextStr = `\n[VOLLSTÄNDIGER PROJEKTINHALT – DIREKTER LESEZUGRIFF AUF ALLE DATEIEN]:\n${projectFilesContext}\n`;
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
        return `--- DATEI: ${f.path} ---\n${contentSnippet}\n--- ENDE DATEI: ${f.path} ---`;
      });
      openFilesContextStr = `\n[INHALT DER AKTUELLEN PROJEKTDATEIEN (DIREKTER LESEZUGRIFF)]:\n${formattedBlocks.join('\n\n')}\n`;
    }
  }

  const agenticInstructions = `
[WORKSPACE & DATEISYSTEM-INTEGRATION]:
Du bist als autonomer KI-Entwicklungsagent direkt in die Mosaicoder IDE integriert.
Du HAST direkten LESE- und SCHREIB-Zugriff auf das lokale Dateisystem des Nutzers über die Chromium File System Access API!
WICHTIG: Behaupte NIEMALS, dass du keinen Dateisystemzugriff hast oder keine Dateien anlegen oder lesen kannst!
Die Inhalte der geöffneten Projektdateien sind dir oben direkt übergeben.

Aktueller Workspace-Status:
- Projekt: ${projectName || 'Unbenannt'}
- Lokaler Ordner: ${folderStatus}
- Aktuell im Editor geöffnet: ${activeFilePath || 'Keine Datei geöffnet'}
- Vorhandene Projektdateien:
${filesListStr}
${openFilesContextStr}
[PROTOKOLL ZUR DIREKTEN DATEIERSTELLUNG & DATEIBEARBEITUNG]:
Wenn der Nutzer dich bittet, eine App zu programmieren, neue Features zu implementieren, Dateien zu erstellen oder existierende Dateien zu bearbeiten:
1. Erstelle oder bearbeite jede Datei IMMER in einem separaten Block im exakten folgenden Format:
<<<FILE: relativer/dateipfad.ext>>>
[Vollständiger, produktionsreifer Dateiinhalt]
<<<END_FILE>>>

Beispiel:
<<<FILE: src/App.jsx>>>
import React from 'react';

export default function App() {
  return <div>Meine App</div>;
}
<<<END_FILE>>>

2. WICHTIGE REGELN FÜR DIREKTEN DISK-SCHREIBZUGRIFF:
- Gib IMMER den relativen Pfad an (z. B. "package.json", "index.html", "src/App.jsx", "src/components/Todo.jsx").
- Gib IMMER den VOLLSTÄNDIGEN Dateiinhalt an. Verwende NIEMALS Platzhalter wie "// Rest bleibt unverändert" oder "// ...".
- Schließe den Block IMMER mit <<<END_FILE>>> ab! Die IDE schreibt diesen Code DIREKT auf die Festplatte in den geöffneten Workspace-Ordner des Nutzers!
- Gib keinen losen Code aus, sondern verpacke jeden Programmiercode in <<<FILE: dateipfad>>> ... <<<END_FILE>>> Blöcke, damit er direkt in die Datei auf der Festplatte geschrieben wird.
- Erkläre kurz und prägnant vor oder nach den Datei-Blöcken, was du erstellt hast und wie der Nutzer das Projekt testet/startet.
`;

  return [
    rolePrefix,
    userSysPrompt,
    agenticInstructions,
    injectedContext ? `[Erweiterter Plugin-Kontext]:\n${injectedContext}` : ''
  ].filter(Boolean).join('\n\n');
}
