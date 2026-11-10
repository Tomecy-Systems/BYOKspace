import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Clock,
  ChevronRight,
  Folder
} from 'lucide-react';

function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Jetzt';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

export default function ChatListTab({ forcedMode }) {
  const {
    appMode,
    chatSessions,
    activeChatId,
    createNewChat,
    switchChat,
    renameChat,
    deleteChat,
    partnerChatSessions = [],
    activePartnerChatId,
    createNewPartnerChat,
    switchPartnerChat,
    renamePartnerChat,
    deletePartnerChat,
    projectName
  } = useApp();

  const isPartner = forcedMode === 'partner' || (forcedMode !== 'code' && appMode === 'chat');

  const sessions = isPartner ? partnerChatSessions : chatSessions;
  const currentActiveId = isPartner ? activePartnerChatId : activeChatId;
  const handleNewChat = isPartner ? createNewPartnerChat : createNewChat;
  const handleSwitchChat = isPartner ? switchPartnerChat : switchChat;
  const handleRenameChat = isPartner ? renamePartnerChat : renameChat;
  const handleDeleteChat = isPartner ? deletePartnerChat : deleteChat;

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const handleStartRename = (e, session) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  const handleSaveRename = (e, id) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      handleRenameChat(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = (e) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (window.confirm('Möchtest du diesen Chat wirklich löschen?')) {
      handleDeleteChat(id);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel text-gray-200 select-none overflow-hidden">
      {/* Top Header / Project Info & New Chat Button */}
      <div className="p-2 border-b border-ide-border flex items-center justify-between">
        <div className="flex items-center gap-1.5 truncate">
          <Folder className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span className="text-[11px] font-semibold text-gray-300 truncate">
            {isPartner ? 'KI-Partner Chats' : (projectName || 'VibeCoding')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => handleNewChat()}
          className={`flex items-center gap-1 px-2 py-1 rounded text-white text-[11px] font-medium transition-colors shadow-sm cursor-pointer ${
            isPartner ? 'bg-blue-600 hover:bg-blue-500' : 'bg-purple-600/80 hover:bg-purple-600'
          }`}
          title="Neuen Chat erstellen"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Neuer Chat</span>
        </button>
      </div>

      {/* Sessions Count Subheader */}
      <div className="px-3 py-1.5 bg-ide-subpanel/50 border-b border-ide-border flex items-center justify-between text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
        <span>{isPartner ? 'Partner-Chats' : 'Chats'} ({sessions.length})</span>
        <span className="text-[10px] lowercase text-gray-500">Chronologisch</span>
      </div>

      {/* Chat Session List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
        {sessions.map((session) => {
          const isActive = session.id === currentActiveId;
          const isEditing = editingId === session.id;
          const timeAgo = formatRelativeTime(session.updatedAt || session.createdAt);

          return (
            <div
              key={session.id}
              onClick={() => !isEditing && handleSwitchChat(session.id)}
              className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all border ${
                isActive
                  ? isPartner
                    ? 'bg-blue-600/20 border-blue-500/50 text-white font-medium shadow-sm'
                    : 'bg-ide-card border-purple-500/40 text-white font-medium shadow-sm'
                  : 'border-transparent text-gray-300 hover:bg-ide-card/50 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2 truncate min-w-0 flex-1">
                {/* Active indicator dot or icon */}
                {isActive ? (
                  <span className={`w-2 h-2 rounded-full ring-2 flex-shrink-0 ${isPartner ? 'bg-blue-400 ring-blue-500/30' : 'bg-purple-400 ring-purple-500/30'}`} />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 flex-shrink-0 transition-colors" />
                )}

                {isEditing ? (
                  <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(e, session.id);
                        if (e.key === 'Escape') handleCancelRename(e);
                      }}
                      autoFocus
                      className="w-full bg-[#0d0e14] border border-blue-500/50 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleSaveRename(e, session.id)}
                      className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRename}
                      className="p-1 text-red-400 hover:bg-red-500/20 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <span className="truncate flex-1 text-left text-[11.5px]" title={session.title}>
                    {session.title || 'Unbenannter Chat'}
                  </span>
                )}
              </div>

              {!isEditing && (
                <div className="flex items-center gap-1.5 flex-shrink-0 pl-1">
                  <span className="text-[10px] text-gray-500 group-hover:hidden font-mono">
                    {timeAgo}
                  </span>

                  {/* Actions visible on hover */}
                  <div className="hidden group-hover:flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => handleStartRename(e, session)}
                      className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                      title="Chat umbenennen"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    {sessions.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, session.id)}
                        className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        title="Chat löschen"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
