/**
 * Audio Metadata Service
 * Pure-JS binary parser and writer for ID3v2 (MP3) and reader for ID3v1 / FLAC.
 * Supports reading and writing all standard tags + embedded cover art (APIC).
 */

export const EMPTY_TAGS = {
  title: '',
  artist: '',
  album: '',
  albumArtist: '',
  year: '',
  track: '',
  disc: '',
  genre: '',
  composer: '',
  publisher: '',
  copyright: '',
  bpm: '',
  key: '',
  isrc: '',
  comment: '',
  lyrics: ''
};

const FRAME_TO_TAG = {
  TIT2: 'title',
  TPE1: 'artist',
  TALB: 'album',
  TPE2: 'albumArtist',
  TYER: 'year',
  TDRC: 'year',
  TRCK: 'track',
  TPOS: 'disc',
  TCON: 'genre',
  TCOM: 'composer',
  TPUB: 'publisher',
  TCOP: 'copyright',
  TBPM: 'bpm',
  TKEY: 'key',
  TSRC: 'isrc'
};

const TAG_TO_FRAME = {
  title: 'TIT2',
  artist: 'TPE1',
  album: 'TALB',
  albumArtist: 'TPE2',
  year: 'TYER',
  track: 'TRCK',
  disc: 'TPOS',
  genre: 'TCON',
  composer: 'TCOM',
  publisher: 'TPUB',
  copyright: 'TCOP',
  bpm: 'TBPM',
  key: 'TKEY',
  isrc: 'TSRC'
};

// ID3v1 genres (first 80 standard genres)
const ID3V1_GENRES = [
  'Blues', 'Classic Rock', 'Country', 'Dance', 'Disco', 'Funk', 'Grunge', 'Hip-Hop',
  'Jazz', 'Metal', 'New Age', 'Oldies', 'Other', 'Pop', 'R&B', 'Rap', 'Reggae',
  'Rock', 'Techno', 'Industrial', 'Alternative', 'Ska', 'Death Metal', 'Pranks',
  'Soundtrack', 'Euro-Techno', 'Ambient', 'Trip-Hop', 'Vocal', 'Jazz+Funk', 'Fusion',
  'Trance', 'Classical', 'Instrumental', 'Acid', 'House', 'Game', 'Sound Clip',
  'Gospel', 'Noise', 'AlternRock', 'Bass', 'Soul', 'Punk', 'Space', 'Meditative',
  'Instrumental Pop', 'Instrumental Rock', 'Ethnic', 'Gothic', 'Darkwave',
  'Techno-Industrial', 'Electronic', 'Pop-Folk', 'Eurodance', 'Dream', 'Southern Rock',
  'Comedy', 'Cult', 'Gangsta', 'Top 40', 'Christian Rap', 'Pop/Funk', 'Jungle',
  'Native American', 'Cabaret', 'New Wave', 'Psychadelic', 'Rave', 'Showtunes',
  'Trailer', 'Lo-Fi', 'Tribal', 'Acid Punk', 'Acid Jazz', 'Polka', 'Retro',
  'Musical', 'Rock & Roll', 'Hard Rock'
];

function readSyncsafeInt(bytes, offset) {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function writeSyncsafeInt(value) {
  return [
    (value >> 21) & 0x7f,
    (value >> 14) & 0x7f,
    (value >> 7) & 0x7f,
    value & 0x7f
  ];
}

function readUint32BE(bytes, offset) {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>> 0
  );
}

function readUint32LE(bytes, offset) {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>> 0
  );
}

function writeUint32LE(value) {
  return [
    value & 0xff,
    (value >> 8) & 0xff,
    (value >> 16) & 0xff,
    (value >> 24) & 0xff
  ];
}

function writeUint32BE(value) {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  ];
}

function decodeText(bytes, encoding) {
  if (!bytes || bytes.length === 0) return '';
  try {
    if (encoding === 0) {
      // ISO-8859-1
      let str = '';
      for (let i = 0; i < bytes.length; i++) {
        if (bytes[i] === 0) break;
        str += String.fromCharCode(bytes[i]);
      }
      return str.trim();
    }
    if (encoding === 1) {
      // UTF-16 with BOM
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2)).replace(/\0+$/, '').trim();
      }
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2)).replace(/\0+$/, '').trim();
      }
      return new TextDecoder('utf-16le').decode(bytes).replace(/\0+$/, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes).replace(/\0+$/, '').trim();
    }
    // encoding === 3 -> UTF-8
    return new TextDecoder('utf-8').decode(bytes).replace(/\0+$/, '').trim();
  } catch {
    return '';
  }
}

