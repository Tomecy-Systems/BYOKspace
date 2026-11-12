import React, { useMemo, useCallback } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { python } from '@codemirror/lang-python';
import { useApp } from '../context/AppContext';
import { X, Code, FileCode } from 'lucide-react';

export default function Editor() {
  const {
    openFiles,
    activeFile,
    activeFilePath,
    setActiveFilePath,
    closeFile,
    updateFileContent,
    saveActiveFile,
    setCursorPos,
    cursorPos,
    editorViewRef
  } = useApp();

  // Language extension based on file type
  const extensions = useMemo(() => {
    if (!activeFile) return [oneDark];
    const ext = activeFile.name.split('.').pop().toLowerCase();
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'mjs':
        return [oneDark, javascript({ jsx: true })];
      case 'ts':
      case 'tsx':
        return [oneDark, javascript({ jsx: true, typescript: true })];
      case 'html':
      case 'htm':
      case 'svg':
        return [oneDark, html()];
      case 'css':
      case 'scss':
        return [oneDark, css()];
      case 'json':
        return [oneDark, json()];
      case 'py':
        return [oneDark, python()];
      default:
        return [oneDark, javascript()];
    }
  }, [activeFile]);

  const handleChange = useCallback((val) => {
    if (activeFilePath) {
      updateFileContent(activeFilePath, val);
    }
  }, [activeFilePath, updateFileContent]);

  const handleUpdate = useCallback((viewUpdate) => {
    if (viewUpdate.selectionSet) {
      const state = viewUpdate.state;
      const head = state.selection.main.head;
      const line = state.doc.lineAt(head);
      setCursorPos({
        line: line.number,
        col: head - line.from + 1
      });
    }
  }, [setCursorPos]);

  React.useEffect(() => {
    if (!activeFile && editorViewRef) {
      editorViewRef.current = null;
    }
    return () => {
      if (editorViewRef) {
        editorViewRef.current = null;
      }
    };
  }, [activeFile, editorViewRef]);

  // Global Ctrl+S handler
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveActiveFile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveActiveFile]);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d0e14] overflow-hidden select-none">
      {/* Tabs Header */}
      <div className="h-9 bg-ide-panel border-b border-ide-border flex items-center overflow-x-auto overflow-y-hidden px-1 flex-shrink-0">
        {openFiles.map(file => {
          const isActive = file.path === activeFilePath;
          return (
            <div
              key={file.path}
              onClick={() => setActiveFilePath(file.path)}
              className={`flex items-center gap-1.5 px-3 py-1.5 h-full text-xs cursor-pointer border-r border-ide-border transition-colors group ${
                isActive
                  ? 'bg-[#0d0e14] text-white font-medium border-t-2 border-t-ide-accent'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-subpanel/50'
              }`}
              title={file.path}
            >
              <FileCode className="w-3.5 h-3.5 text-purple-400" />
              <span className="truncate max-w-[140px]">{file.name}</span>
              {file.dirty && (
                <span className="w-2 h-2 rounded-full bg-purple-400 ml-1" title="Unsaved changes" />
              )}
              <button
                type="button"
                onClick={(e) => closeFile(file.path, e)}
                className="opacity-0 group-hover:opacity-100 hover:text-white hover:bg-ide-card p-0.5 rounded transition-all ml-1"
                title="Close Tab"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 overflow-hidden relative">
        {activeFile ? (
          <CodeMirror
            value={activeFile.content}
            height="100%"
            theme={oneDark}
            extensions={extensions}
            onCreateEditor={(view) => {
              if (editorViewRef) {
                editorViewRef.current = view;
              }
            }}
            onChange={handleChange}
            onUpdate={handleUpdate}
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              foldGutter: true,
              dropCursor: true,
              allowMultipleSelections: true,
              indentOnInput: true,
              bracketMatching: true,
              closeBrackets: true,
              autocompletion: true,
              rectangularSelection: true,
              crosshairCursor: true,
              highlightActiveLine: true,
              highlightSelectionMatches: true,
              closeBracketsKeymap: true,
              defaultKeymap: true,
              searchKeymap: true,
              historyKeymap: true,
              foldKeymap: true,
              completionKeymap: true,
              lintKeymap: true
            }}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
            <Code className="w-12 h-12 mb-3 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-300 mb-1">No File Open</h3>
            <p className="text-xs text-gray-500 max-w-sm mb-4">
              Select a file from the explorer on the left or create a new file to start coding.
            </p>
          </div>
        )}
      </div>

      {/* Editor Status Bar */}
      <div className="h-6 bg-ide-panel border-t border-ide-border px-3 flex items-center justify-between text-[11px] text-gray-500 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span>{activeFile ? activeFile.name : 'Ready'}</span>
          {activeFile && (
            <span className="text-purple-400 font-mono">
              {activeFile.name.split('.').pop().toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 font-mono">
          <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
}
