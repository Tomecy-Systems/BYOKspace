/**
 * sunoLyricService.js - Generator- & Parser-Service für Suno AI Songtexte
 * Basiert auf https://musci.io/blog/suno-tags
 */

import { streamChatCompletion } from './api.js';
import { SUNO_ALL_TAGS, SONG_STRUCTURE_PRESETS } from './sunoTags.js';
import { t as i18nT } from '../i18n/index.js';

/**
 * Erstellt den spezialisierten System-Prompt für den Suno Lyric Generator
 */
export function buildLyricSystemPrompt() {
  return i18nT('services.sunoLyric.systemPrompt');
}

/**
 * Baut den Anwender-Prompt zusammen
 */
export function buildLyricUserPrompt({
  prompt,
  genre = 'Synthwave',
  mood = 'Melancholisch',
  language = 'Deutsch',
  structure = '',
  tagSelectionMode = 'auto', // 'auto' | 'manual'
  selectedTags = [],
  enableStacking = true,
  notes = ''
}) {
  const structureDesc = structure && structure.trim()
    ? structure.trim()
    : '[Intro] -> [Verse 1] -> [Pre-Chorus] -> [Chorus] -> [Verse 2] -> [Solo] -> [Bridge] -> [Chorus] -> [Outro]';

  let tagInstruction = '';
  if (tagSelectionMode === 'manual' && Array.isArray(selectedTags) && selectedTags.length > 0) {
    tagInstruction = i18nT('services.sunoLyric.tagManual', { tags: selectedTags.join(', ') });
  } else {
    tagInstruction = i18nT('services.sunoLyric.tagAuto');
  }

  const stackingInstruction = enableStacking
    ? `\nVerwende Tag-Stacking mit dem Pipe-Symbol (|), um Struktur, Gesangsart und Instrumentierung harmonisch zu verbinden (z. B. [Chorus | Belting | Vocal Harmonies]).`
    : `\nVerwende einfache Metatags ohne Pipe-Stacking (z. B. [Chorus], [Verse 1]).`;

  return `Schreibe einen erstklassigen Songtext für Suno AI mit folgenden Parametern:

1. THEMA, STORY & BESCHREIBUNG:
${prompt.trim()}

2. MUSIKGENRE / STIL (Frei gewählt):
${genre.trim()}

3. ATMOSPHÄRE & STIMMUNG:
${mood.trim()}

4. SPRACHE DES SONGTEXTS:
${language.trim()}

5. GEWÜNSCHTE SONG-STRUKTUR:
${structureDesc}
${tagInstruction}
${stackingInstruction}
${notes && notes.trim() ? `\nZusätzliche Wünsche & Regieanweisungen:\n${notes.trim()}` : ''}

Erstelle nun den Songtitel, den passenden Suno-Style-Prompt und den kompletten Songtext mit allen Suno-Metatags im vorgegebenen Format (===TITLE===, ===SUNO_STYLE===, ===LYRICS===, ===END===).`;
}

/**
 * Parst die vom LLM generierte Antwort robust in strukturierte Felder
 */
