/**
 * AI Tool Calling Definitions and Execution Helpers for Byokspace IDE
 * Supports OpenAI-compatible function calling and Anthropic tool use.
 */

import { getFileLanguage, flattenFileTree } from './fileSystem.js';
import { t as i18nT } from '../i18n/index.js';

/**
 * Standard Workspace Tools provided to AI models for pair-programming and code generation.
 */
export const WORKSPACE_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Creates a new file or updates/overwrites an existing file in the project folder with its full content. Always write the entire code without omissions or placeholders.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Relative file path in the project (e.g. "src/App.jsx", "index.html", "package.json"). Do not use absolute paths.'
          },
          content: {
            type: 'string',
            description: 'The complete source code or file content. No placeholders like "// rest of code", provide the full implementation.'
          }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Reads the current content of an existing file from the user\'s project folder.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Relative path of the file to read (e.g. "src/utils/api.js").'
          }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_files',
      description: 'Lists all existing file paths in the project folder.',
      parameters: {
        type: 'object',
        properties: {}
      }
    }
  }
];

/**
 * Converts OpenAI-compatible tools schema to Anthropic tool schema.
 */
export function openaiToolsToAnthropicTools(tools = []) {
  if (!Array.isArray(tools)) return [];
  return tools.map(t => {
    if (t.type === 'function' && t.function) {
      return {
        name: t.function.name,
        description: t.function.description || '',
        input_schema: t.function.parameters || { type: 'object', properties: {} }
      };
    }
    return t;
  });
}

/**
 * Extracts structured file objects from an array or map of tool calls.
 * Used for instant rendering in UI file cards and batch saving.
 */
export function extractFilesFromToolCalls(toolCalls = []) {
  const callsArray = Array.isArray(toolCalls)
    ? toolCalls
    : (toolCalls && typeof toolCalls === 'object' ? Object.values(toolCalls) : []);

  const files = [];

  for (const tc of callsArray) {
    if (!tc) continue;
    const fnName = tc.function?.name || tc.name;
    if (fnName !== 'write_file') continue;

    let args = tc.function?.arguments || tc.input || tc.arguments;
    if (typeof args === 'string') {
      try {
        args = JSON.parse(args);
      } catch {
        // Incomplete/streaming JSON: attempt to extract path & content via regex
        const pathMatch = args.match(/"path"\s*:\s*"([^"]+)"/);
        const contentMatch = args.match(/"content"\s*:\s*"((?:\\.|[^"\\])*)"/);
        if (pathMatch) {
          const rawPath = pathMatch[1].trim();
          let extractedContent = '';
          if (contentMatch) {
            try {
              extractedContent = JSON.parse(`"${contentMatch[1]}"`);
            } catch {
              extractedContent = contentMatch[1];
            }
          }
          args = { path: rawPath, content: extractedContent, _isPartial: true };
        } else {
          continue;
        }
      }
    }

    if (args && args.path) {
      const cleanPath = String(args.path).trim().replace(/^[\\/]+/, '').replace(/^['"]|['"]$/g, '');
      const content = typeof args.content === 'string' ? args.content : '';
      const filename = cleanPath.split('/').pop().split('\\').pop() || 'untitled';
      const language = getFileLanguage(filename);

      files.push({
        type: 'file',
        path: cleanPath,
        filename,
        content,
        language,
        isClosed: !args._isPartial,
        isToolCall: true,
        toolCallId: tc.id || `tc_${cleanPath}`
      });
    }
  }

  return files;
}

/**
 * Executes a single tool call against the local workspace.
 */
export async function executeWorkspaceToolCall({
  toolCall,
  rootHandle,
  effectiveHandle,
  fileTree,
  permissions = 'rw',
  saveFileToProject,
  readFileFromPath,
  captureFileSnapshotBeforeWrite
}) {
  const handleToUse = effectiveHandle || rootHandle;
  const fnName = toolCall.function?.name || toolCall.name;
  let args = toolCall.function?.arguments || toolCall.input || toolCall.arguments;

  if (typeof args === 'string') {
    try {
      args = JSON.parse(args);
    } catch (parseErr) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: `Fehler beim Parsen der Tool-Argumente: ${parseErr.message}`
      };
    }
  }

  // Tool 1: write_file
  if (fnName === 'write_file') {
    const rawPath = args?.path;
    const content = args?.content ?? '';

    if (!rawPath) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: 'Fehler: Dateipfad ("path") fehlt im Aufruf von write_file.'
      };
    }

    const cleanPath = String(rawPath).trim().replace(/^[\\/]+/, '').replace(/^['"]|['"]$/g, '');

    if (!handleToUse) {
      return {
        toolCallId: toolCall.id,
        isError: false,
        written: false,
        path: cleanPath,
        content,
        contentSnippet: content.slice(0, 300),
        contentLength: content.length,
        contentLines: content.split('\n').length,
        message: i18nT('services.aiTools.writeNoFolder', { path: cleanPath, length: content.length })
      };
    }

    if (permissions !== 'rw') {
      return {
        toolCallId: toolCall.id,
        isError: true,
        path: cleanPath,
        content: i18nT('services.aiTools.writeReadOnly', { path: cleanPath })
      };
    }

    try {
      if (typeof captureFileSnapshotBeforeWrite === 'function') {
        await captureFileSnapshotBeforeWrite(cleanPath, toolCall.id, handleToUse);
      }

      if (typeof saveFileToProject === 'function') {
        await saveFileToProject(cleanPath, content, true, handleToUse);
      }

      return {
        toolCallId: toolCall.id,
        isError: false,
        written: true,
        path: cleanPath,
        contentLength: content.length,
        contentLines: content.split('\n').length,
        contentSnippet: content.slice(0, 300),
        message: i18nT('services.aiTools.writeSuccess', { path: cleanPath, length: content.length })
      };
    } catch (saveErr) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        path: cleanPath,
        content: i18nT('services.aiTools.writeError', { path: cleanPath, error: saveErr.message })
      };
    }
  }

  // Tool 2: read_file
  if (fnName === 'read_file') {
    const rawPath = args?.path;
    if (!rawPath) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: i18nT('services.aiTools.readMissingPath')
      };
    }

    const cleanPath = String(rawPath).trim().replace(/^[\\/]+/, '');
    if (!handleToUse) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: i18nT('services.aiTools.readNoFolder', { path: cleanPath })
      };
    }

    try {
      if (typeof readFileFromPath === 'function') {
        const fileData = await readFileFromPath(handleToUse, cleanPath);
        return {
          toolCallId: toolCall.id,
          isError: false,
          path: cleanPath,
          content: fileData.content || ''
        };
      }
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: i18nT('services.aiTools.readUnavailable')
      };
    } catch (readErr) {
      return {
        toolCallId: toolCall.id,
        isError: true,
        content: i18nT('services.aiTools.readError', { path: cleanPath, error: readErr.message })
      };
    }
  }

  // Tool 3: list_files
  if (fnName === 'list_files') {
    const list = flattenFileTree(fileTree || [], 200);
    return {
      toolCallId: toolCall.id,
      isError: false,
      files: list,
      content: list.length > 0
        ? `Vorhandene Dateien im Workspace:\n${list.map(f => `- ${f}`).join('\n')}`
        : 'Der Workspace ist aktuell leer.'
    };
  }

  return {
    toolCallId: toolCall.id,
    isError: true,
    content: `Unbekanntes Werkzeug: "${fnName}".`
  };
}
