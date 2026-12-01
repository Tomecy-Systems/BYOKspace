import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeWav24BitPcm } from '../src/utils/audioExportService.js';
import { writeWavMetadata, parseAudioMetadata } from '../src/utils/audioMetadataService.js';

test('audioExportService - encodeWav24BitPcm creates valid 48kHz Signed 24-bit PCM WAV', () => {
  const sampleRate = 48000;
  const length = 100;
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  left[0] = 0.5;
  right[0] = -0.5;

  const mockBuffer = {
    sampleRate,
    numberOfChannels: 2,
    length,
    getChannelData: (ch) => (ch === 0 ? left : right)
  };

  const wavBytes = encodeWav24BitPcm(mockBuffer);
  const view = new DataView(wavBytes.buffer);

  // RIFF + WAVE
  assert.equal(String.fromCharCode(...wavBytes.subarray(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wavBytes.subarray(8, 12)), 'WAVE');
  // fmt chunk: PCM (1), 2 channels, 48000 Hz, 24-bit
  assert.equal(view.getUint16(20, true), 1);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getUint16(32, true), 6); // blockAlign = 2 * 3
  assert.equal(view.getUint16(34, true), 24); // bitsPerSample = 24
  // data chunk size = 100 * 2 * 3 = 600 bytes
  assert.equal(view.getUint32(40, true), 600);
  assert.equal(wavBytes.length, 44 + 600);

  // Verify metadata embedding preserves 24-bit WAV
  const taggedWav = writeWavMetadata(wavBytes.buffer, { title: '24-Bit Master', artist: 'Tomecy' }, null);
  const parsed = parseAudioMetadata(taggedWav.buffer, 'master.wav', 'audio/wav');
  assert.equal(parsed.tags.title, '24-Bit Master');
  assert.equal(parsed.tags.artist, 'Tomecy');
});
