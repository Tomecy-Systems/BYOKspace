import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  parsePathname,
  buildUrl,
  matchArea,
  matchTab,
  normalizeSlug,
  ROUTE_AREAS,
  AREA_ROUTE_CONFIG
} from '../src/utils/routes.js';

describe('Navigation Router & URL Path Routing', () => {

  test('User primary requirement: /Music/Music-Archive resolves correctly to music area and history tab', () => {
    const parsed = parsePathname('/Music/Music-Archive');
    assert.strictEqual(parsed.area, 'music');
    assert.strictEqual(parsed.tab, 'history');
    assert.strictEqual(parsed.canonicalUrl, '/Music/Music-Archive');
    assert.strictEqual(parsed.isValid, true);
  });

  test('Case-insensitivity and alias resolution for /Music routes', () => {
    // lowercase
    const p1 = parsePathname('/music/music-archive');
    assert.strictEqual(p1.area, 'music');
    assert.strictEqual(p1.tab, 'history');
    assert.strictEqual(p1.canonicalUrl, '/Music/Music-Archive');

    // history alias
    const p2 = parsePathname('/Music/history');
    assert.strictEqual(p2.area, 'music');
    assert.strictEqual(p2.tab, 'history');
    assert.strictEqual(p2.canonicalUrl, '/Music/Music-Archive');

    // german alias 'archiv'
    const p3 = parsePathname('/music/archiv');
    assert.strictEqual(p3.area, 'music');
    assert.strictEqual(p3.tab, 'history');

    // UPPERCASE
    const p4 = parsePathname('/MUSIC/MUSIC-ARCHIVE');
    assert.strictEqual(p4.area, 'music');
    assert.strictEqual(p4.tab, 'history');
    assert.strictEqual(p4.canonicalUrl, '/Music/Music-Archive');
  });

  test('All Music Studio subtabs parse into canonical URLs', () => {
    const tabs = [
      { path: '/Music/Text-to-Music', expectedTab: 'text-to-music', expectedCanonical: '/Music/Text-to-Music' },
      { path: '/Music/songs', expectedTab: 'text-to-music', expectedCanonical: '/Music/Text-to-Music' },
      { path: '/Music/Lyrics', expectedTab: 'lyrics', expectedCanonical: '/Music/Lyrics' },
      { path: '/Music/suno-tags', expectedTab: 'lyrics', expectedCanonical: '/Music/Lyrics' },
      { path: '/Music/Audio-to-Prompt', expectedTab: 'audio-to-prompt', expectedCanonical: '/Music/Audio-to-Prompt' },
      { path: '/Music/Sound-FX', expectedTab: 'sfx', expectedCanonical: '/Music/Sound-FX' },
      { path: '/Music/sfx', expectedTab: 'sfx', expectedCanonical: '/Music/Sound-FX' },
      { path: '/Music/Stems', expectedTab: 'stems', expectedCanonical: '/Music/Stems' },
      { path: '/Music/stem-splitter', expectedTab: 'stems', expectedCanonical: '/Music/Stems' },
      { path: '/Music/Metadata-Editor', expectedTab: 'metadata', expectedCanonical: '/Music/Metadata-Editor' },
      { path: '/Music/meta-editor', expectedTab: 'metadata', expectedCanonical: '/Music/Metadata-Editor' },
      { path: '/Music/Music-Archive', expectedTab: 'history', expectedCanonical: '/Music/Music-Archive' }
    ];

    for (const { path, expectedTab, expectedCanonical } of tabs) {
      const res = parsePathname(path);
      assert.strictEqual(res.area, 'music');
      assert.strictEqual(res.tab, expectedTab, `Tab for ${path} should be ${expectedTab}`);
      assert.strictEqual(res.canonicalUrl, expectedCanonical, `Canonical URL for ${path} should be ${expectedCanonical}`);
    }
  });

  test('Voice Studio routes and aliases', () => {
    const tts = parsePathname('/Voice/Text-to-Speech');
    assert.strictEqual(tts.area, 'voice');
    assert.strictEqual(tts.tab, 'tts');
    assert.strictEqual(tts.canonicalUrl, '/Voice/Text-to-Speech');

    const ttsAlias = parsePathname('/voice/tts');
    assert.strictEqual(ttsAlias.tab, 'tts');
    assert.strictEqual(ttsAlias.canonicalUrl, '/Voice/Text-to-Speech');

    const stt = parsePathname('/Voice/Speech-to-Text');
    assert.strictEqual(stt.area, 'voice');
    assert.strictEqual(stt.tab, 'stt');
    assert.strictEqual(stt.canonicalUrl, '/Voice/Speech-to-Text');

    const sttAlias = parsePathname('/voice/transkription');
    assert.strictEqual(sttAlias.tab, 'stt');

    const archive = parsePathname('/Voice/Voice-Archive');
    assert.strictEqual(archive.area, 'voice');
    assert.strictEqual(archive.tab, 'history');
    assert.strictEqual(archive.canonicalUrl, '/Voice/Voice-Archive');
  });

  test('Video Studio routes and aliases', () => {
    const t2v = parsePathname('/Video/Text-to-Video');
    assert.strictEqual(t2v.area, 'video');
    assert.strictEqual(t2v.tab, 'text-to-video');
    assert.strictEqual(t2v.canonicalUrl, '/Video/Text-to-Video');

    const i2v = parsePathname('/video/image-to-video');
    assert.strictEqual(i2v.area, 'video');
    assert.strictEqual(i2v.tab, 'image-to-video');
    assert.strictEqual(i2v.canonicalUrl, '/Video/Image-to-Video');

    const archive = parsePathname('/video/history');
    assert.strictEqual(archive.area, 'video');
    assert.strictEqual(archive.tab, 'history');
    assert.strictEqual(archive.canonicalUrl, '/Video/Video-Archive');
  });

  test('Image Studio modes and routes', () => {
    const txt = parsePathname('/Images/Text-to-Image');
    assert.strictEqual(txt.area, 'images');
    assert.strictEqual(txt.tab, 'txt2img');
    assert.strictEqual(txt.canonicalUrl, '/Images/Text-to-Image');

    const img = parsePathname('/images/img2img');
    assert.strictEqual(img.area, 'images');
    assert.strictEqual(img.tab, 'img2img');
    assert.strictEqual(img.canonicalUrl, '/Images/Image-to-Image');

    const clothes = parsePathname('/images/clothes-swap');
    assert.strictEqual(clothes.area, 'images');
    assert.strictEqual(clothes.tab, 'clothes');
    assert.strictEqual(clothes.canonicalUrl, '/Images/Clothes-Swap');
  });

  test('Settings tabs and routes', () => {
    const api = parsePathname('/Settings/API');
    assert.strictEqual(api.area, 'settings');
    assert.strictEqual(api.tab, 'api');
    assert.strictEqual(api.canonicalUrl, '/Settings/API');

    const plugins = parsePathname('/settings/plugins');
    assert.strictEqual(plugins.area, 'settings');
    assert.strictEqual(plugins.tab, 'plugins');
    assert.strictEqual(plugins.canonicalUrl, '/Settings/Plugins');

    const perms = parsePathname('/settings/permissions');
    assert.strictEqual(perms.area, 'settings');
    assert.strictEqual(perms.tab, 'permissions');
    assert.strictEqual(perms.canonicalUrl, '/Settings/Permissions');
  });

  test('Code Editor workspace routes and subtabs', () => {
    const root = parsePathname('/');
    assert.strictEqual(root.area, 'code');
    assert.strictEqual(root.isRoot, true);
    assert.strictEqual(root.canonicalUrl, '/Code');

    const code = parsePathname('/Code');
    assert.strictEqual(code.area, 'code');
    assert.strictEqual(code.tab, 'files');

    const chats = parsePathname('/Code/Chats');
    assert.strictEqual(chats.area, 'code');
    assert.strictEqual(chats.tab, 'chats');
    assert.strictEqual(chats.canonicalUrl, '/Code/Chats');

    const wf = parsePathname('/code/workflows');
    assert.strictEqual(wf.area, 'code');
    assert.strictEqual(wf.tab, 'workflows');
    assert.strictEqual(wf.canonicalUrl, '/Code/Workflows');
  });

  test('Top-level Workflows and Chat routes', () => {
    const wf = parsePathname('/Workflows');
    assert.strictEqual(wf.area, 'workflows');
    assert.strictEqual(wf.canonicalUrl, '/Workflows');

    const chat = parsePathname('/Chat');
    assert.strictEqual(chat.area, 'chat');
    assert.strictEqual(chat.canonicalUrl, '/Chat');
  });

  test('buildUrl generates accurate canonical URLs', () => {
    assert.strictEqual(buildUrl('music', 'history'), '/Music/Music-Archive');
    assert.strictEqual(buildUrl('music', 'text-to-music'), '/Music/Text-to-Music');
    assert.strictEqual(buildUrl('voice', 'tts'), '/Voice/Text-to-Speech');
    assert.strictEqual(buildUrl('video', 'history'), '/Video/Video-Archive');
    assert.strictEqual(buildUrl('images', 'clothes'), '/Images/Clothes-Swap');
    assert.strictEqual(buildUrl('settings', 'api'), '/Settings/API');
    assert.strictEqual(buildUrl('code', 'chats'), '/Code/Chats');
    assert.strictEqual(buildUrl('workflows'), '/Workflows');
    assert.strictEqual(buildUrl('chat'), '/Chat');
  });

  test('Query strings and hash routing fallbacks', () => {
    const query = parsePathname('/Music/Music-Archive?filter=suno&page=2');
    assert.strictEqual(query.area, 'music');
    assert.strictEqual(query.tab, 'history');
    assert.strictEqual(query.canonicalUrl, '/Music/Music-Archive');

    const hash = parsePathname('/#/Music/Music-Archive');
    assert.strictEqual(hash.area, 'music');
    assert.strictEqual(hash.tab, 'history');
    assert.strictEqual(hash.canonicalUrl, '/Music/Music-Archive');
  });

  test('Plugin stageTab IDs are resolved to their correct area without code collision', () => {
    assert.strictEqual(matchArea('com.mosaicoder.music-studio:music'), 'music');
    assert.strictEqual(matchArea('com.mosaicoder.video-studio:video'), 'video');
    assert.strictEqual(matchArea('com.mosaicoder.voice-studio:voice'), 'voice');
    assert.strictEqual(matchArea('com.mosaicoder.image-studio:images'), 'images');
    assert.strictEqual(matchArea('com.mosaicoder.workflow-hub:workflows'), 'workflows');
    assert.strictEqual(matchArea('com.mosaicoder.chat:chat'), 'chat');
  });
});
