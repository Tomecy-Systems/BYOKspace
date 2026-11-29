import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useNavigation } from '../context/NavigationContext';
import { useTranslation } from '../context/I18nContext';
import { DynamicIcon } from './Modals/PluginsModal';
import { scanDirectoryTree, createNewFileInDirectory } from '../utils/fileSystem';
import ChatListTab from './ChatListTab';
import WorkflowListTab from './WorkflowListTab';
import PluginDomContainer from './PluginDomContainer';
import {
  FolderOpen,
  FolderPlus,
  FolderX,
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
  ChevronDown,
  Files,
  MessageSquare,
  Sparkles,
  Check,
  X,
  Trash2,
  Layers,
  Workflow
} from 'lucide-react';

function PluginTabContainer({ tab }) {
  if (tab.component) {
    const Component = tab.component;
    return <Component />;
  }

  return <PluginDomContainer renderFn={tab.render} className="h-full overflow-y-auto" label="PluginSidebarTab" />;
}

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

function TreeNode({ node, level = 0, project = null }) {
  const { openFile, activeFilePath, activeProjectId, setIsMobileSidebarOpen } = useApp();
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
              <TreeNode key={child.path} node={child} level={level + 1} project={project} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isCurrentProject = !project || project.id === activeProjectId;
  const isActive = activeFilePath === node.path && isCurrentProject;

  return (
    <div
      onClick={() => {
        openFile(node, project);
        setIsMobileSidebarOpen?.(false);
      }}
      className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded cursor-pointer select-none transition-colors ${
        isActive
          ? 'bg-ide-accent/20 text-white font-medium border-l-2 border-ide-accent'
          : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
      }`}
      style={{ paddingLeft: `${Math.max(16, level * 14 + 14)}px` }}
      title={project ? `${project.name} : ${node.path}` : node.path}
    >
      <FileIcon name={node.name} />
      <span className="truncate">{node.name}</span>
    </div>
  );
}

function ProjectFolderSection({
  project,
  isActive,
  onSelect,
  onRemove,
  onNewFile,
  onRefresh,
  onRestore
}) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className={`rounded-lg transition-colors mb-1 ${isActive ? 'bg-purple-950/25 border border-purple-900/40' : 'hover:bg-ide-card/30'}`}>
      <div
        className="flex items-center justify-between px-2 py-1.5 text-xs text-gray-200 cursor-pointer select-none group"
        onClick={() => {
          onSelect();
          setIsOpen(!isOpen);
        }}
      >
        <div className="flex items-center gap-1.5 truncate">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
            className="p-0.5 text-gray-500 hover:text-gray-300 cursor-pointer"
          >
            {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          <Folder className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-purple-400' : 'text-gray-400'}`} />
          <span className={`truncate font-medium ${isActive ? 'text-purple-200' : 'text-gray-300'}`}>
            {project.name}
          </span>
          {project.pending && (
            <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {t('common.sidebar.projectLocked')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          {!project.pending && (
            <>
              <button
                type="button"
                onClick={onNewFile}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
                title={t('common.sidebar.newFileInProjectTooltip', { name: project.name })}
              >
                <FilePlus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onRefresh}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
                title={t('common.sidebar.refreshTreeTooltip')}
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            title={t('common.sidebar.removeProjectTooltip', { name: project.name })}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="pl-2 pb-1">
          {project.pending ? (
            <div className="p-2 text-center">
              <p className="text-[11px] text-gray-400 mb-1.5">{t('common.sidebar.reactivateAfterReload')}</p>
              <button
                type="button"
                onClick={onRestore}
                className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-medium cursor-pointer"
              >
                {t('common.sidebar.allowAccess')}
              </button>
            </div>
          ) : project.fileTree && project.fileTree.length > 0 ? (
            <div className="space-y-0.5">
              {project.fileTree.map(child => (
                <TreeNode key={child.path} node={child} level={0} project={project} />
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-gray-500 italic px-4 py-1">
              {t('common.sidebar.folderEmpty')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ onCloseMobile }) {
  const { t } = useTranslation();
  const {
    rootHandle,
    pendingStoredHandle,
    restorePendingDirectoryHandle,
    projectName,
    fileTree,
    refreshFileTree,
    saveActiveFile,
    activeFile,
    handleOpenFolder,
    handleAddParallelFolder,
    handleRemoveFolder,
    handleCloseAllProjects,
    projects = [],
    activeProjectId,
    switchActiveProject,
    setIsNewProjectModalOpen,
    openFileByPath,
    appMode,
    setIsMobileSidebarOpen
  } = useApp();

  const {
    sidebarTabs,
    activeSidebarTab,
    setActiveSidebarTab,
    activeStageTabId
  } = usePlugins();

  const { currentRoute, navigateTo } = useNavigation();

  const [activeTabType, setActiveTabType] = useState('auto'); // 'auto' | 'files' | 'chats' | 'workflows'
  const isWorkflowStage = activeStageTabId && (activeStageTabId === 'com.byokspace.workflow-hub:workflows' || activeStageTabId === 'com.mosaicoder.workflow-hub:workflows' || activeStageTabId === 'workflows' || activeStageTabId.includes('workflow'));
  const isChatStage = appMode === 'chat' || (activeStageTabId && activeStageTabId.endsWith(':chat'));
  const routeCodeTab = currentRoute?.area === 'code' && currentRoute?.tab ? currentRoute.tab : null;
  const effectiveTab = activeTabType === 'auto'
    ? (isWorkflowStage ? 'workflows' : (isChatStage ? 'chats' : (routeCodeTab || 'files')))
    : activeTabType;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const activePluginTab = sidebarTabs.find(t => t.id === activeSidebarTab);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const handleNewFile = async (targetHandle = null) => {
    const handleToUse = targetHandle || rootHandle;
    if (!handleToUse) {
      alert(t('common.sidebar.openFolderAlert'));
      return;
    }
    const filename = prompt(t('common.sidebar.newFilePrompt'));
    if (!filename || !filename.trim()) return;
    try {
      await createNewFileInDirectory(handleToUse, filename.trim());
      await refreshFileTree(handleToUse);
      if (openFileByPath) {
        await openFileByPath(filename.trim(), handleToUse);
      }
    } catch (err) {
      alert(t('common.sidebar.createFileError', { error: err.message }));
    }
  };

  const hasLoadedProjects = projects.length > 0 || !!rootHandle;

  return (
    <aside className="w-full md:w-64 h-full bg-ide-panel border-r border-ide-border flex flex-col flex-shrink-0 select-none overflow-hidden relative">
      {/* Mobile Drawer Header */}
      <div className="md:hidden flex items-center justify-between px-3 py-2 border-b border-ide-border bg-ide-subpanel/80">
        <span className="text-xs font-semibold text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
          <Files className="w-3.5 h-3.5 text-purple-400" />
          <span>{t('common.sidebar.explorer')}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setIsMobileSidebarOpen?.(false);
            onCloseMobile?.();
          }}
          className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card"
          title={t('common.actions.close')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top Tab Switcher (Files vs Chats vs Plugins) */}
      <div className="flex items-center bg-ide-subpanel border-b border-ide-border px-1 py-1 gap-1 overflow-x-auto flex-shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveTabType('files');
            setActiveSidebarTab('files');
            if (appMode === 'code' && !activeStageTabId) {
              navigateTo('code', 'files');
            }
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
            effectiveTab === 'files' && !activePluginTab
              ? 'bg-ide-card text-white font-medium shadow-sm'
              : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
          }`}
          title={t('common.sidebar.filesTabTooltip')}
        >
          <Files className="w-3.5 h-3.5 text-purple-400" />
          <span>{t('common.sidebar.filesTab')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTabType('chats');
            setActiveSidebarTab('files');
            if (appMode === 'code' && !activeStageTabId) {
              navigateTo('code', 'chats');
            }
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
            effectiveTab === 'chats' && !activePluginTab
              ? 'bg-ide-card text-white font-medium shadow-sm'
              : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
          }`}
          title={appMode === 'chat' ? t('common.sidebar.chatsPartnerTooltip') : t('common.sidebar.chatsHistoryTooltip')}
        >
          <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
          <span>{t('common.sidebar.chatsTab')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTabType('workflows');
            setActiveSidebarTab('files');
            if (appMode === 'code' && !activeStageTabId) {
              navigateTo('code', 'workflows');
            }
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
            effectiveTab === 'workflows' && !activePluginTab
              ? 'bg-ide-card text-white font-medium shadow-sm'
              : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
          }`}
          title={t('common.sidebar.workflowsTabTooltip')}
        >
          <Workflow className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('common.sidebar.workflowsTab')}</span>
        </button>

        {sidebarTabs.map(tab => {
          const tabTitle = tab.titleKey ? t(tab.titleKey) : tab.title;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSidebarTab(tab.id)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
                activeSidebarTab === tab.id
                  ? 'bg-ide-card text-white font-medium shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
              title={tabTitle}
            >
              <DynamicIcon name={tab.icon} className="w-3.5 h-3.5 text-purple-400" />
              <span className="truncate max-w-[80px]">{tabTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Main sidebar content: Plugin or Chat List or Workflow List or File Explorer */}
      {activePluginTab ? (
        <div className="flex-1 flex flex-col overflow-hidden bg-ide-panel">
          <PluginTabContainer tab={activePluginTab} />
        </div>
      ) : effectiveTab === 'chats' ? (
        <ChatListTab />
      ) : effectiveTab === 'workflows' ? (
        <WorkflowListTab />
      ) : (
        <>
          {/* Top action toolbar & project switcher */}
          <div className="p-2 border-b border-ide-border flex items-center justify-between relative bg-ide-subpanel/50">
            {/* Project Selector / Dropdown Trigger */}
            <div className="flex items-center min-w-0 pr-1">
              {hasLoadedProjects ? (
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-300 hover:text-white uppercase tracking-wider truncate py-0.5 px-1 rounded hover:bg-ide-card transition-colors cursor-pointer text-left"
                  title={t('common.sidebar.projectManageTooltip')}
                >
                  <Folder className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                  <span className="truncate max-w-[95px]">{projectName}</span>
                  {projects.length > 1 && (
                    <span className="px-1 py-0.2 rounded-full bg-purple-900/60 text-purple-300 text-[9px] font-bold">
                      {projects.length}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-gray-500 flex-shrink-0" />
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Folder className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
                  <span>{t('common.sidebar.explorer')}</span>
                </span>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-0.5 flex-shrink-0">
              {/* Parallel Add Folder */}
              <button
                type="button"
                onClick={handleAddParallelFolder}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
                title={t('common.sidebar.addParallelFolderTooltip')}
              >
                <FolderPlus className="w-3.5 h-3.5 text-blue-400" />
              </button>

              {/* New Project Modal */}
              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(true)}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
                title={t('common.sidebar.newProjectTooltip')}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              </button>

              {/* Remove Current Folder */}
              {hasLoadedProjects && (
                <button
                  type="button"
                  onClick={() => handleRemoveFolder(activeProjectId)}
                  className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  title={t('common.sidebar.removeCurrentFolderTooltip')}
                >
                  <FolderX className="w-3.5 h-3.5" />
                </button>
              )}

              {/* New File */}
              <button
                type="button"
                onClick={() => handleNewFile()}
                disabled={!hasLoadedProjects}
                className={`p-1 rounded transition-colors ${
                  hasLoadedProjects
                    ? 'text-gray-400 hover:text-white hover:bg-ide-card cursor-pointer'
                    : 'text-gray-600 cursor-not-allowed'
                }`}
                title={t('common.sidebar.newFileTooltip')}
              >
                <FilePlus className="w-3.5 h-3.5" />
              </button>

              {/* Save Active File */}
              <button
                type="button"
                onClick={saveActiveFile}
                disabled={!activeFile || !activeFile.dirty}
                className={`p-1 rounded transition-colors ${
                  activeFile?.dirty
                    ? 'text-purple-400 hover:text-purple-300 hover:bg-ide-card cursor-pointer'
                    : 'text-gray-600 cursor-not-allowed'
                }`}
                title={t('common.sidebar.saveActiveFileTooltip')}
              >
                <Save className="w-3.5 h-3.5" />
              </button>

              {/* Refresh File Tree */}
              <button
                type="button"
                onClick={() => refreshFileTree()}
                disabled={!hasLoadedProjects}
                className={`p-1 rounded transition-colors ${
                  hasLoadedProjects
                    ? 'text-gray-400 hover:text-white hover:bg-ide-card cursor-pointer'
                    : 'text-gray-600 cursor-not-allowed'
                }`}
                title={t('common.sidebar.refreshTreeTooltip')}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Dropdown Menu for Multi-Project Management */}
            {isDropdownOpen && (
              <div
                ref={dropdownRef}
                className="absolute top-10 left-2 right-2 bg-[#141521] border border-ide-border rounded-xl shadow-2xl p-1.5 z-50 text-xs animate-in fade-in duration-150"
              >
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400 border-b border-ide-border/50 flex items-center justify-between">
                  <span>{t('common.sidebar.projectsCount', { count: projects.length })}</span>
                  <span className="text-gray-500 font-normal">{t('common.sidebar.workspaceLabel')}</span>
                </div>

                <div className="py-1 max-h-48 overflow-y-auto space-y-0.5">
                  {projects.map(p => {
                    const isActive = p.id === activeProjectId;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          switchActiveProject(p.id);
                          setIsDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer transition-colors group ${
                          isActive
                            ? 'bg-purple-900/30 text-white font-medium border border-purple-500/30'
                            : 'text-gray-300 hover:bg-ide-card hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Folder className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-purple-400' : 'text-gray-500'}`} />
                          <span className="truncate">{p.name}</span>
                          {p.pending && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300">
                              {t('common.sidebar.accessNeeded')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {isActive && <Check className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveFolder(p.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all cursor-pointer"
                            title={t('common.sidebar.removeShortTooltip', { name: p.name })}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-ide-border/50 pt-1 mt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleAddParallelFolder();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-ide-card transition-colors cursor-pointer text-left"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-blue-400" />
                    <span>{t('common.sidebar.addParallelFolderMenu')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      setIsNewProjectModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-ide-card transition-colors cursor-pointer text-left"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('common.sidebar.newProjectMenu')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleRemoveFolder(activeProjectId);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                  >
                    <FolderX className="w-3.5 h-3.5" />
                    <span>{t('common.sidebar.removeThisFolderMenu')}</span>
                  </button>
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        handleCloseAllProjects();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-red-400/80 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('common.sidebar.closeAllFoldersMenu')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Explorer Tree or Empty Prompt */}
          <div className="flex-1 overflow-y-auto p-1.5 text-xs">
            {projects.length > 1 ? (
              /* Multi-Root Workspace View */
              <div className="space-y-1">
                {projects.map(proj => {
                  const isActiveProj = proj.id === activeProjectId;
                  return (
                    <ProjectFolderSection
                      key={proj.id}
                      project={proj}
                      isActive={isActiveProj}
                      onSelect={() => switchActiveProject(proj.id)}
                      onRemove={() => handleRemoveFolder(proj.id)}
                      onNewFile={() => handleNewFile(proj.handle)}
                      onRefresh={() => refreshFileTree(proj.handle, proj.id)}
                      onRestore={() => restorePendingDirectoryHandle(proj.id)}
                    />
                  );
                })}
              </div>
            ) : fileTree.length > 0 || (projects.length === 1 && !projects[0].pending) ? (
              /* Single Project View */
              <div className="space-y-0.5">
                {(projects.length === 1 && projects[0].fileTree ? projects[0].fileTree : fileTree).map(node => (
                  <TreeNode key={node.path} node={node} level={0} project={projects[0] || null} />
                ))}
              </div>
            ) : (
              /* Empty State */
              <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                <FolderOpen className="w-10 h-10 text-gray-600 mb-2" />
                {pendingStoredHandle ? (
                  <>
                    <p className="text-xs text-purple-300 mb-1 font-semibold truncate max-w-[180px]">
                      {projectName}
                    </p>
                    <p className="text-[11px] text-gray-400 mb-3">
                      {t('common.sidebar.reactivateAfterReload')}
                    </p>
                    <button
                      type="button"
                      onClick={() => restorePendingDirectoryHandle()}
                      className="px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium shadow transition-colors flex items-center gap-1.5 cursor-pointer mb-2"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{t('common.sidebar.allowAccess')}</span>
                    </button>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={handleOpenFolder}
                        className="text-[11px] text-gray-400 hover:text-gray-200 underline cursor-pointer"
                      >
                        {t('common.sidebar.chooseOtherFolder')}
                      </button>
                      <span className="text-gray-600">•</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFolder()}
                        className="text-[11px] text-red-400 hover:text-red-300 underline cursor-pointer"
                      >
                        {t('common.actions.remove')}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-gray-300 font-medium mb-1">{t('common.sidebar.noFolderOpen')}</p>
                    <p className="text-[11px] text-gray-500 mb-4 max-w-[190px]">
                      {t('common.sidebar.noFolderDesc')}
                    </p>
                    <div className="flex flex-col gap-2 w-full max-w-[190px]">
                      <button
                        type="button"
                        onClick={handleOpenFolder}
                        className="w-full px-3 py-2 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-medium shadow transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>{t('common.sidebar.openFolderBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsNewProjectModalOpen(true)}
                        className="w-full px-3 py-2 rounded-lg bg-[#212332] hover:bg-[#282a3c] text-purple-300 text-xs font-medium border border-purple-500/30 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        <span>{t('common.sidebar.newProjectBtn')}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
