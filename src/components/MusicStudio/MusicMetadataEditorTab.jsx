import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Music,
  Tag,
  CheckCircle2,
  AlertTriangle,
  FileAudio,
  Loader2
} from 'lucide-react';
import {
  EMPTY_TAGS,
  parseAudioMetadata,
  writeId3v2ToMp3,
  writeWavMetadata,
  dataUrlToBytes
} from '../../utils/audioMetadataService';
import {
  decodeAndResampleAudio,
  encodeWav24BitPcm,
  encodeMp3
} from '../../utils/audioExportService';

export default function MusicMetadataEditorTab() {
  const [fileInfo, setFileInfo] = useState(null); // { name, size, type, arrayBuffer, format, writable, id3Version }
  const [audioUrl, setAudioUrl] = useState('');
  const [tags, setTags] = useState({ ...EMPTY_TAGS });
  const [originalTags, setOriginalTags] = useState({ ...EMPTY_TAGS });
  const [coverArt, setCoverArt] = useState(null); // { mimeType, data, dataUrl, pictureType, description }
  const [originalCoverArt, setOriginalCoverArt] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error' | 'info', text }
  const [isDragging, setIsDragging] = useState(false);
  const [exportFormat, setExportFormat] = useState('original'); // 'original' | 'mp3-320' | 'wav-24bit'
  const [exportSampleRate, setExportSampleRate] = useState(48000);
  const [isExporting, setIsExporting] = useState(false);

  const audioInputRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const loadAudioFile = async (file) => {
    if (!file) return;
    try {
      const arrayBuffer = await file.arrayBuffer();
      const parsed = parseAudioMetadata(arrayBuffer, file.name, file.type);

      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const nextUrl = URL.createObjectURL(file);
      setAudioUrl(nextUrl);

      setFileInfo({
        name: file.name,
        size: file.size,
        type: file.type,
        arrayBuffer,
        format: parsed.format,
        writable: parsed.writable,
        id3Version: parsed.id3Version
      });

      setTags({ ...parsed.tags });
      setOriginalTags({ ...parsed.tags });
      setCoverArt(parsed.coverArt);
      setOriginalCoverArt(parsed.coverArt);

      setStatusMsg({
        type: parsed.writable ? 'success' : 'info',
        text: parsed.writable
          ? `Geladen: ${file.name} (${parsed.id3Version ? `ID3v${parsed.id3Version}` : 'Kein ID3v2-Tag, wird beim Speichern als ID3v2.3 erstellt'})`
          : `Geladen: ${file.name} (${parsed.format.toUpperCase()} – Nur-Lese-Vorschau; direktes Tag-Schreiben wird für MP3 unterstützt)`
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Fehler beim Lesen der Audiodatei: ${err.message}`
      });
    }
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const parsed = dataUrlToBytes(dataUrl);
      if (!parsed) return;
      setCoverArt({
        mimeType: parsed.mimeType,
        data: parsed.data,
        dataUrl,
        pictureType: 3,
        description: 'Cover'
      });
      setStatusMsg({ type: 'info', text: `Cover-Bild aktualisiert (${file.name}).` });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAndDownload = async () => {
    if (!fileInfo) return;
    if (exportFormat === 'original' && !fileInfo.writable) return;

    setIsExporting(true);
    try {
      const baseName = fileInfo.name.replace(/\.[^.]+$/, '');
      let updatedBytes;
      let downloadName = fileInfo.name;
      let mimeType = 'audio/mpeg';
      let label = '';

      if (exportFormat === 'mp3-320') {
        const resampled = await decodeAndResampleAudio(fileInfo.arrayBuffer, exportSampleRate);
        const mp3Raw = encodeMp3(resampled, 320);
        updatedBytes = writeId3v2ToMp3(mp3Raw.buffer, tags, coverArt);
        downloadName = `${baseName}.mp3`;
        mimeType = 'audio/mpeg';
        label = `MP3 320 kbps • ${exportSampleRate} Hz • ID3v2.3`;
      } else if (exportFormat === 'wav-24bit') {
        const resampled = await decodeAndResampleAudio(fileInfo.arrayBuffer, exportSampleRate);
        const wavRaw = encodeWav24BitPcm(resampled);
        updatedBytes = writeWavMetadata(wavRaw.buffer, tags, coverArt);
        downloadName = `${baseName}.wav`;
        mimeType = 'audio/wav';
        label = `WAV Signed 24-bit PCM • ${exportSampleRate} Hz`;
      } else {
        const isWav = fileInfo.format === 'wav';
        updatedBytes = isWav
          ? writeWavMetadata(fileInfo.arrayBuffer, tags, coverArt)
          : writeId3v2ToMp3(fileInfo.arrayBuffer, tags, coverArt);
        mimeType = isWav ? 'audio/wav' : 'audio/mpeg';
        label = isWav ? 'WAV RIFF + ID3v2.3' : 'ID3v2.3';
      }

      const blob = new Blob([updatedBytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMsg({
        type: 'success',
        text: `Metadaten & Cover erfolgreich als "${downloadName}" (${label}) exportiert!`
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Fehler beim Exportieren: ${err.message}`
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setTags({ ...originalTags });
    setCoverArt(originalCoverArt);
    setStatusMsg({ type: 'info', text: 'Änderungen auf Originalzustand zurückgesetzt.' });
  };

  const handleClearAll = () => {
    setTags({ ...EMPTY_TAGS });
    setCoverArt(null);
    setStatusMsg({ type: 'info', text: 'Alle Metadaten-Felder geleert.' });
  };

  const handleExportJson = () => {
    const payload = {
      fileName: fileInfo?.name || null,
      format: fileInfo?.format || null,
      tags,
      hasCoverArt: Boolean(coverArt?.dataUrl),
      coverMimeType: coverArt?.mimeType || null
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = fileInfo?.name ? fileInfo.name.replace(/\.[^.]+$/, '') : 'metadata';
    a.download = `${baseName}.metadata.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'success', text: `Metadaten als "${baseName}.metadata.json" exportiert.` });
  };

  const handleExportCover = () => {
    if (!coverArt?.dataUrl) return;
    const ext = coverArt.mimeType?.includes('png') ? 'png' : 'jpg';
    const baseName = fileInfo?.name ? fileInfo.name.replace(/\.[^.]+$/, '') : 'cover';
    const a = document.createElement('a');
    a.href = coverArt.dataUrl;
    a.download = `${baseName}_cover.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg({ type: 'success', text: `Cover-Bild als "${baseName}_cover.${ext}" heruntergeladen.` });
  };

  const updateTag = (key, value) => {
    setTags((prev) => ({ ...prev, [key]: value }));
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6 select-text">
      {/* Header / Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) loadAudioFile(file);
        }}
        className={`rounded-xl border-2 border-dashed p-5 transition-all flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-ide-border bg-ide-panel/60 hover:border-amber-500/50'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <FileAudio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Music Metadata Editor</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                ID3v2.3 • Cover Art
              </span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {fileInfo
                ? `${fileInfo.name} (${formatSize(fileInfo.size)})`
                : 'MP3, FLAC, WAV, OGG oder M4A hierher ziehen oder Datei auswählen'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadAudioFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Audiodatei laden</span>
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {statusMsg && (
        <div
          className={`rounded-lg px-4 py-2.5 text-xs flex items-center gap-2 border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : statusMsg.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Cover Art & Audio Preview */}
        <div className="space-y-4">
          <div className="rounded-xl border border-ide-border bg-ide-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                Cover-Bild (Artwork)
              </span>
              {coverArt && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCover}
                    className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverArt(null)}
                    className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Entfernen
                  </button>
                </div>
              )}
            </div>

            <div className="aspect-square w-full rounded-lg border border-ide-border bg-ide-bg overflow-hidden flex items-center justify-center relative group">
              {coverArt?.dataUrl ? (
                <img
                  src={coverArt.dataUrl}
                  alt="Cover Art"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4 text-gray-500 space-y-2">
                  <Music className="w-10 h-10 mx-auto opacity-40" />
                  <p className="text-xs">Kein Cover-Bild vorhanden</p>
                </div>
              )}
            </div>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-200 font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>{coverArt ? 'Cover-Bild ändern' : 'Cover-Bild hochladen'}</span>
            </button>
          </div>

          {/* Audio Player */}
          {audioUrl && (
            <div className="rounded-xl border border-ide-border bg-ide-panel p-4 space-y-2">
              <span className="text-xs font-semibold text-gray-200 block">Vorschau</span>
              <audio src={audioUrl} controls className="w-full h-9" />
            </div>
          )}
        </div>

        {/* Right Column: All Metadata Fields */}
        <div className="lg:col-span-2 rounded-xl border border-ide-border bg-ide-panel p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-ide-border pb-3">
            <span className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-amber-400" />
              Metadaten-Felder
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-2.5 py-1 rounded-md bg-ide-subpanel hover:bg-ide-card border border-ide-border text-[11px] text-amber-300 flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                JSON Export
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={!fileInfo}
                className="px-2.5 py-1 rounded-md bg-ide-subpanel hover:bg-ide-card border border-ide-border text-[11px] text-gray-300 disabled:opacity-40 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Zurücksetzen
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-2.5 py-1 rounded-md bg-ide-subpanel hover:bg-ide-card border border-ide-border text-[11px] text-gray-300 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Leeren
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'title', label: 'Titel (Title)', placeholder: 'Songtitel' },
              { key: 'artist', label: 'Künstler (Artist)', placeholder: 'Interpret' },
              { key: 'album', label: 'Album', placeholder: 'Albumname' },
              { key: 'albumArtist', label: 'Album-Künstler', placeholder: 'Album Artist' },
              { key: 'year', label: 'Jahr (Year)', placeholder: '2026' },
              { key: 'genre', label: 'Genre', placeholder: 'Electronic, Pop, Rock...' },
              { key: 'track', label: 'Track-Nr.', placeholder: '1/12' },
              { key: 'disc', label: 'Disc-Nr.', placeholder: '1/1' },
              { key: 'bpm', label: 'BPM', placeholder: '128' },
              { key: 'key', label: 'Tonart (Key)', placeholder: 'Am, C#m...' },
              { key: 'composer', label: 'Komponist', placeholder: 'Composer' },
              { key: 'publisher', label: 'Label / Publisher', placeholder: 'Record Label' },
              { key: 'copyright', label: 'Copyright', placeholder: '© 2026' },
              { key: 'isrc', label: 'ISRC', placeholder: 'DE-ABC-26-00001' }
            ].map(({ key, label, placeholder }) => (
              <div key={key} className="space-y-1">
                <label className="text-[11px] font-medium text-gray-400 block">{label}</label>
                <input
                  type="text"
                  value={tags[key] || ''}
                  onChange={(e) => updateTag(key, e.target.value)}
                  placeholder={placeholder}
                  className="w-full px-3 py-1.5 rounded-lg bg-ide-bg border border-ide-border text-xs text-white placeholder-gray-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-gray-400 block">Kommentar (Comment)</label>
            <input
              type="text"
              value={tags.comment || ''}
              onChange={(e) => updateTag('comment', e.target.value)}
              placeholder="Notizen oder Kommentar..."
              className="w-full px-3 py-1.5 rounded-lg bg-ide-bg border border-ide-border text-xs text-white placeholder-gray-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-gray-400 block">Songtext (Lyrics)</label>
            <textarea
              rows={4}
              value={tags.lyrics || ''}
              onChange={(e) => updateTag('lyrics', e.target.value)}
              placeholder="Lyrics hier eingeben..."
              className="w-full px-3 py-2 rounded-lg bg-ide-bg border border-ide-border text-xs text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 resize-y"
            />
          </div>

          {/* Export Options & Save Button */}
          <div className="pt-3 border-t border-ide-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="px-3 py-2 rounded-lg bg-ide-bg border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500"
                title="Export-Format"
              >
                <option value="original">Original (ohne Re-Encoding)</option>
                <option value="mp3-320">MP3 (320 kbps CBR)</option>
                <option value="wav-24bit">WAV (Signed 24-bit PCM)</option>
              </select>

              {exportFormat !== 'original' && (
                <select
                  value={exportSampleRate}
                  onChange={(e) => setExportSampleRate(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg bg-ide-bg border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500"
                  title="Abtastrate (Sample Rate)"
                >
                  <option value={44100}>44100 Hz</option>
                  <option value={48000}>48000 Hz</option>
                  <option value={96000}>96000 Hz</option>
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveAndDownload}
              disabled={!fileInfo || isExporting || (exportFormat === 'original' && !fileInfo.writable)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-bold text-xs shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Exportiere...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>
                    {exportFormat === 'mp3-320'
                      ? `Als MP3 (320 kbps / ${exportSampleRate} Hz) exportieren`
                      : exportFormat === 'wav-24bit'
                      ? `Als WAV (24-bit PCM / ${exportSampleRate} Hz) exportieren`
                      : `Metadaten & Bild speichern (${fileInfo?.format === 'wav' ? 'WAV' : 'MP3'} Download)`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
