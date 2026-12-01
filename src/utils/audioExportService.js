/**
 * Audio Export Service
 * Decodes, resamples (via Web Audio API OfflineAudioContext), and encodes
 * audio to Signed 24-bit PCM WAV or 320 kbps MP3 (via lamejs).
 */
import lamejs from 'lamejs';

/**
 * Decode an audio ArrayBuffer and resample it to `targetSampleRate` (default 48000 Hz).
 */
export async function decodeAndResampleAudio(arrayBuffer, targetSampleRate = 48000) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API wird von diesem Browser nicht unterstützt.');
  }

  const ctx = new AudioCtx();
  let decoded;
  try {
    // Copy buffer because decodeAudioData detaches it
    const copy = arrayBuffer.slice(0);
    decoded = await ctx.decodeAudioData(copy);
  } finally {
    if (ctx.close) await ctx.close().catch(() => {});
  }

  if (decoded.sampleRate === targetSampleRate) {
    return decoded;
  }

  const targetLength = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
  const offlineCtx = new OfflineAudioContext(
    decoded.numberOfChannels,
    targetLength,
    targetSampleRate
  );
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);
  return await offlineCtx.startRendering();
}

/**
 * Encode an AudioBuffer (or { sampleRate, numberOfChannels, getChannelData })
 * into a Signed 24-bit Little-Endian PCM WAV Uint8Array.
 */
export function encodeWav24BitPcm(audioBuffer) {
  const numChannels = Math.min(audioBuffer.numberOfChannels, 2);
  const sampleRate = audioBuffer.sampleRate;
  const numSamples = audioBuffer.length;
  const bytesPerSample = 3; // 24-bit signed PCM
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // RIFF header
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  bytes.set([0x57, 0x41, 0x56, 0x45], 8); // "WAVE"

  // fmt subchunk
  bytes.set([0x66, 0x6d, 0x74, 0x20], 12); // "fmt "
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 24, true); // BitsPerSample = 24

  // data subchunk
  bytes.set([0x64, 0x61, 0x74, 0x61], 36); // "data"
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = channels[ch][i];
      if (sample > 1) sample = 1;
      else if (sample < -1) sample = -1;
      // Scale to signed 24-bit range [-8388608, 8388607]
      const int24 = sample < 0 ? Math.round(sample * 8388608) : Math.round(sample * 8388607);
      const clamped = Math.max(-8388608, Math.min(8388607, int24));
      bytes[offset++] = clamped & 0xff;
      bytes[offset++] = (clamped >> 8) & 0xff;
      bytes[offset++] = (clamped >> 16) & 0xff;
    }
  }

  return bytes;
}

function floatToInt16(float32Array) {
  const int16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    let s = float32Array[i];
    if (s > 1) s = 1;
    else if (s < -1) s = -1;
    int16[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
  }
  return int16;
}

/**
 * Encode an AudioBuffer into an MP3 Uint8Array at `kbps` (default 320 kbps).
 */
export function encodeMp3(audioBuffer, kbps = 320) {
  const numChannels = Math.min(audioBuffer.numberOfChannels, 2);
  const sampleRate = audioBuffer.sampleRate;
  const Mp3Encoder = lamejs.Mp3Encoder || lamejs.default?.Mp3Encoder;
  if (!Mp3Encoder) {
    throw new Error('MP3-Encoder (lamejs) konnte nicht initialisiert werden.');
  }

  const encoder = new Mp3Encoder(numChannels, sampleRate, kbps);
  const left = floatToInt16(audioBuffer.getChannelData(0));
  const right = numChannels > 1 ? floatToInt16(audioBuffer.getChannelData(1)) : null;

  const mp3Chunks = [];
  const blockSize = 1152;

  for (let i = 0; i < left.length; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const mp3buf = right
      ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
      : encoder.encodeBuffer(leftChunk);
    if (mp3buf.length > 0) {
      mp3Chunks.push(new Uint8Array(mp3buf));
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Chunks.push(new Uint8Array(endBuf));
  }

  const totalLen = mp3Chunks.reduce((sum, c) => sum + c.length, 0);
  const result = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of mp3Chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
