import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function BaseWorkflowNode({
  selected,
  title,
  icon: Icon,
  colorGradient = 'from-purple-600 to-indigo-600',
  iconColor = 'text-purple-300',
  borderColor = 'border-purple-500/40',
  status, // 'idle' | 'running' | 'success' | 'error'
  hasInput = true,
  hasOutput = true,
  customOutputHandles = null,
  subtitle,
  children
}) {
  return (
    <div
      className={`min-w-[210px] max-w-[260px] rounded-xl bg-[#13141f]/95 backdrop-blur-md border shadow-xl transition-all duration-200 select-none ${
        selected ? 'border-purple-400 ring-2 ring-purple-500/30 shadow-purple-900/40' : borderColor
      }`}
    >
      {/* Target Handle (Left) */}
      {hasInput && (
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className="w-3 h-3 bg-gray-400 hover:bg-purple-400 border-2 border-[#13141f] rounded-full transition-colors"
        />
      )}

      {/* Header */}
      <div className={`p-2.5 rounded-t-xl bg-gradient-to-r ${colorGradient} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          {Icon && (
            <div className="w-5 h-5 rounded-md bg-black/20 flex items-center justify-center">
              <Icon className="w-3.5 h-3.5 text-white" />
            </div>
          )}
          <span className="font-semibold text-xs text-white tracking-wide truncate max-w-[130px]">
            {title}
          </span>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center">
          {status === 'running' && (
            <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
          )}
          {status === 'success' && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
          )}
          {status === 'error' && (
            <AlertCircle className="w-3.5 h-3.5 text-red-300" />
          )}
        </div>
      </div>

      {/* Body Content */}
      <div className="p-3 text-xs text-gray-300 space-y-2">
        {subtitle && (
          <div className="text-[11px] text-gray-400 font-mono truncate">
            {subtitle}
          </div>
        )}
        {children}
      </div>

      {/* Standard Output Handle (Right) */}
      {hasOutput && !customOutputHandles && (
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className="w-3 h-3 bg-gray-400 hover:bg-purple-400 border-2 border-[#13141f] rounded-full transition-colors"
        />
      )}

      {/* Custom Output Handles (e.g. For Logic True/False) */}
      {customOutputHandles}
    </div>
  );
}
