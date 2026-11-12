import React, { useState, useMemo } from 'react';
import {
  Music,
  Sparkles,
  Loader2,
  AlertCircle,
  Play,
  Sliders,
  CheckCircle2,
  FileText,
  Mic,
  Volume2,
  Wand2
} from 'lucide-react';
import MusicPlayer from './MusicPlayer';
import {
  generateMusicRequest,
  saveMusicToDB,
  MUSIC_GENRES,
  getAvailableMusicModelsForEndpoint
} from '../../utils/musicService';

export default function TextToMusicTab({
  effectiveEndpoint = null,
  providerModelsCache = null,
  onTrackGenerated = null
}) {
  const [title, setTitle] = useState('Cyberpunk Neon Nights');
  const [prompt, setPrompt] = useState('Futuristic electronic synthwave with analog pads, heavy bassline and driving 80s drums');
  const [selectedGenreId, setSelectedGenreId] = useState('synthwave');
  const [isInstrumental, setIsInstrumental] = useState(true);
  const [lyrics, setLyrics] = useState(`[Verse 1]
Neon signs through the pouring rain
Electric shadows in the passing lane
City breathes with a digital beat
Voices echo down an empty street

[Chorus]
We run through the neon lights
Chasing dreams in the endless night
Binary pulses in the air
Living free without a care`);

  const availableModels = useMemo(() => {
    return getAvailableMusicModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return availableModels[0]?.id || 'suno-v3.5';
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressState, setProgressState] = useState({ percent: 0, message: '', state: '' });
  const [errorMsg, setErrorMsg] = useState(null);
  const [generatedTrack, setGeneratedTrack] = useState(null);

  const applyGenre = (genre) => {
    setSelectedGenreId(genre.id);
    setTitle(`${genre.label.split('/')[0].trim()} Track`);
    if (!prompt.includes(genre.promptSuffix)) {
      setPrompt(prev => {
        let cleaned = prev;
        MUSIC_GENRES.forEach(g => {
          cleaned = cleaned.replace(g.promptSuffix, '');
        });
        return `${cleaned.trim()}${genre.promptSuffix}`;
      });
    }
  };

  const insertLyricsTag = (tag) => {
    setLyrics(prev => `${prev}\n\n${tag}\n`);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setErrorMsg('Bitte gib eine Musikbeschreibung oder ein Genre ein.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setProgressState({ percent: 10, message: 'Initialisiere Track-Komposition...', state: 'queued' });

    try {
      const apiKey = effectiveEndpoint?.apiKey || '';
      const endpointUrl = effectiveEndpoint?.endpoint || '';

      const res = await generateMusicRequest({
        title,
        prompt,
        lyrics: !isInstrumental ? lyrics : '',
        isInstrumental,
        genre: selectedGenreId,
        model: selectedModel,
        endpoint: endpointUrl,
        apiKey,
        onProgress: (p) => setProgressState(p)
      });

      setGeneratedTrack(res);

      await saveMusicToDB({
        title: res.title || title,
        prompt,
        lyrics: !isInstrumental ? lyrics : '',
        genre: selectedGenreId,
        isInstrumental,
        model: selectedModel,
        audioUrl: res.audioUrl,
        audioBlob: res.audioBlob
      });

      if (onTrackGenerated) onTrackGenerated(res);
    } catch (err) {
      console.error('Music generation error:', err);
      setErrorMsg(err.message || 'Fehler beim Erzeugen der Musik.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left Column: Music Prompt & Arrangement */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Style & Prompt Card */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-amber-400" />
              <span>Genre & Stilbeschreibung</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Track-Titel..."
              className="px-2 py-1 rounded bg-ide-panel border border-ide-border text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500 w-44"
            />
          </div>

          {/* Quick Genre Chips */}
          <div className="flex flex-wrap gap-1.5">
            {MUSIC_GENRES.map(genre => (
              <button
                key={genre.id}
                type="button"
                onClick={() => applyGenre(genre)}
                className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-all ${
                  selectedGenreId === genre.id
                    ? 'bg-amber-500 text-black shadow-sm font-semibold'
                    : 'bg-ide-panel hover:bg-ide-subpanel text-gray-300 border border-ide-border'
                }`}
              >
                <span>{genre.icon}</span>
                <span>{genre.label.split('/')[0]}</span>
              </button>
            ))}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="Beschreibe Instrumente, Tempo, Atmosphäre und Klangfarben..."
            className="w-full p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 resize-none font-sans"
          />

          {/* Instrumental vs Vocals Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-ide-border/60">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isInstrumental}
                  onChange={(e) => setIsInstrumental(e.target.checked)}
                  className="w-4 h-4 rounded bg-ide-panel border-ide-border text-amber-500 accent-amber-500"
                />
                <span className="text-xs text-gray-300 font-medium">Reines Instrumental (ohne Gesang)</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400">KI-Modell:</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="p-1 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              >
                {availableModels.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.label || m.name || m.id}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Lyrics Editor (Visible if not purely instrumental) */}
        {!isInstrumental && (
          <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-2 animate-fadeIn">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-pink-400" />
                <span>Songtext & Struktur (Lyrics)</span>
              </label>
              <div className="flex items-center gap-1">
                {['[Verse]', '[Chorus]', '[Bridge]', '[Drop]', '[Outro]'].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => insertLyricsTag(tag)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-ide-panel hover:bg-ide-subpanel text-amber-300 border border-ide-border"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              rows={6}
              placeholder="Schreibe deinen Songtext mit Struktur-Tags wie [Verse], [Chorus]..."
              className="w-full p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 font-mono resize-none"
            />
          </div>
        )}

        {/* Generate Button */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim()}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 text-black text-xs font-bold shadow-lg shadow-amber-900/40 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Komponiere Track...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-black" />
              <span>Song jetzt komponieren & arrangieren ({selectedGenreId.toUpperCase()})</span>
            </>
          )}
        </button>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Right Column: Player & Preview */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {isGenerating && (
          <div className="p-5 rounded-xl bg-ide-card border border-amber-500/40 shadow-lg flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>{progressState.message || 'Verarbeite Audio-Spuren...'}</span>
              </span>
              <span className="font-mono text-amber-400 font-bold">{progressState.percent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-ide-panel overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressState.percent}%` }}
              />
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-amber-400" />
              <span>Audio-Player & Wellenform</span>
            </h3>
            {generatedTrack && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Fertig komponiert</span>
              </span>
            )}
          </div>

          <MusicPlayer
            src={generatedTrack?.audioUrl || null}
            title={generatedTrack?.title || title}
            subtitle={`${selectedGenreId.toUpperCase()} • ${selectedModel}`}
          />
        </div>
      </div>
    </div>
  );
}
