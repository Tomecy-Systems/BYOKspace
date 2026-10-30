import React from 'react';
import { useApp } from '../../context/AppContext';
import ModeBar from './ModeBar';
import ParamsBar from './ParamsBar';
import CanvasViewport from './CanvasViewport';
import WardrobePanel from './WardrobePanel';
import Filmstrip from './Filmstrip';
import PromptDock from './PromptDock';

export default function ImageStudio() {
  const { studioMode } = useApp();

  return (
    <div className="flex-1 flex flex-col h-full bg-[#14151d] border-r border-ide-border overflow-hidden select-none">
      {/* 1. Mode Switcher (Txt2Img / Img2Img / Inpaint / Clothes) */}
      <ModeBar />

      {/* 2. Parameters Bar (Format, Dimensions, Seed, CFG, Batch) */}
      <ParamsBar />

      {/* 3. Main Canvas Viewport & Inpainting Brush Toolbar */}
      <CanvasViewport />

      {/* 4. Wardrobe Panel (visible in Clothes Swap mode) */}
      {studioMode === 'clothes' && (
        <div className="px-3 pt-2">
          <WardrobePanel />
        </div>
      )}

      {/* 5. Filmstrip (History) */}
      <Filmstrip />

      {/* 6. Prompt Dock & Generator */}
      <PromptDock />
    </div>
  );
}
