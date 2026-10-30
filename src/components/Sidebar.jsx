import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { openDirectoryPicker, scanDirectoryTree, createNewFileInDirectory } from '../utils/fileSystem';
import {
  FolderOpen,
  FilePlus,
  Save,
  RotateCw,
  Folder,
  FolderClosed,
  FileText,
  FileCode,
  FileJson,
  Image as ImageIcon,
  ChevronRight,
  ChevronDown
} from 'lucide-react';

function FileIcon({ name }) {
  const ext = name.split('.').pop().toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return <FileCode className="w-3.5 h-3.5 text-yellow-400" />;
    case 'html':
      return <FileCode className="w-3.5 h-3.5 text-orange-400" />;
    case 'css':
      return <FileCode className="w-3.5 h-3.5 text-blue-400" />;
    case 'json':
      return <FileJson className="w-3.5 h-3.5 text-green-400" />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
    case 'webp':
      return <ImageIcon className="w-3.5 h-3.5 text-pink-400" />;
    default:
      return <FileText className="w-3.5 h-3.5 text-gray-400" />;
  }
}

function TreeNode({ node, level = 0 }) {
  const { openFile, activeFilePath } = useApp();
  const [isOpen, setIsOpen] = useState(level < 2);

  if (node.kind === 'directory') {
    return (
      <div>
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-2 py-1 text-xs text-gray-300 hover:bg-ide-card rounded cursor-pointer select-none transition-colors"
          style={{ paddingLeft: `${Math.max(8, level * 14)}px` }}
        >
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
          )}
          {isOpen ? (
            <FolderOpen className="w-4 h-4 text-purple-400" />
          ) : (
            <FolderClosed className="w-4 h-4 text-purple-400" />
          )}
          <span className="truncate">{node.name}</span>
        </div>
        {isOpen && node.children && (
          <div>
            {node.children.map(child => (
              <TreeNode key={child.path} node={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = activeFilePath === node.path;

  return (
    <div
      onClick={() => openFile(node)}
      className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded cursor-pointer select-none transition-colors ${
        isActive
          ? 'bg-ide-accent/20 text-white font-medium border-l-2 border-ide-accent'
          : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
      }`}
      style={{ paddingLeft: `${Math.max(16, level * 14 + 14)}px` }}
      title={node.path}
    >
      <FileIcon name={node.name} />
      <span className="truncate">{node.name}</span>
    </div>
  );
}

export default function Sidebar() {
  const {
    rootHandle,
    setRootHandle,
    projectName,
    setProjectName,
    fileTree,
    setFileTree,
    refreshFileTree,
    saveActiveFile,
    activeFile
  } = useApp();

  const handleOpenFolder = async () => {
    try {
      const handle = await openDirectoryPicker();
      setRootHandle(handle);
      setProjectName(handle.name);
      const tree = await scanDirectoryTree(handle);
      setFileTree(tree);
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(`Error opening folder: ${err.message}`);
      }
    }
  };

  const handleNewFile = async () => {
    if (!rootHandle) {
      alert('Please open a folder first!');
      return;
    }
    const filename = prompt('Enter new file name (e.g. index.js, App.jsx):');
    if (!filename || !filename.trim()) return;
    try {
      await createNewFileInDirectory(rootHandle, filename.trim());
      await refreshFileTree();
    } catch (err) {
      alert(`Could not create file: ${err.message}`);
    }
  };

  return (
    <aside className="w-60 bg-ide-panel border-r border-ide-border flex flex-col flex-shrink-0 select-none overflow-hidden">
      {/* Top action toolbar */}
      <div className="p-2 border-b border-ide-border flex items-center justify-between">
        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 truncate">
          <Folder className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
          <span className="truncate">{projectName}</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleNewFile}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title="New File"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={saveActiveFile}
            disabled={!activeFile || !activeFile.dirty}
            className={`p-1 rounded transition-colors ${
              activeFile?.dirty
                ? 'text-purple-400 hover:text-purple-300 hover:bg-ide-card'
                : 'text-gray-600 cursor-not-allowed'
            }`}
            title="Save Active File (Ctrl + S)"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={refreshFileTree}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title="Refresh File Tree"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Explorer Tree or Empty Prompt */}
      <div className="flex-1 overflow-y-auto p-1 text-xs">
        {fileTree.length > 0 ? (
          <div className="space-y-0.5">
            {fileTree.map(node => (
              <TreeNode key={node.path} node={node} level={0} />
            ))}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-4 text-center">
            <FolderOpen className="w-8 h-8 text-gray-600 mb-2" />
            <p className="text-xs text-gray-400 mb-3">No folder opened</p>
            <button
              type="button"
              onClick={handleOpenFolder}
              className="px-3 py-1.5 rounded-md bg-ide-accent text-white text-xs font-medium hover:bg-ide-accentHover shadow transition-colors flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Open Project Folder</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
