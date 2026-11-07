import React from 'react';
import { useApp } from '../../context/AppContext';
import ModeBar from './ModeBar';
import ParamsBar from './ParamsBar';
import CanvasViewport from './CanvasViewport';
import Filmstrip from './Filmstrip';
import PromptDock from './PromptDock';

export default function ImageStudio() {
  return (
    <div className="flex-1 flex flex-col h-full bg-[#14151d] border-r border-ide-border overflow-hidden select-none">
      {/* 1. Mode Switcher (Txt2Img / Img2Img / Inpaint / Clothes) */}
      <ModeBar />

      {/* 2. Parameters Bar (Format, Dimensions, Seed, CFG, Batch) */}
      <ParamsBar />

      {/* 3. Main Canvas Viewport & Inpainting Brush Toolbar */}
      <CanvasViewport />

      {/* 4. Filmstrip (History) */}
      <Filmstrip />

      {/* 5. Prompt Dock & Generator */}
      <PromptDock />
    </div>
  );
}
