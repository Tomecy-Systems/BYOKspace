import MusicMetadataEditorTab from '../../components/MusicStudio/MusicMetadataEditorTab';

export const musicMetadataEditorPlugin = {
  id: 'com.byokspace.music-metadata-editor',
  name: 'Music Metadata Editor',
  version: '1.0.0',
  author: 'Byokspace Core',
  description: 'Edit ID3v2 metadata tags (Title, Artist, Album, BPM, Lyrics, etc.) and embedded cover art of audio files.',
  icon: 'Tag',
  isCore: true,
  permissions: ['ui:stage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'music-metadata',
      title: 'Metadata Editor',
      icon: 'Tag',
      order: 55,
      activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-500 text-black font-semibold shadow-sm',
      colorClass: 'text-amber-300',
      component: MusicMetadataEditorTab
    });
  }
};
