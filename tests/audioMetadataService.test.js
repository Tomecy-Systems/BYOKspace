import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAudioMetadata,
  writeId3v2ToMp3
} from '../src/utils/audioMetadataService.js';

test('audioMetadataService - writes and reads ID3v2.3 tags and APIC cover art', () => {
  // Fake minimal MP3 audio payload (sync word 0xFF 0xFB)
  const fakeAudio = new Uint8Array([0xff, 0xfb, 0x90, 0x64, 0x01, 0x02, 0x03, 0x04]);
  const fakeCoverBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const tagsToWrite = {
    title: 'Neon Nights',
    artist: 'Byokspace Synth',
    album: 'VibeCoding Vol. 1',
    albumArtist: 'Various Artists',
    year: '2026',
    track: '1/10',
    disc: '1/1',
    genre: 'Synthwave',
    bpm: '124',
    key: 'Am',
    composer: 'AI Composer',
    publisher: 'Byokspace Records',
    copyright: '© 2026',
    isrc: 'DEABC2600001',
    comment: 'Mastered for testing',
    lyrics: 'Line 1\nLine 2'
  };

  const mp3WithTags = writeId3v2ToMp3(fakeAudio.buffer, tagsToWrite, {
    mimeType: 'image/png',
    pictureType: 3,
    data: fakeCoverBytes
  });

  const parsed = parseAudioMetadata(mp3WithTags.buffer, 'test.mp3', 'audio/mpeg');

  assert.equal(parsed.format, 'mp3');
  assert.equal(parsed.writable, true);
  assert.equal(parsed.hasId3v2, true);
  assert.equal(parsed.id3Version, '2.3.0');
  assert.equal(parsed.tags.title, 'Neon Nights');
  assert.equal(parsed.tags.artist, 'Byokspace Synth');
  assert.equal(parsed.tags.album, 'VibeCoding Vol. 1');
  assert.equal(parsed.tags.albumArtist, 'Various Artists');
  assert.equal(parsed.tags.year, '2026');
  assert.equal(parsed.tags.track, '1/10');
  assert.equal(parsed.tags.disc, '1/1');
  assert.equal(parsed.tags.genre, 'Synthwave');
  assert.equal(parsed.tags.bpm, '124');
  assert.equal(parsed.tags.key, 'Am');
  assert.equal(parsed.tags.composer, 'AI Composer');
  assert.equal(parsed.tags.publisher, 'Byokspace Records');
  assert.equal(parsed.tags.copyright, '© 2026');
  assert.equal(parsed.tags.isrc, 'DEABC2600001');
  assert.equal(parsed.tags.comment, 'Mastered for testing');
  assert.equal(parsed.tags.lyrics, 'Line 1\nLine 2');

  assert.ok(parsed.coverArt);
  assert.equal(parsed.coverArt.mimeType, 'image/png');
  assert.deepEqual(Array.from(parsed.coverArt.data), Array.from(fakeCoverBytes));
  assert.ok(parsed.coverArt.dataUrl.startsWith('data:image/png;base64,'));

  // Verify audio payload is preserved at the end
  const tail = mp3WithTags.subarray(mp3WithTags.length - fakeAudio.length);
  assert.deepEqual(Array.from(tail), Array.from(fakeAudio));
});

test('audioMetadataService - overwrites existing ID3v2 tags cleanly', () => {
  const fakeAudio = new Uint8Array([0xff, 0xfb, 0x90, 0x64, 0xaa, 0xbb]);
  const first = writeId3v2ToMp3(fakeAudio.buffer, { title: 'Old Title', artist: 'Old Artist' }, null);
  const second = writeId3v2ToMp3(first.buffer, { title: 'New Title' }, null);

  const parsed = parseAudioMetadata(second.buffer, 'updated.mp3', 'audio/mpeg');
  assert.equal(parsed.tags.title, 'New Title');
  assert.equal(parsed.tags.artist, '');
  const tail = second.subarray(second.length - fakeAudio.length);
  assert.deepEqual(Array.from(tail), Array.from(fakeAudio));
});

import { writeWavMetadata } from '../src/utils/audioMetadataService.js';

test('audioMetadataService - writes and reads WAV RIFF INFO + embedded id3v2 + cover art', () => {
  // Minimal valid RIFF/WAVE header with a tiny data chunk
  const wavHeader = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, // RIFF
    0x10, 0x00, 0x00, 0x00, // size = 16
    0x57, 0x41, 0x56, 0x45, // WAVE
    0x64, 0x61, 0x74, 0x61, // data
    0x04, 0x00, 0x00, 0x00, // data size = 4
    0x01, 0x02, 0x03, 0x04
  ]);
  const fakeCover = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

  const updatedWav = writeWavMetadata(
    wavHeader.buffer,
    {
      title: 'You And I',
      artist: 'Tomecy',
      album: 'More Time',
      year: '2026',
      genre: 'Christmas House / Pop'
    },
    { mimeType: 'image/jpeg', pictureType: 3, data: fakeCover }
  );

  const parsed = parseAudioMetadata(updatedWav.buffer, 'Tomecy - You And I.wav', 'audio/wav');
  assert.equal(parsed.format, 'wav');
  assert.equal(parsed.writable, true);
  assert.equal(parsed.tags.title, 'You And I');
  assert.equal(parsed.tags.artist, 'Tomecy');
  assert.equal(parsed.tags.album, 'More Time');
  assert.equal(parsed.tags.year, '2026');
  assert.equal(parsed.tags.genre, 'Christmas House / Pop');
  assert.ok(parsed.coverArt);
  assert.deepEqual(Array.from(parsed.coverArt.data), Array.from(fakeCover));
});
