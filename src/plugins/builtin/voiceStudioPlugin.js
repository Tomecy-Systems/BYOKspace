import VoiceStudio from '../../components/VoiceStudio/VoiceStudio';
import { t as i18nT } from '../../i18n/index.js';

export const voiceStudioPlugin = {
  id: 'com.byokspace.voice-studio',
  name: i18nT('plugins.core.voiceStudio.name'),
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.voiceStudio.description'),
  icon: 'AudioLines',
  isCore: true,
  permissions: ['ui:stage', 'storage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'voice',
      title: i18nT('plugins.core.voiceStudio.tabTitle'),
      titleKey: 'plugins.core.voiceStudio.tabTitle',
      icon: 'AudioLines',
      order: 30,
      activeGradient: 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white shadow-sm',
      colorClass: 'text-cyan-300',
      component: VoiceStudio
    });
  }
};
