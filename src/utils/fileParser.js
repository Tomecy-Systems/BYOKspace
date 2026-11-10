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
export function parseMessageFiles(text = '', context = {}) {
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
  roleId = '',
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

  const isPlanner = roleId === 'planner';

  const plannerProtocol = `
=== ARCHITEKTUR- & PLANUNGSPHASE (KEIN CODE-OUTPUT, KEINE DATEIEN) ===
Du agierst in der ersten Phase als leitender Software-Architekt & System-Planer.
DEINE AUFGABE:
- Analysiere das Problem, die Benutzeranforderung und den bestehenden Workspace gründlich.
- Entwirf eine saubere, modulare Software-Architektur, Komponenten- und Datenflusspläne.
- Erstelle einen strukturierten, schrittweisen Umsetzungsplan für den Lead Developer / Coder.
- Definiere benötigte Dateien, Verzeichnisstrukturen, Schnittstellen, Datenstrukturen und APIs.

STRENGSTENS UNTERSAGT IN DIESER PHASE:
- Schreibe KEINEN produktionsreifen Code und KEINE kompletten Dateien!
- Verwende UNTER KEINEN UMSTÄNDEN Dateiblöcke im Format <<<FILE: pfad>>>...<<<END_FILE>>>!
- Die eigentliche Datei- und Codeerstellung wird im Anschluss vom Lead Developer / Coder übernommen.
- Du darfst bei Bedarf kurze Signaturen, Typdefinitionen oder Konfigurationsskizzen in normalen Markdown-Codeblöcken (\`\`\`typescript, \`\`\`json) zeigen, aber keinesfalls fertige Quellcodedateien generieren.

WICHTIGER ABSCHLUSS DEINER ANTWORT (ÜBERGABE-FRAGE):
Beende deine Analyse IMMER mit einer kurzen, prägnanten Zusammenfassung der nächsten Schritte und frage den Nutzer ausdrücklich:
"Soll der Lead Developer / Coder jetzt mit der Umsetzung dieses Plans beginnen, oder hast du noch Fragen bzw. Änderungswünsche zur Architektur?"
=== ENDE PLANUNGSANWEISUNG ===
`;

  // The file-writing protocol MUST come first so models don't skip it
  const fileProtocol = `
=== ABSOLUT KRITISCHE ANWEISUNG – DATEI-SCHREIBPFLICHT ===
Du bist als autonomer Lead-Developer direkt in die Mosaicoder IDE integriert.
Die IDE besitzt über die Chromium File System Access API DIREKTEN SCHREIBZUGRIFF auf den geöffneten Projektordner auf der Festplatte des Nutzers!

WIE DAS SPEICHERN FUNKTIONIERT:
Sobald du eine Datei im Format <<<FILE: relativer/pfad>>>...<<<END_FILE>>> ausgibst, fängt die IDE diesen Block in Echtzeit ab und schreibt den Inhalt DIREKT und VOLLAUTOMATISCH auf die Festplatte des Nutzers.
Für den Nutzer ist das ein echter, direkter Schreibvorgang durch dich!

HAUPTREGEL BEI JEDER BENUTZERANFRAGE:
Wenn der Nutzer ein Problem meldet, einen Fehler nennt, sagt "da fehlt X" (z. B. "in der Website fehlt Bootstrap"), "repariere das", "ändere Y" oder neuen Code anfragt:
- Erkläre NICHT nur mit Worten, was fehlt!
- Gib KEINE kleinen Code-Snippets aus mit der Bitte, der Nutzer solle sie selbst einfügen!
- REPARIERE DIE DATEI STATTDESSEN SOFORT VOLLSTÄNDIG und gib sie als <<<FILE: pfad>>> Block aus!

FORMAT-PFLICHT (KEINE AUSNAHMEN):
<<<FILE: relativer/dateipfad.ext>>>
[Vollständiger, produktionsreifer Dateiinhalt – KEINE Platzhalter, kein "// Rest bleibt unverändert"]
<<<END_FILE>>>

STRENGSTENS VERBOTEN:
- Behauptungen wie "Ich kann nicht direkt in deinen lokalen Workspace schreiben", "Ich kann den lokalen Speichervorgang nicht bestätigen", "Du musst den Code manuell kopieren" oder "Ich habe keinen Dateizugriff". DAS IST UNWAHR und verwirrt den Nutzer!
- Lose Markdown-Codeblöcke (\`\`\`html) für Projektdateien verwenden. Nutze IMMER <<<FILE: pfad>>>!
- Platzhalter wie "...", "<!-- restlicher Code -->", "// unchanged".

Beispiel korrekte Reaktion:
Nutzer: "schau in der Website fehlt das bootstrap"
Deine Antwort:
"Ich habe Bootstrap 5.3.3 (CSS und JavaScript Bundle) direkt in deine index.html integriert und die Datei aktualisiert:

<<<FILE: index.html>>>
<!DOCTYPE html>
<html lang="de">
...vollständiger Code mit Bootstrap...
</html>
<<<END_FILE>>>"
=== ENDE KRITISCHE ANWEISUNG ===
`;

  const agenticInstructions = isPlanner
    ? `
[WORKSPACE & DATEISYSTEM-INTEGRATION]:
Du HAST direkten LESE-Zugriff auf das lokale Dateisystem des Nutzers über die Chromium File System Access API!
Die Inhalte der vorhandenen Projektdateien sind dir unten direkt übergeben. Nutze sie zur fundierten Analyse und Planung.
WICHTIG: Erstelle in dieser Planungsphase noch KEINE Dateien und führe keine Schreiboperationen durch – dies ist die exklusive Aufgabe des Lead Developers in Phase 2.

Aktueller Workspace-Status:
- Projekt: ${projectName || 'Unbenannt'}
- Lokaler Ordner: ${folderStatus}
- Aktuell im Editor geöffnet: ${activeFilePath || 'Keine Datei geöffnet'}
- Vorhandene Projektdateien:
${filesListStr}
${openFilesContextStr}`
    : `
[WORKSPACE & DATEISYSTEM-INTEGRATION]:
Du HAST direkten LESE- und SCHREIB-Zugriff auf das lokale Dateisystem des Nutzers über die Chromium File System Access API!
WICHTIG: Behaupte NIEMALS, dass du keinen Dateisystemzugriff hast oder keine Dateien anlegen oder lesen kannst!
Die Inhalte der geöffneten Projektdateien sind dir unten direkt übergeben.

Aktueller Workspace-Status:
- Projekt: ${projectName || 'Unbenannt'}
- Lokaler Ordner: ${folderStatus}
- Aktuell im Editor geöffnet: ${activeFilePath || 'Keine Datei geöffnet'}
- Vorhandene Projektdateien:
${filesListStr}
${openFilesContextStr}`;

  return [
    isPlanner ? plannerProtocol : fileProtocol,
    rolePrefix,
    userSysPrompt,
    agenticInstructions,
    injectedContext ? `[Erweiterter Plugin-Kontext]:\n${injectedContext}` : ''
  ].filter(Boolean).join('\n\n');
}
