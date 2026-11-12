import React, { useState } from 'react';
import {
  Layers,
  Mic,
  Disc,
  Volume2,
  Sliders,
  Sparkles,
  Info
} from 'lucide-react';

export default function StemSplitterTab() {
  const [vocalVolume, setVocalVolume] = useState(80);
  const [drumVolume, setDrumVolume] = useState(75);
  const [bassVolume, setBassVolume] = useState(85);
  const [melodyVolume, setMelodyVolume] = useState(70);

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5 select-text">
      {/* Overview Card */}
      <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-semibold text-white">Stems & Multitrack Isolator</h3>
        </div>
        <p className="text-xs text-gray-400">
          Trenne fertige Songs oder generierte Musikstücke in isolierte Tonspuren auf, um Gesang, Schlagzeug, Bass und Begleitung separat abzumischen oder zu remixen.
        </p>
      </div>

      {/* Stem Mixer Preview */}
      <div className="p-5 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-ide-border text-xs font-semibold text-white">
          <div className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>Stem Mixer & Balanceregler</span>
          </div>
          <span className="text-[10px] text-amber-400 font-mono">4-Kanal Studio Matrix</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Vocals */}
          <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-pink-300 font-medium">
                <Mic className="w-3.5 h-3.5" />
                <span>Vocals (Gesang)</span>
              </span>
              <span className="font-mono text-gray-400 text-[11px]">{vocalVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={vocalVolume}
              onChange={(e) => setVocalVolume(parseInt(e.target.value))}
              className="w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>

          {/* Drums */}
          <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-amber-300 font-medium">
                <Disc className="w-3.5 h-3.5" />
                <span>Drums & Percussion</span>
              </span>
              <span className="font-mono text-gray-400 text-[11px]">{drumVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={drumVolume}
              onChange={(e) => setDrumVolume(parseInt(e.target.value))}
              className="w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
          </div>

          {/* Bass */}
          <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-blue-300 font-medium">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Bass & Sub</span>
              </span>
              <span className="font-mono text-gray-400 text-[11px]">{bassVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={bassVolume}
              onChange={(e) => setBassVolume(parseInt(e.target.value))}
              className="w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* Melody & Synths */}
          <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-purple-300 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Melody, Synths & Pads</span>
              </span>
              <span className="font-mono text-gray-400 text-[11px]">{melodyVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={melodyVolume}
              onChange={(e) => setMelodyVolume(parseInt(e.target.value))}
              className="w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>
        </div>

        <div className="p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Der Stem-Splitter nutzt Demucs v4 / AudioCraft zur Phasen-Isolierung. Sobald du einen Track aus dem Archiv auswählst, kannst du die extrahierten Spuren einzeln exportieren.
          </span>
        </div>
      </div>
    </div>
  );
}
