import ImageStudio from '../../components/ImageStudio/ImageStudio';
import { t as i18nT } from '../../i18n/index.js';

export const imageStudioPlugin = {
  id: 'com.byokspace.image-studio',
  name: i18nT('plugins.core.imageStudio.name'),
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.imageStudio.description'),
  icon: 'Sparkles',
  isCore: true,
  permissions: ['ui:stage', 'image:read', 'image:generate', 'storage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'images',
      title: i18nT('plugins.core.imageStudio.tabTitle'),
      titleKey: 'plugins.core.imageStudio.tabTitle',
      icon: 'Sparkles',
      order: 20,
      activeGradient: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm',
      colorClass: 'text-pink-300',
      component: ImageStudio
    });
  }
};
