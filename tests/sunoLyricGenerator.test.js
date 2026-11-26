import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SUNO_ALL_TAGS,
  SUNO_MAIN_CATEGORIES,
  SONG_STRUCTURE_PRESETS,
  GENRE_SUGGESTIONS,
  MOOD_SUGGESTIONS,
  LANGUAGE_SUGGESTIONS,
  LYRIC_TEMPLATES
} from '../src/utils/sunoTags.js';

import {
  buildLyricSystemPrompt,
  buildLyricUserPrompt,
  parseLyricGeneration,
  extractTagsFromLyrics,
  formatLyricsForExport
} from '../src/utils/sunoLyricService.js';

test('Suno AI Lyric Generator & Complete Tags Catalog (musci.io)', async (t) => {

  await t.test('sunoTags - complete catalog of 322 tags across 6 categories from musci.io', () => {
    assert.ok(SUNO_ALL_TAGS.length >= 300, `Sollte alle Tags von musci.io enthalten, erhalten: ${SUNO_ALL_TAGS.length}`);
    
    // Check 6 main categories as on musci.io
    const categoryKeys = Object.keys(SUNO_MAIN_CATEGORIES);
    assert.ok(categoryKeys.includes('structure'), 'Sollte structure enthalten');
    assert.ok(categoryKeys.includes('vocals'), 'Sollte vocals enthalten');
    assert.ok(categoryKeys.includes('instruments'), 'Sollte instruments enthalten');
    assert.ok(categoryKeys.includes('mood_energy'), 'Sollte mood_energy enthalten');
    assert.ok(categoryKeys.includes('genre_style'), 'Sollte genre_style enthalten');
    assert.ok(categoryKeys.includes('sound_effects'), 'Sollte sound_effects enthalten');

    // Verify key tags from musci.io/blog/suno-tags
    const tagStrings = SUNO_ALL_TAGS.map(t => t.tag);
    // Structure
    assert.ok(tagStrings.includes('[Intro]'));
    assert.ok(tagStrings.includes('[Verse]'));
    assert.ok(tagStrings.includes('[Chorus]'));
    assert.ok(tagStrings.includes('[Bridge]'));
    assert.ok(tagStrings.includes('[Outro]'));
    assert.ok(tagStrings.includes('[Drop]'));
    assert.ok(tagStrings.includes('[Solo]'));
    // Vocals
    assert.ok(tagStrings.includes('[Belting]'));
    assert.ok(tagStrings.includes('[Falsetto]'));
    assert.ok(tagStrings.includes('[Whisper]'));
    assert.ok(tagStrings.includes('[Growl]'));
    assert.ok(tagStrings.includes('[AutoTune]'));
    assert.ok(tagStrings.includes('[Harmonies]'));
    // Instruments
    assert.ok(tagStrings.includes('[Piano]'));
    assert.ok(tagStrings.includes('[Electric Guitar]'));
    assert.ok(tagStrings.includes('[808s]'));
    assert.ok(tagStrings.includes('[Synth]'));
    assert.ok(tagStrings.includes('[Full Orchestra]'));
    // Mood & Energy
    assert.ok(tagStrings.includes('[Uplifting]'));
    assert.ok(tagStrings.includes('[High Energy]'));
    assert.ok(tagStrings.includes('[Lo-fi]'));
    // Sound effects
    assert.ok(tagStrings.includes('[Rain]'));
    assert.ok(tagStrings.includes('[Applause]'));
    assert.ok(tagStrings.includes('[Record Scratch]'));
    assert.ok(tagStrings.includes('[Silence]'));

    // Check presets & suggestions
    assert.ok(SONG_STRUCTURE_PRESETS.length >= 4);
    assert.ok(GENRE_SUGGESTIONS.length >= 10);
    assert.ok(MOOD_SUGGESTIONS.length >= 8);
    assert.ok(LANGUAGE_SUGGESTIONS.length >= 8);
    assert.ok(LYRIC_TEMPLATES.length >= 4);
  });

  await t.test('buildLyricUserPrompt - supports auto tag mode and manual tag mode', () => {
    // 1. Auto mode
    const autoPrompt = buildLyricUserPrompt({
      prompt: 'Song über die Nacht',
      genre: 'Custom Dark Wave EBM',
      mood: 'Dunkel & Tanzbar',
      language: 'Deutsch & Englisch',
      structure: '[Intro] -> [Verse 1] -> [Chorus] -> [Outro]',
      tagSelectionMode: 'auto'
    });
    assert.ok(autoPrompt.includes('AUTOMATIC TAG SELECTION') || autoPrompt.includes('AUTOMATISCHE TAG-WAHL'));
    assert.ok(autoPrompt.includes('Custom Dark Wave EBM'));
    assert.ok(autoPrompt.includes('Dunkel & Tanzbar'));
    assert.ok(autoPrompt.includes('[Intro] -> [Verse 1] -> [Chorus] -> [Outro]'));

    // 2. Manual mode
    const manualPrompt = buildLyricUserPrompt({
      prompt: 'Song über die Nacht',
      genre: 'Trap',
      mood: 'Düster',
      language: 'Deutsch',
      structure: '[Intro] -> [Hook] -> [Verse 1] -> [Hook] -> [Outro]',
      tagSelectionMode: 'manual',
      selectedTags: ['[808s]', '[AutoTune]', '[Drop]']
    });
    assert.ok(manualPrompt.includes('MANUAL TAG SPECIFICATION') || manualPrompt.includes('MANUELLE TAG-VORGABE'));
    assert.ok(manualPrompt.includes('[808s], [AutoTune], [Drop]'));
  });

  await t.test('parseLyricGeneration - correctly handles result object from streamChatCompletion (prevent disappearing lyrics)', () => {
    const rawAiOutput = `
===TITLE===
Neon Horizon

===SUNO_STYLE===
Synthwave, 120 BPM, Melancholic retro synths, 80s gated drums, emotional male vocals

===LYRICS===
[Intro | Atmospheric Synth Pads]
(Instrumental build up)

[Verse 1 | Intimate Vocal]
Rain is falling on the avenue
Shadows fading in the evening blue

[Chorus | Anthemic | Vocal Harmonies]
We are running to the neon horizon
Where the digital skyline is rising

[Solo | Synth Lead]

[Outro | Fade Out]
Into the night...
===END===
`;

    // Test with object payload (which streamChatCompletion returns!)
    const objectResult = {
      content: rawAiOutput,
      toString() { return this.content; }
    };

    const parsedFromObj = parseLyricGeneration(objectResult);
    assert.equal(parsedFromObj.title, 'Neon Horizon');
    assert.ok(parsedFromObj.lyrics.includes('We are running to the neon horizon'));
    assert.ok(parsedFromObj.lyrics.includes('[Verse 1 | Intimate Vocal]'));
    assert.ok(parsedFromObj.tagsDetected.includes('[Intro | Atmospheric Synth Pads]'));
    assert.ok(parsedFromObj.tagsDetected.includes('[Chorus | Anthemic | Vocal Harmonies]'));
  });

  await t.test('extractTagsFromLyrics - finds single and stacked tags accurately', () => {
    const lyrics = `
[Intro]
[Verse 1 | Raspy Lead Vocal | Acoustic Guitar]
Walking down the street
[Chorus | Anthemic | Stacked Harmonies]
Singing loud and clear
[808s]
[Outro | Fade Out]
`;

    const tags = extractTagsFromLyrics(lyrics);
    assert.equal(tags.length, 5);
    assert.equal(tags[0], '[Intro]');
    assert.equal(tags[1], '[Verse 1 | Raspy Lead Vocal | Acoustic Guitar]');
    assert.equal(tags[2], '[Chorus | Anthemic | Stacked Harmonies]');
    assert.equal(tags[3], '[808s]');
    assert.equal(tags[4], '[Outro | Fade Out]');
  });

  await t.test('formatLyricsForExport - compiles formatted export text', () => {
    const exported = formatLyricsForExport(
      'Neon Dreams',
      'Synthwave, 120 BPM',
      '[Verse 1]\nCity lights shine'
    );
    assert.ok(exported.includes('Title: Neon Dreams'));
    assert.ok(exported.includes('Suno Style: Synthwave, 120 BPM'));
    assert.ok(exported.includes('[Verse 1]'));
  });
});
