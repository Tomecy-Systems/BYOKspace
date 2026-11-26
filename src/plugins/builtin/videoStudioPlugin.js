import VideoStudio from '../../components/VideoStudio/VideoStudio';
import { t as i18nT } from '../../i18n/index.js';

export const videoStudioPlugin = {
  id: 'com.byokspace.video-studio',
  name: i18nT('plugins.core.videoStudio.name'),
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.videoStudio.description'),
  icon: 'Film',
  isCore: true,
  permissions: ['ui:stage', 'storage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'video',
      title: i18nT('plugins.core.videoStudio.tabTitle'),
      titleKey: 'plugins.core.videoStudio.tabTitle',
      icon: 'Film',
      order: 40,
      activeGradient: 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm',
      colorClass: 'text-violet-300',
      component: VideoStudio
    });
  }
};
