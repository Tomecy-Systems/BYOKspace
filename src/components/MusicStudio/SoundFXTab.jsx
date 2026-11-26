import React, { useState } from 'react';
import {
  Volume2,
  Sparkles,
  Loader2,
  AlertCircle,
  Play,
  Zap,
  CheckCircle2
} from 'lucide-react';
import MusicPlayer from './MusicPlayer';
import {
  generateMusicRequest,
  saveMusicToDB,
  SOUND_FX_PRESETS
} from '../../utils/musicService';
import { useTranslation } from '../../context/I18nContext';

export default function SoundFXTab({
  effectiveEndpoint = null,
  onTrackGenerated = null
}) {
  const { t } = useTranslation();
  const [sfxPrompt, setSfxPrompt] = useState(() => t('studios.music.sfx.defaultPrompt'));
  const [sfxTitle, setSfxTitle] = useState(() => t('studios.music.sfx.defaultTitle'));
  const [selectedPresetId, setSelectedPresetId] = useState('ui_confirm');
  const [duration, setDuration] = useState(2);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [generatedSfx, setGeneratedSfx] = useState(null);

  const applyPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setSfxPrompt(preset.prompt);
    setSfxTitle(t(`studios.music.sfx.presets.${preset.id}`) || preset.label);
    setDuration(preset.duration);
  };

  const handleGenerate = async () => {
    if (!sfxPrompt.trim()) return;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const apiKey = effectiveEndpoint?.apiKey || '';
      const endpointUrl = effectiveEndpoint?.endpoint || '';

      const res = await generateMusicRequest({
        title: sfxTitle,
        prompt: `Sound effect: ${sfxPrompt}`,
        isInstrumental: true,
        genre: 'sound-effects',
        model: 'stable-audio-open-1.0',
        endpoint: endpointUrl,
        apiKey
      });

      setGeneratedSfx(res);

      await saveMusicToDB({
        title: sfxTitle,
        prompt: sfxPrompt,
        genre: 'sfx',
        isInstrumental: true,
        model: 'sfx-synth',
        audioUrl: res.audioUrl,
        audioBlob: res.audioBlob
      });

      if (onTrackGenerated) onTrackGenerated(res);
    } catch (err) {
      console.error('SFX generation error:', err);
      setErrorMsg(err.message || t('studios.music.sfx.errorFallback'));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left: Presets & Controls */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.music.sfx.presetsHeading')}</span>
            </label>
            <span className="text-[10px] text-gray-500 font-mono">{t('studios.music.sfx.durationRange')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SOUND_FX_PRESETS.map(preset => {
              const presetLabel = t(`studios.music.sfx.presets.${preset.id}`) || preset.label;
              const isSelected = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-2.5 rounded-lg border text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                      : 'bg-ide-panel hover:bg-ide-subpanel text-gray-300 border-ide-border'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{presetLabel}</p>
                    <p className="text-[10px] text-gray-500 truncate">{t('studios.music.sfx.durationItem', { seconds: preset.duration })}</p>
                  </div>
                  <Play className="w-3.5 h-3.5 shrink-0 ml-2 text-amber-400" />
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-ide-border/60">
            <label className="text-xs text-gray-300 font-medium block mb-1">
              {t('studios.music.sfx.customPromptLabel')}
            </label>
            <textarea
              value={sfxPrompt}
              onChange={(e) => setSfxPrompt(e.target.value)}
              rows={2}
              placeholder={t('studios.music.sfx.customPromptPlaceholder')}
              className="w-full p-2.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500 font-sans"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !sfxPrompt.trim()}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-black text-xs font-bold shadow-md shadow-amber-900/30 flex items-center justify-center gap-2 transition-all mt-1 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('studios.music.sfx.generatingBtn')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t('studios.music.sfx.generateBtn')}</span>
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
      </div>

      {/* Right: Audio Player */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.music.sfx.previewHeading')}</span>
            </h3>
            {generatedSfx && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>{t('studios.music.sfx.readyBadge')}</span>
              </span>
            )}
          </div>

          <MusicPlayer
            src={generatedSfx?.audioUrl || null}
            title={sfxTitle}
            subtitle={sfxPrompt}
          />
        </div>
      </div>
    </div>
  );
}
