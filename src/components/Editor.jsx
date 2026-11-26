import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { python } from '@codemirror/lang-python';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useTranslation } from '../context/I18nContext';
import { pluginBus } from '../plugins/pluginBus';
import { X, Code, FileCode, Zap, ChevronDown, Bot, Sparkles, Workflow } from 'lucide-react';

export default function Editor() {
  const { t } = useTranslation();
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
    editorViewRef,
    projects = []
  } = useApp();

  const { stageTabs, setActiveStageTabId } = usePlugins();
  const [isWorkflowMenuOpen, setIsWorkflowMenuOpen] = useState(false);
  const workflowMenuRef = useRef(null);

  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (workflowMenuRef.current && !workflowMenuRef.current.contains(e.target)) {
        setIsWorkflowMenuOpen(false);
      }
    };
    if (isWorkflowMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isWorkflowMenuOpen]);

  const handleRunWorkflowForActiveFile = (templateId) => {
    setIsWorkflowMenuOpen(false);
    if (!activeFile) return;

    // Switch to Workflows tab
    const wfTab = stageTabs?.find(t => t.rawId === 'workflows' || t.id === 'com.byokspace.workflow-hub:workflows' || t.id === 'com.mosaicoder.workflow-hub:workflows' || t.id?.includes('workflow'));
    if (wfTab) {
      setActiveStageTabId(wfTab.id);
    } else {
      setActiveStageTabId('com.byokspace.workflow-hub:workflows');
    }

    setTimeout(() => {
      pluginBus.emit('workflow:runWithFile', {
        filePath: activeFile.path,
        templateId
      });
    }, 150);
  };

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
      <div className="h-9 bg-ide-panel border-b border-ide-border flex items-center justify-between px-1 flex-shrink-0">
        <div className="flex items-center overflow-x-auto overflow-y-hidden h-full">
          {openFiles.map(file => {
            const isActive = file.path === activeFilePath;
            return (
              <div
                key={file.id || file.path}
                onClick={() => setActiveFilePath(file.path)}
                className={`flex items-center gap-1.5 px-3 py-1.5 h-full text-xs cursor-pointer border-r border-ide-border transition-colors group ${
                  isActive
                    ? 'bg-[#0d0e14] text-white font-medium border-t-2 border-t-ide-accent'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-ide-subpanel/50'
                }`}
                title={file.projectName ? `${file.projectName} : ${file.path}` : file.path}
              >
                <FileCode className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                <span className="truncate max-w-[140px]">{file.name}</span>
                {file.projectName && projects.length > 1 && (
                  <span className="text-[10px] text-gray-500 font-normal truncate max-w-[75px]" title={file.projectName}>
                    ({file.projectName})
                  </span>
                )}
                {file.dirty && (
                  <span className="w-2 h-2 rounded-full bg-purple-400 ml-1" title={t('common.editor.unsavedChangesTooltip')} />
                )}
                <button
                  type="button"
                  onClick={(e) => closeFile(file.id || file.path, e)}
                  className="opacity-0 group-hover:opacity-100 hover:text-white hover:bg-ide-card p-0.5 rounded transition-all ml-1"
                  title={t('common.editor.closeTabTooltip')}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Right: Code Workflow Action Menu */}
        {activeFile && (
          <div className="relative shrink-0 pr-1 z-30" ref={workflowMenuRef}>
            <button
              type="button"
              onClick={() => setIsWorkflowMenuOpen(!isWorkflowMenuOpen)}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 border border-purple-800/60 text-[11px] font-medium transition-all shadow-sm cursor-pointer"
              title={t('common.editor.withWorkflowTooltip')}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{t('common.editor.withWorkflow')}</span>
              <ChevronDown className="w-3 h-3 text-purple-400" />
            </button>

            {isWorkflowMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-64 bg-[#11121a] border border-[#232533] rounded-xl shadow-2xl z-50 p-1.5 space-y-1 animate-in fade-in">
                <div className="px-2 py-1 text-[10px] uppercase tracking-wider font-semibold text-gray-500 border-b border-gray-800 flex items-center justify-between">
                  <span>{t('common.editor.workflowActionsHeader')}</span>
                  <span className="text-[9px] text-purple-400 font-mono truncate max-w-[100px]">{activeFile.name}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRunWorkflowForActiveFile('ki-code-review')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-purple-600/20 text-gray-200 hover:text-white text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <div>
                    <div className="font-medium text-[11px]">{t('common.editor.aiCodeReview')}</div>
                    <div className="text-[10px] text-gray-400">{t('common.editor.aiCodeReviewDesc')}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleRunWorkflowForActiveFile('multi-agent-refactor')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-600/20 text-gray-200 hover:text-white text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-medium text-[11px]">{t('common.editor.multiAgentRefactor')}</div>
                    <div className="text-[10px] text-gray-400">{t('common.editor.multiAgentRefactorDesc')}</div>
                  </div>
                </button>

                <div className="border-t border-gray-800 my-1" />

                <button
                  type="button"
                  onClick={() => handleRunWorkflowForActiveFile('custom')}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-emerald-600/20 text-gray-200 hover:text-white text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Workflow className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-[11px] font-medium text-emerald-300">{t('common.editor.openInWorkflowStudio')}</span>
                </button>
              </div>
            )}
          </div>
        )}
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
            <h3 className="text-sm font-medium text-gray-300 mb-1">{t('common.editor.noFileOpen')}</h3>
            <p className="text-xs text-gray-500 max-w-sm mb-4">
              {t('common.editor.noFileOpenDesc')}
            </p>
          </div>
        )}
      </div>

      {/* Editor Status Bar */}
      <div className="h-6 bg-ide-panel border-t border-ide-border px-3 flex items-center justify-between text-[11px] text-gray-500 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span>{activeFile ? activeFile.name : t('common.editor.ready')}</span>
          {activeFile && (
            <span className="text-purple-400 font-mono">
              {activeFile.name.split('.').pop().toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 font-mono">
          <span>{t('common.editor.cursorPos', { line: cursorPos.line, col: cursorPos.col })}</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
}