function encodeUtf16LEWithBom(text) {
  const str = String(text || '');
  const out = new Uint8Array(2 + str.length * 2);
  out[0] = 0xff;
  out[1] = 0xfe;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    out[2 + i * 2] = code & 0xff;
    out[2 + i * 2 + 1] = (code >> 8) & 0xff;
  }
  return out;
}

function encodeAscii(text) {
  const str = String(text || '');
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

function uint8ToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

export function bytesToDataUrl(bytes, mimeType = 'image/jpeg') {
  if (!bytes || bytes.length === 0) return '';
  return `data:${mimeType};base64,${uint8ToBase64(bytes)}`;
}

export function dataUrlToBytes(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const base64 = match[2];
  if (typeof Buffer !== 'undefined') {
    return { mimeType, data: new Uint8Array(Buffer.from(base64, 'base64')) };
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { mimeType, data: bytes };
}

function findNullTerminator(bytes, start, isUtf16) {
  if (isUtf16) {
    for (let i = start; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
    }
    return bytes.length;
  }
  for (let i = start; i < bytes.length; i++) {
    if (bytes[i] === 0) return i;
  }
  return bytes.length;
}

function parseId3v1(bytes) {
  if (bytes.length < 128) return null;
  const start = bytes.length - 128;
  if (bytes[start] !== 0x54 || bytes[start + 1] !== 0x41 || bytes[start + 2] !== 0x47) {
    return null;
  }
  const tags = { ...EMPTY_TAGS };
  tags.title = decodeText(bytes.subarray(start + 3, start + 33), 0);
  tags.artist = decodeText(bytes.subarray(start + 33, start + 63), 0);
  tags.album = decodeText(bytes.subarray(start + 63, start + 93), 0);
  tags.year = decodeText(bytes.subarray(start + 93, start + 97), 0);
  const commentBytes = bytes.subarray(start + 97, start + 127);
  if (commentBytes[28] === 0 && commentBytes[29] !== 0) {
    tags.comment = decodeText(commentBytes.subarray(0, 28), 0);
    tags.track = String(commentBytes[29]);
  } else {
    tags.comment = decodeText(commentBytes, 0);
  }
  const genreIdx = bytes[start + 127];
  if (genreIdx < ID3V1_GENRES.length) {
    tags.genre = ID3V1_GENRES[genreIdx];
  }
  return tags;
}

function parseId3v2(bytes) {
  if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return null;
  }
  const majorVersion = bytes[3];
  const minorVersion = bytes[4];
  const tagSize = readSyncsafeInt(bytes, 6);
  const tagEnd = Math.min(10 + tagSize, bytes.length);

  const tags = { ...EMPTY_TAGS };
  let coverArt = null;
  let offset = 10;
  let rawFramesCount = 0;

  // Skip extended header if present (bit 6 of flags)
  if ((bytes[5] & 0x40) !== 0 && offset + 4 <= tagEnd) {
    const extSize = majorVersion === 4 ? readSyncsafeInt(bytes, offset) : readUint32BE(bytes, offset);
    offset += majorVersion === 4 ? extSize : extSize + 4;
  }

  while (offset + 10 <= tagEnd) {
    if (bytes[offset] === 0) break; // padding

    const frameId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const frameSize =
      majorVersion === 4
        ? readSyncsafeInt(bytes, offset + 4)
        : readUint32BE(bytes, offset + 4);

    if (frameSize <= 0 || offset + 10 + frameSize > tagEnd) break;

    const frameData = bytes.subarray(offset + 10, offset + 10 + frameSize);
    offset += 10 + frameSize;
    rawFramesCount++;

    if (FRAME_TO_TAG[frameId]) {
      const encoding = frameData[0];
      const text = decodeText(frameData.subarray(1), encoding);
      const tagKey = FRAME_TO_TAG[frameId];
      if (text && !tags[tagKey]) {
        tags[tagKey] = text;
      }
    } else if (frameId === 'COMM' || frameId === 'USLT') {
      const encoding = frameData[0];
      const isUtf16 = encoding === 1 || encoding === 2;
      // 1 byte encoding + 3 bytes language
      const descStart = 4;
      const descEnd = findNullTerminator(frameData, descStart, isUtf16);
      const textStart = descEnd + (isUtf16 ? 2 : 1);
      const text = decodeText(frameData.subarray(textStart), encoding);
      if (frameId === 'COMM' && text) tags.comment = text;
      if (frameId === 'USLT' && text) tags.lyrics = text;
    } else if (frameId === 'APIC' && !coverArt) {
      const encoding = frameData[0];
      const isUtf16 = encoding === 1 || encoding === 2;
      const mimeEnd = findNullTerminator(frameData, 1, false);
      const mimeType = decodeText(frameData.subarray(1, mimeEnd), 0) || 'image/jpeg';
      const pictureType = frameData[mimeEnd + 1] ?? 3;
      const descStart = mimeEnd + 2;
      const descEnd = findNullTerminator(frameData, descStart, isUtf16);
      const description = decodeText(frameData.subarray(descStart, descEnd), encoding);
      const imgStart = descEnd + (isUtf16 ? 2 : 1);
      const imgData = frameData.slice(imgStart);
      if (imgData.length > 0) {
        coverArt = {
          mimeType,
          pictureType,
          description,
          data: imgData,
          dataUrl: bytesToDataUrl(imgData, mimeType)
        };
      }
    }
  }

  return {
    id3Version: `2.${majorVersion}.${minorVersion}`,
    tagSize: 10 + tagSize,
    tags,
    coverArt,
    rawFramesCount
  };
}

function parseFlacMetadata(bytes) {
  if (
    bytes.length < 4 ||
    bytes[0] !== 0x66 ||
    bytes[1] !== 0x4c ||
    bytes[2] !== 0x61 ||
    bytes[3] !== 0x43
  ) {
    return null;
  }

  const tags = { ...EMPTY_TAGS };
  let coverArt = null;
  let offset = 4;
  let isLast = false;

  while (!isLast && offset + 4 <= bytes.length) {
    const header = bytes[offset];
    isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const blockLen =
      (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3];
    offset += 4;
    if (offset + blockLen > bytes.length) break;

    const block = bytes.subarray(offset, offset + blockLen);
    offset += blockLen;

    if (blockType === 4) {
      // VORBIS_COMMENT (little-endian lengths)
      let pos = 0;
      const readLE32 = (p) =>
        (block[p] | (block[p + 1] << 8) | (block[p + 2] << 16) | (block[p + 3] << 24)) >>> 0;
      if (pos + 4 <= block.length) {
        const vendorLen = readLE32(pos);
        pos += 4 + vendorLen;
        if (pos + 4 <= block.length) {
          const count = readLE32(pos);
          pos += 4;
          for (let i = 0; i < count && pos + 4 <= block.length; i++) {
            const len = readLE32(pos);
            pos += 4;
            if (pos + len > block.length) break;
            const entry = new TextDecoder('utf-8').decode(block.subarray(pos, pos + len));
            pos += len;
            const eqIdx = entry.indexOf('=');
            if (eqIdx > 0) {
              const key = entry.slice(0, eqIdx).toUpperCase();
              const val = entry.slice(eqIdx + 1);
              if (key === 'TITLE') tags.title = val;
              else if (key === 'ARTIST') tags.artist = val;
              else if (key === 'ALBUM') tags.album = val;
              else if (key === 'ALBUMARTIST') tags.albumArtist = val;
              else if (key === 'DATE' || key === 'YEAR') tags.year = val;
              else if (key === 'TRACKNUMBER') tags.track = val;
              else if (key === 'DISCNUMBER') tags.disc = val;
              else if (key === 'GENRE') tags.genre = val;
              else if (key === 'COMPOSER') tags.composer = val;
              else if (key === 'PUBLISHER' || key === 'ORGANIZATION') tags.publisher = val;
              else if (key === 'COPYRIGHT') tags.copyright = val;
              else if (key === 'BPM') tags.bpm = val;
              else if (key === 'ISRC') tags.isrc = val;
              else if (key === 'COMMENT' || key === 'DESCRIPTION') tags.comment = val;
              else if (key === 'LYRICS') tags.lyrics = val;
            }
          }
        }
      }
    } else if (blockType === 6 && !coverArt) {
      // PICTURE
      let pos = 0;
      if (pos + 32 <= block.length) {
        const pictureType = readUint32BE(block, pos);
        pos += 4;
        const mimeLen = readUint32BE(block, pos);
        pos += 4;
        const mimeType = new TextDecoder('ascii').decode(block.subarray(pos, pos + mimeLen)) || 'image/jpeg';
        pos += mimeLen;
        const descLen = readUint32BE(block, pos);
        pos += 4;
        const description = new TextDecoder('utf-8').decode(block.subarray(pos, pos + descLen));
        pos += descLen;
        pos += 16; // width, height, depth, colors
        const dataLen = readUint32BE(block, pos);
        pos += 4;
        const imgData = block.slice(pos, pos + dataLen);
        if (imgData.length > 0) {
          coverArt = {
            mimeType,
            pictureType,
            description,
            data: imgData,
            dataUrl: bytesToDataUrl(imgData, mimeType)
          };
        }
      }
    }
  }

  return { tags, coverArt };
}

const RIFF_INFO_TO_TAG = {
  INAM: 'title',
  IART: 'artist',
  IPRD: 'album',
  ICRD: 'year',
  IGNR: 'genre',
  ICMT: 'comment',
  ICOP: 'copyright',
  ITRK: 'track',
  IENG: 'composer',
  IPUB: 'publisher'
};

const TAG_TO_RIFF_INFO = {
  title: 'INAM',
  artist: 'IART',
  album: 'IPRD',
  year: 'ICRD',
  genre: 'IGNR',
  comment: 'ICMT',
  copyright: 'ICOP',
  track: 'ITRK',
  composer: 'IENG',
  publisher: 'IPUB'
};

function parseWavMetadata(bytes) {
  if (
    bytes.length < 12 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 || // RIFF
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x41 ||
    bytes[10] !== 0x56 ||
    bytes[11] !== 0x45 // WAVE
  ) {
    return null;
  }

  const tags = { ...EMPTY_TAGS };
  let coverArt = null;
  let id3Version = null;
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = readUint32LE(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(dataStart + chunkSize, bytes.length);

    if (chunkId === 'LIST' && dataStart + 4 <= dataEnd) {
      const listType = String.fromCharCode(
        bytes[dataStart],
        bytes[dataStart + 1],
        bytes[dataStart + 2],
        bytes[dataStart + 3]
      );
      if (listType === 'INFO') {
        let subOffset = dataStart + 4;
        while (subOffset + 8 <= dataEnd) {
          const subId = String.fromCharCode(
            bytes[subOffset],
            bytes[subOffset + 1],
            bytes[subOffset + 2],
            bytes[subOffset + 3]
          );
          const subSize = readUint32LE(bytes, subOffset + 4);
          const subDataStart = subOffset + 8;
          const subDataEnd = Math.min(subDataStart + subSize, dataEnd);
          const tagKey = RIFF_INFO_TO_TAG[subId];
          if (tagKey && subSize > 0) {
            const val = new TextDecoder('utf-8')
              .decode(bytes.subarray(subDataStart, subDataEnd))
              .replace(/\0+$/, '')
              .trim();
            if (val && !tags[tagKey]) {
              tags[tagKey] = val;
            }
          }
          subOffset = subDataStart + subSize + (subSize % 2);
        }
      }
    } else if (chunkId === 'id3 ' || chunkId === 'ID3 ') {
      const id3 = parseId3v2(bytes.subarray(dataStart, dataEnd));
      if (id3) {
        id3Version = id3.id3Version;
        for (const [k, v] of Object.entries(id3.tags)) {
          if (v) tags[k] = v;
        }
        if (id3.coverArt && !coverArt) {
          coverArt = id3.coverArt;
        }
      }
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  return { tags, coverArt, id3Version };
}

/**
 * Parse metadata from an audio file ArrayBuffer.
 */
export function parseAudioMetadata(arrayBuffer, fileName = '', mimeType = '') {
  const bytes = new Uint8Array(arrayBuffer);
  const ext = (fileName.split('.').pop() || '').toLowerCase();

  // Check ID3v2 (MP3)
  const id3v2 = parseId3v2(bytes);
  if (id3v2) {
    return {
      format: ext || 'mp3',
      writable: ext === 'mp3' || mimeType.includes('mpeg') || mimeType.includes('mp3'),
      hasId3v2: true,
      id3Version: id3v2.id3Version,
      tags: id3v2.tags,
      coverArt: id3v2.coverArt,
      rawFramesCount: id3v2.rawFramesCount
    };
  }

  // Check FLAC
  const flac = parseFlacMetadata(bytes);
  if (flac) {
    return {
      format: 'flac',
      writable: false,
      hasId3v2: false,
      id3Version: null,
      tags: flac.tags,
      coverArt: flac.coverArt,
      rawFramesCount: 0
    };
  }

  // Check WAV (RIFF / WAVE)
  const wav = parseWavMetadata(bytes);
  if (wav) {
    return {
      format: 'wav',
      writable: true,
      hasId3v2: Boolean(wav.id3Version),
      id3Version: wav.id3Version,
      tags: wav.tags,
      coverArt: wav.coverArt,
      rawFramesCount: 0
    };
  }

  // Fallback: ID3v1
  const id3v1 = parseId3v1(bytes);
  return {
    format: ext || (mimeType.split('/')[1] || 'audio'),
    writable: ext === 'mp3' || mimeType.includes('mpeg') || mimeType.includes('mp3'),
    hasId3v2: false,
    id3Version: null,
    tags: id3v1 || { ...EMPTY_TAGS },
    coverArt: null,
    rawFramesCount: 0
  };
}

function buildId3v2Frame(frameId, payload) {
  const header = new Uint8Array(10);
  for (let i = 0; i < 4; i++) {
    header[i] = frameId.charCodeAt(i);
  }
  const sizeBytes = writeUint32BE(payload.length);
  header.set(sizeBytes, 4);
  header[8] = 0;
  header[9] = 0;

  const frame = new Uint8Array(10 + payload.length);
  frame.set(header, 0);
  frame.set(payload, 10);
  return frame;
}

/**
 * Write ID3v2.3 tags and optional cover art into an MP3 ArrayBuffer.
 * Returns a new Uint8Array containing the updated MP3 file.
 */
export function writeId3v2ToMp3(arrayBuffer, tags = {}, coverArt = null) {
  const source = new Uint8Array(arrayBuffer);

  // Strip existing ID3v2 header if present
  let audioStart = 0;
  if (source.length >= 10 && source[0] === 0x49 && source[1] === 0x44 && source[2] === 0x33) {
    const existingSize = readSyncsafeInt(source, 6);
    audioStart = Math.min(10 + existingSize, source.length);
  }
  const audioData = source.subarray(audioStart);

  const frames = [];

  // Standard text frames
  for (const [tagKey, frameId] of Object.entries(TAG_TO_FRAME)) {
    const value = tags[tagKey];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      const encoded = encodeUtf16LEWithBom(String(value).trim());
      const payload = new Uint8Array(1 + encoded.length);
      payload[0] = 0x01; // UTF-16 with BOM
      payload.set(encoded, 1);
      frames.push(buildId3v2Frame(frameId, payload));
    }
  }

  // Comment (COMM) & Lyrics (USLT)
  for (const [tagKey, frameId] of [
    ['comment', 'COMM'],
    ['lyrics', 'USLT']
  ]) {
    const value = tags[tagKey];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      const encoded = encodeUtf16LEWithBom(String(value).trim());
      // 1 byte encoding (0x01) + 3 bytes lang ('eng') + 2 bytes empty desc (0x00, 0x00) + text
      const payload = new Uint8Array(6 + encoded.length);
      payload[0] = 0x01;
      payload[1] = 0x65; // 'e'
      payload[2] = 0x6e; // 'n'
      payload[3] = 0x67; // 'g'
      payload[4] = 0x00;
      payload[5] = 0x00;
      payload.set(encoded, 6);
      frames.push(buildId3v2Frame(frameId, payload));
    }
  }

  // Cover Art (APIC)
  if (coverArt && coverArt.data && coverArt.data.length > 0) {
    const mimeBytes = encodeAscii(coverArt.mimeType || 'image/jpeg');
    const picType = coverArt.pictureType ?? 3; // 3 = Front Cover
    const imgBytes = coverArt.data;
    // 1 byte encoding (0x00) + mime + 0x00 + 1 byte picType + 1 byte empty desc (0x00) + imgBytes
    const payload = new Uint8Array(1 + mimeBytes.length + 1 + 1 + 1 + imgBytes.length);
    let pos = 0;
    payload[pos++] = 0x00; // ISO-8859-1
    payload.set(mimeBytes, pos);
    pos += mimeBytes.length;
    payload[pos++] = 0x00;
    payload[pos++] = picType;
    payload[pos++] = 0x00; // empty description
    payload.set(imgBytes, pos);
    frames.push(buildId3v2Frame('APIC', payload));
  }

  const totalFramesSize = frames.reduce((sum, f) => sum + f.length, 0);
  const header = new Uint8Array(10);
  header[0] = 0x49; // 'I'
  header[1] = 0x44; // 'D'
  header[2] = 0x33; // '3'
  header[3] = 0x03; // ID3v2.3
  header[4] = 0x00;
  header[5] = 0x00;
  header.set(writeSyncsafeInt(totalFramesSize), 6);

  const result = new Uint8Array(10 + totalFramesSize + audioData.length);
  result.set(header, 0);
  let offset = 10;
  for (const f of frames) {
    result.set(f, offset);
    offset += f.length;
  }
  result.set(audioData, offset);
  return result;
}

function buildId3v2TagOnly(tags = {}, coverArt = null) {
  return writeId3v2ToMp3(new ArrayBuffer(0), tags, coverArt);
}

/**
 * Write RIFF LIST/INFO and embedded id3v2.3 chunk into a WAV ArrayBuffer.
 * Returns a new Uint8Array containing the updated WAV file.
 */
export function writeWavMetadata(arrayBuffer, tags = {}, coverArt = null) {
  const source = new Uint8Array(arrayBuffer);
  if (
    source.length < 12 ||
    source[0] !== 0x52 ||
    source[1] !== 0x49 ||
    source[2] !== 0x46 ||
    source[3] !== 0x46
  ) {
    return source;
  }

  // Keep all existing chunks except LIST(INFO) and id3 /ID3
  const keptChunks = [];
  let offset = 12;
  while (offset + 8 <= source.length) {
    const chunkId = String.fromCharCode(
      source[offset],
      source[offset + 1],
      source[offset + 2],
      source[offset + 3]
    );
    const chunkSize = readUint32LE(source, offset + 4);
    const totalChunkLen = 8 + chunkSize + (chunkSize % 2);
    const end = Math.min(offset + totalChunkLen, source.length);

    let skip = chunkId === 'id3 ' || chunkId === 'ID3 ';
    if (chunkId === 'LIST' && offset + 12 <= end) {
      const listType = String.fromCharCode(
        source[offset + 8],
        source[offset + 9],
        source[offset + 10],
        source[offset + 11]
      );
      if (listType === 'INFO') skip = true;
    }

    if (!skip) {
      keptChunks.push(source.subarray(offset, end));
    }
    offset += totalChunkLen;
  }

  // Build LIST/INFO subchunks
  const infoSubchunks = [];
  for (const [tagKey, infoId] of Object.entries(TAG_TO_RIFF_INFO)) {
    const val = tags[tagKey];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      const textBytes = new TextEncoder().encode(String(val).trim() + '\0');
      const paddedLen = textBytes.length + (textBytes.length % 2);
      const sub = new Uint8Array(8 + paddedLen);
      for (let i = 0; i < 4; i++) sub[i] = infoId.charCodeAt(i);
      sub.set(writeUint32LE(textBytes.length), 4);
      sub.set(textBytes, 8);
      infoSubchunks.push(sub);
    }
  }

  const newChunks = [...keptChunks];

  if (infoSubchunks.length > 0) {
    const infoPayloadSize = 4 + infoSubchunks.reduce((s, c) => s + c.length, 0);
    const listChunk = new Uint8Array(8 + infoPayloadSize);
    listChunk.set([0x4c, 0x49, 0x53, 0x54], 0); // LIST
    listChunk.set(writeUint32LE(infoPayloadSize), 4);
    listChunk.set([0x49, 0x4e, 0x46, 0x4f], 8); // INFO
    let pos = 12;
    for (const sub of infoSubchunks) {
      listChunk.set(sub, pos);
      pos += sub.length;
    }
    newChunks.push(listChunk);
  }

  // Build embedded 'id3 ' chunk (supports all fields + cover art)
  const id3Bytes = buildId3v2TagOnly(tags, coverArt);
  const id3PaddedLen = id3Bytes.length + (id3Bytes.length % 2);
  const id3Chunk = new Uint8Array(8 + id3PaddedLen);
  id3Chunk.set([0x69, 0x64, 0x33, 0x20], 0); // 'id3 '
  id3Chunk.set(writeUint32LE(id3Bytes.length), 4);
  id3Chunk.set(id3Bytes, 8);
  newChunks.push(id3Chunk);

  const totalBodySize = 4 + newChunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(8 + totalBodySize);
  result.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  result.set(writeUint32LE(totalBodySize), 4);
  result.set([0x57, 0x41, 0x56, 0x45], 8); // WAVE

  let outPos = 12;
  for (const chunk of newChunks) {
    result.set(chunk, outPos);
    outPos += chunk.length;
  }

  return result;
}
