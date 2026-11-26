import MusicStudio from '../../components/MusicStudio/MusicStudio';
import { t as i18nT } from '../../i18n/index.js';

export const musicStudioPlugin = {
  id: 'com.byokspace.music-studio',
  name: i18nT('plugins.core.musicStudio.name'),
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.musicStudio.description'),
  icon: 'Music',
  isCore: true,
  permissions: ['ui:stage', 'storage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'music',
      title: i18nT('plugins.core.musicStudio.tabTitle'),
      titleKey: 'plugins.core.musicStudio.tabTitle',
      icon: 'Music',
      order: 50,
      activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-500 text-black font-semibold shadow-sm',
      colorClass: 'text-amber-300',
      component: MusicStudio
    });
  }
};