export function parseLyricGeneration(rawInput = '') {
  let rawText = rawInput;
  if (rawInput && typeof rawInput === 'object') {
    rawText = rawInput.content || rawInput.text || rawInput.message || (typeof rawInput.toString === 'function' ? rawInput.toString() : '');
  }

  if (!rawText || typeof rawText !== 'string') {
    return {
      title: '',
      stylePrompt: '',
      lyrics: '',
      tagsDetected: [],
      rawText: ''
    };
  }

  const cleaned = rawText.trim();

  let title = '';
  let stylePrompt = '';
  let lyrics = '';

  // Suche nach ===TITLE===, ===SUNO_STYLE===, ===LYRICS===
  const titleMatch = cleaned.match(/===TITLE===\s*([\s\S]*?)(?====SUNO_STYLE===|===LYRICS===|$)/i);
  const styleMatch = cleaned.match(/===SUNO_STYLE===\s*([\s\S]*?)(?====LYRICS===|===END===|$)/i);
  const lyricsMatch = cleaned.match(/===LYRICS===\s*([\s\S]*?)(?====END===|$)/i);

  if (titleMatch && titleMatch[1]) {
    title = titleMatch[1].trim().replace(/^["']|["']$/g, '');
  }

  if (styleMatch && styleMatch[1]) {
    stylePrompt = styleMatch[1].trim();
  }

  if (lyricsMatch && lyricsMatch[1]) {
    lyrics = lyricsMatch[1].trim();
  } else if (!titleMatch && !styleMatch) {
    // Fallback: Wenn das Modell keine expliziten Trenn-Tokens ausgegeben hat
    const lines = cleaned.split('\n');
    const firstLine = lines[0]?.trim() || '';
    if (firstLine.toLowerCase().startsWith('title:') || firstLine.toLowerCase().startsWith('titel:') || firstLine.startsWith('# ')) {
      title = firstLine.replace(/^(?:title|titel):|#+/i, '').trim().replace(/^["']|["']$/g, '');
      lyrics = lines.slice(1).join('\n').trim();
    } else {
      title = 'Suno Generated Song';
      lyrics = cleaned;
    }
  } else if (titleMatch || styleMatch) {
    // Falls ===LYRICS=== noch während des Streamings nicht komplett oder leicht verschoben ist
    const afterStyle = cleaned.split(/===LYRICS===/i)[1];
    if (afterStyle) {
      lyrics = afterStyle.replace(/===END===/gi, '').trim();
    }
  }

  lyrics = lyrics.replace(/===END===/gi, '').trim();

  // Falls lyrics leer ist, aber cleaned Text da ist
  if (!lyrics && cleaned) {
    // Eventuell streamt der Text gerade noch vor dem ===LYRICS=== Block
    if (!titleMatch && !styleMatch) {
      lyrics = cleaned;
    }
  }

  const tagsDetected = extractTagsFromLyrics(lyrics || cleaned);

  return {
    title: title || 'Neuer Suno Song',
    stylePrompt: stylePrompt || '',
    lyrics: lyrics,
    tagsDetected,
    rawText: cleaned
  };
}

/**
 * Sucht alle eckigen Klammern [ ... ] im Songtext heraus
 */
export function extractTagsFromLyrics(lyrics = '') {
  if (!lyrics || typeof lyrics !== 'string') return [];
  const matches = lyrics.match(/\[[^\]\n]+\]/g);
  if (!matches) return [];
  const unique = [];
  matches.forEach(m => {
    const trimmed = m.trim();
    if (!unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  });
  return unique;
}

/**
 * Führt die Streaming-Generierung des Songtexts mit dem ausgewählten Modell aus
 */
export async function streamGenerateSunoLyrics({
  endpoint,
  apiKey,
  model,
  promptOptions,
  onDelta,
  signal
}) {
  const sysPrompt = buildLyricSystemPrompt();
  const userPrompt = buildLyricUserPrompt(promptOptions);

  const messages = [
    { role: 'user', content: userPrompt }
  ];

  let accumulated = '';

  const res = await streamChatCompletion({
    messages,
    endpoint,
    apiKey,
    model,
    sysPrompt,
    signal,
    onDelta: (fullText, delta) => {
      accumulated = typeof fullText === 'string' ? fullText : (fullText?.content || String(fullText));
      if (onDelta) {
        onDelta(parseLyricGeneration(accumulated), delta, accumulated);
      }
    }
  });

  // Sichere Extraktion des finalen Textes (egal ob String oder Objekt mit .content)
  const finalText = (res && typeof res === 'object' ? (res.content || res.text || String(res)) : res) || accumulated;
  return parseLyricGeneration(finalText);
}

/**
 * Hilfsfunktion zum Kopieren / Exportieren der fertigen Suno-Lyrics
 */
export function formatLyricsForExport(title, stylePrompt, lyrics) {
  const parts = [];
  if (title) parts.push(`Title: ${title}`);
  if (stylePrompt) parts.push(`Suno Style: ${stylePrompt}`);
  if (parts.length > 0) parts.push('------------------------\n');
  parts.push(lyrics || '');
  return parts.join('\n');
}

