import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { FileText, Save, FolderOpen, Code2 } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function FileNode({ data, selected }) {
  const { t } = useTranslation();
  const isWrite = data?.mode === 'write' || data?.mode === 'writeActiveEditor';
  const isActiveEditor = data?.useActiveEditor || data?.mode === 'activeEditor' || data?.mode === 'writeActiveEditor';
  const Icon = isActiveEditor ? Code2 : (isWrite ? Save : FolderOpen);
  const path = isActiveEditor ? t('workflows.nodes.file.activePath') : (data?.filePath || 'output.txt');

  return (
    <BaseWorkflowNode
      selected={selected}
      title={
        data?.label ||
        (isActiveEditor
          ? t(isWrite ? 'workflows.nodes.file.writeEditorTitle' : 'workflows.nodes.file.readEditorTitle')
          : t(isWrite ? 'workflows.nodes.file.writeFileTitle' : 'workflows.nodes.file.readFileTitle'))
      }
      subtitle={
        isActiveEditor
          ? t('workflows.nodes.file.editorLiveSubtitle')
          : t(isWrite ? 'workflows.nodes.file.workspaceWriteSubtitle' : 'workflows.nodes.file.workspaceReadSubtitle')
      }
      icon={Icon}
      colorGradient={isActiveEditor ? 'from-amber-600 to-indigo-600' : (isWrite ? 'from-emerald-600 to-teal-600' : 'from-blue-600 to-cyan-600')}
      borderColor={isActiveEditor ? 'border-amber-500/40' : (isWrite ? 'border-emerald-500/40' : 'border-blue-500/40')}
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      <div className="flex items-center gap-1.5 bg-[#0b0c10] px-2 py-1.5 rounded border border-gray-800 text-[11px] font-mono text-gray-300">
        <FileText className={`w-3.5 h-3.5 ${isActiveEditor ? 'text-amber-400' : 'text-gray-400'} shrink-0`} />
        <span className="truncate">{path}</span>
      </div>
    </BaseWorkflowNode>
  );
}
